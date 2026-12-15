import { DOWNLOAD_CHUNK_UNITS, MAX_TRANSFER_BYTES, TRANSFER_CHUNK_UNITS, type Snapshot, type TransferRef } from '../core/backup.ts'
type BufferEntry<Result> = { expires: number } & (
  { kind: 'download'; source: string } |
  { kind: 'upload'; source: string; length: number; result?: Promise<Result>; running: boolean }
)
const LIFETIME_MS = 10 * 60 * 1000
const MAX_BUFFERS = 6

export function checkBackupDownloadSize(source: string): void {
  if (new TextEncoder().encode(source).length > MAX_TRANSFER_BYTES) throw new Error('Backup exceeds the 16 MiB file limit.')
}

export function transferBuffers<Result>(now: () => number, newId: () => string) {
  const entries = new Map<string, BufferEntry<Result>>()
  function prune(): void {
    for (const [id, entry] of entries) if (entry.expires <= now() && !(entry.kind === 'upload' && entry.running)) entries.delete(id)
  }
  function add(entry: BufferEntry<Result>): TransferRef {
    prune()
    if (entries.size >= MAX_BUFFERS) throw new Error('Finish or cancel an existing backup transfer first.')
    const id = newId()
    entries.set(id, entry)
    return { id, length: entry.kind === 'download' ? entry.source.length : entry.length }
  }
  function get(id: string): BufferEntry<Result> {
    prune()
    const entry = entries.get(id)
    if (!entry) throw new Error('This transfer expired or the worker restarted. Choose the file or prepare the backup again.')
    entry.expires = now() + LIFETIME_MS
    return entry
  }
  function offsetValid(offset: number, length: number): boolean {
    return Number.isSafeInteger(offset) && offset >= 0 && offset <= length
  }
  function assembled(id: string) {
    const entry = get(id)
    if (entry.kind !== 'upload' || entry.source.length !== entry.length) throw new Error('Import is incomplete. Nothing was imported.')
    if (new TextEncoder().encode(entry.source).length > MAX_TRANSFER_BYTES) throw new Error('Import exceeds the 16 MiB file limit.')
    return entry
  }
  return {
    snapshot<Value>(value: Value): Snapshot<Value> {
      const source = JSON.stringify(value)
      return new TextEncoder().encode(source).length < 512 * 1024 ? { value } : { transfer: add({ kind: 'download', source, expires: now() + LIFETIME_MS }) }
    },
    download(source: string): TransferRef {
      checkBackupDownloadSize(source)
      return add({ kind: 'download', source, expires: now() + LIFETIME_MS })
    },
    upload(length: number): TransferRef {
      if (!Number.isSafeInteger(length) || length < 1 || length > MAX_TRANSFER_BYTES) throw new Error('Invalid import length or file exceeds 16 MiB.')
      return add({ kind: 'upload', source: '', length, running: false, expires: now() + LIFETIME_MS })
    },
    read(id: string, offset: number, units = TRANSFER_CHUNK_UNITS): { chunk: string; next: number } {
      const entry = get(id)
      if (entry.kind !== 'download' || !offsetValid(offset, entry.source.length) || !Number.isSafeInteger(units) || units < 1 || units > DOWNLOAD_CHUNK_UNITS) throw new Error('Invalid backup chunk request.')
      const chunk = entry.source.slice(offset, offset + units)
      return { chunk, next: offset + chunk.length }
    },
    append(id: string, offset: number, chunk: string): { received: number } {
      const entry = get(id)
      if (entry.kind !== 'upload' || entry.result || typeof chunk !== 'string' || !chunk.length || chunk.length > TRANSFER_CHUNK_UNITS || !offsetValid(offset, entry.source.length) || offset + chunk.length > entry.length) throw new Error('Invalid import chunk or import already submitted.')
      if (offset === entry.source.length) entry.source += chunk
      else if (entry.source.slice(offset, offset + chunk.length) !== chunk) throw new Error('Conflicting import chunk. Nothing was imported.')
      return { received: entry.source.length }
    },
    uploadedSource(id: string): string { return assembled(id).source },
    commit(id: string, apply: (source: string) => Promise<Result>): Promise<Result> {
      const entry = assembled(id)
      if (!entry.result) {
        entry.running = true
        entry.result = Promise.resolve().then(() => apply(entry.source)).finally(() => { entry.running = false })
      }
      return entry.result
    },
    release(id: string): void {
      const entry = entries.get(id)
      if (entry?.kind === 'upload' && entry.running) throw new Error('Import is still being committed.')
      entries.delete(id)
    }
  }
}
