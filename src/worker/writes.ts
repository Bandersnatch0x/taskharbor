import type { OrcaWorkerApi } from 'orca/worker'
import { setTimeout as delay } from 'node:timers/promises'
import { equal } from '../core/todo-changes.ts'
import { collections, COLLECTION_KEYS } from './collections.ts'

export const WRITE_JOURNAL_KEY = 'pending-write'
type StoredValue = Awaited<ReturnType<OrcaWorkerApi['storage']['get']>>
interface Write { key: string; before: StoredValue; after: StoredValue }
interface Journal { phase: 'prepared' | 'committed'; writes: Write[] }
const JOURNAL_CHUNK_UNITS = 32 * 1024
const RENAME_RETRY_DELAYS_MS = [20, 50, 100]

async function retryStorageRename(operation: () => Promise<void>): Promise<void> {
  for (const wait of RENAME_RETRY_DELAYS_MS) {
    try { return await operation() }
    catch (error) {
      // Orca IPC keeps the filesystem error message and assigns its own error code.
      if (!(error instanceof Error) || !error.message.startsWith('EPERM: operation not permitted, rename ')) throw error
      await delay(wait)
    }
  }
  return operation()
}

export function durableWrites(hostStorage: OrcaWorkerApi['storage'], log: (message: string) => void) {
  const storage: typeof hostStorage = {
    ...hostStorage,
    set: (key, value) => retryStorageRename(() => hostStorage.set(key, value)),
    delete: key => retryStorageRename(() => hostStorage.delete(key))
  }
  const values = collections(storage)
  async function clearParts(): Promise<void> {
    for (const key of await storage.keys()) if (/^pending-write:\d+$/.test(key)) await storage.delete(key)
  }
  async function clearCommitted(): Promise<void> {
    try { await storage.delete(WRITE_JOURNAL_KEY); await clearParts(); await values.collect() }
    catch (error) { log(`Committed write awaits journal cleanup: ${String(error)}`) }
  }
  async function recover(): Promise<boolean> {
    const raw = await storage.get(WRITE_JOURNAL_KEY)
    if (raw === null || raw === undefined) { await clearParts(); await values.collect(); return false }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid pending write journal. Storage was not changed.')
    let decoded: unknown = raw
    if ('chunks' in raw) {
      if (!Number.isSafeInteger(raw.chunks) || typeof raw.chunks !== 'number' || raw.chunks < 1 || raw.chunks > 256 || !['prepared', 'committed'].includes(String(raw.phase))) throw new Error('Invalid pending write journal. Storage was not changed.')
      if (raw.phase === 'committed') {
        await clearCommitted()
        return true
      }
      const parts: string[] = []
      for (let index = 0; index < raw.chunks; index++) {
        const part = await storage.get(`${WRITE_JOURNAL_KEY}:${index}`)
        if (typeof part !== 'string') throw new Error('Missing write journal chunk. Storage was not changed.')
        parts.push(part)
      }
      decoded = { phase: raw.phase, writes: JSON.parse(parts.join('')) }
    }
    const journal = decoded as Journal
    if (!['prepared', 'committed'].includes(journal.phase) || !Array.isArray(journal.writes) || !journal.writes.length || new Set(journal.writes.map(write => write?.key)).size !== journal.writes.length || journal.writes.some(write => !write || !COLLECTION_KEYS.has(write.key) || !Object.hasOwn(write, 'before') || !Object.hasOwn(write, 'after'))) throw new Error('Invalid pending write journal. Storage was not changed.')
    if (journal.phase === 'committed') { await clearCommitted(); return true }
    const current = await Promise.all(journal.writes.map(write => storage.get(write.key)))
    if (journal.writes.some((write, index) => !equal(current[index] ?? null, write.before) && !equal(current[index] ?? null, write.after))) throw new Error('A pending write conflicts with newer storage. Nothing was overwritten; review the write journal.')
    for (const write of journal.writes) await values.decode(write.key, write.before)
    for (let index = journal.writes.length - 1; index >= 0; index--) {
      const write = journal.writes[index]
      if (equal(current[index] ?? null, write.before)) continue
      if (write.before === null) await storage.delete(write.key)
      else await storage.set(write.key, write.before)
    }
    await storage.delete(WRITE_JOURNAL_KEY)
    await clearParts()
    await values.collect()
    return false
  }

  async function write(next: Record<string, StoredValue>): Promise<void> {
    await recover()
    const writes: Write[] = []
    for (const [key, after] of Object.entries(next)) {
      if (!COLLECTION_KEYS.has(key) || after === undefined) throw new Error('Invalid transactional storage key.')
      const before = await storage.get(key) ?? null
      if (!equal(await values.decode(key, before), after)) writes.push({ key, before, after: await values.stage(key, after) })
    }
    if (!writes.length) return
    const source = JSON.stringify(writes)
    const chunks = Math.ceil(source.length / JOURNAL_CHUNK_UNITS)
    for (let index = 0; index < chunks; index++) await storage.set(`${WRITE_JOURNAL_KEY}:${index}`, source.slice(index * JOURNAL_CHUNK_UNITS, (index + 1) * JOURNAL_CHUNK_UNITS))
    await storage.set(WRITE_JOURNAL_KEY, { phase: 'prepared', chunks })
    try {
      for (const entry of writes) await storage.set(entry.key, entry.after)
      await storage.set(WRITE_JOURNAL_KEY, { phase: 'committed', chunks })
    } catch (error) {
      let committed = false
      try { committed = await recover() }
      catch (recoveryError) { throw new Error(`${String(error)}; pending write recovery failed: ${String(recoveryError)}`) }
      if (!committed) throw error
    }
    await clearCommitted()
  }
  return { recover, write, read: values.read }
}
