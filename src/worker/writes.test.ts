import { assert, test } from 'orca/testing'
import type { StorageApi, JsonValue } from 'orca'
import { mkdtemp, open, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { durableWrites, WRITE_JOURNAL_KEY } from './writes.ts'

function fixture(initial: Record<string, JsonValue> = {}) {
  const data = new Map(Object.entries(initial))
  const logs: string[] = []
  const storage: StorageApi = { get: async key => data.get(key) ?? null, set: async (key, value) => { data.set(key, structuredClone(value)) },
    delete: async key => { data.delete(key) }, keys: async () => [...data.keys()], onDidChange: () => ({ dispose() {} }) }
  return { data, storage, logs }
}

test('Windows commits and cleans the journal after a reader blocks each rename once', async () => {
  if (process.platform !== 'win32') return
  const directory = await mkdtemp(join(tmpdir(), 'taskharbor-storage-rename-'))
  const target = join(directory, 'storage.json')
  const temporary = `${target}.tmp`
  const { storage, logs } = fixture()
  const blocked = new Set(['todos', WRITE_JOURNAL_KEY])
  const read = async (): Promise<Record<string, JsonValue>> => JSON.parse(await readFile(target, 'utf8'))
  async function persist(key: string, value?: JsonValue): Promise<void> {
    const data = await read()
    if (value === undefined) delete data[key]
    else data[key] = value
    await writeFile(temporary, JSON.stringify(data))
    // Open the destination in this process and release it only after the OS rejects the replace.
    const handle = blocked.has(key) && (key === 'todos' || value === undefined) ? await open(target, 'r') : undefined
    try { await rename(temporary, target) }
    catch (error) {
      if (!handle || !(error instanceof Error)) throw error
      assert.match(error.message, /^EPERM: operation not permitted, rename /)
      blocked.delete(key)
      throw new Error(error.message) // Orca's worker IPC preserves the message, with its own error code.
    } finally {
      await handle?.close()
      await rm(temporary, { force: true })
    }
  }
  const disk: StorageApi = { ...storage, get: async key => (await read())[key] ?? null, keys: async () => Object.keys(await read()),
    set: persist, delete: key => persist(key) }
  try {
    await writeFile(target, JSON.stringify({ todos: ['before'] }))
    await durableWrites(disk, message => logs.push(message)).write({ todos: ['after'] })
    assert.equal(blocked.size, 0)
    assert.deepEqual(await read(), { todos: ['after'] })
    assert.deepEqual(logs, [])
    assert.equal(await durableWrites(disk, () => {}).recover(), false)
  } finally {
    await rm(temporary, { force: true })
    await rm(target, { force: true })
    await rmdir(directory)
  }
})

test('a persistent rename failure on the commit marker rejects and rolls back the data', async () => {
  const { storage, data } = fixture({ todos: ['before'] })
  const failure = new Error("EPERM: operation not permitted, rename 'storage.json.tmp' -> 'storage.json'")
  let attempts = 0
  const writes = durableWrites({ ...storage, set: async (key, value) => {
    if (key === WRITE_JOURNAL_KEY && value && typeof value === 'object' && !Array.isArray(value) && value.phase === 'committed') {
      attempts++
      throw failure
    }
    await storage.set(key, value)
  } }, () => {})
  await assert.rejects(() => writes.write({ todos: ['after'] }), error => error === failure)
  assert.deepEqual([...data], [['todos', ['before']]])
  assert.equal(attempts, 4)
})

test('a journal larger than one host value is chunked and recovers across a restart without oversized writes', async () => {
  const before = '原文😀'.repeat(10_000)
  const after = '新版😀'.repeat(10_000)
  const { data, storage } = fixture({ todos: [before], activity: [before] })
  let fail = true
  const limited: StorageApi = { ...storage, set: async (key, value) => {
    assert.ok(new TextEncoder().encode(JSON.stringify(value)).length <= 256 * 1024, `Oversized storage write: ${key}`)
    if (fail && key === 'activity') throw new Error('Activity unavailable')
    if (fail && key === 'todos' && JSON.stringify(value) === JSON.stringify([before])) throw new Error('Rollback unavailable')
    await storage.set(key, value)
  } }
  await assert.rejects(() => durableWrites(limited, () => {}).write({ todos: [after], activity: [after] }), /recovery failed/)
  assert.ok([...data.keys()].some(key => key.startsWith('pending-write:')))
  fail = false
  await durableWrites(limited, () => {}).recover()
  assert.deepEqual(data.get('todos'), [before])
  assert.deepEqual(data.get('activity'), [before])
  assert.deepEqual([...data.keys()].sort(), ['activity', 'todos'])
  await durableWrites(limited, () => {}).write({ todos: [after], activity: [after] })
  assert.deepEqual(data.get('todos'), [after])
  assert.deepEqual([...data.keys()].sort(), ['activity', 'todos'])
})

test('interrupted journal staging is discarded before writes; impossible collection sizes are rejected before staging', async () => {
  const { data, storage } = fixture({ todos: [], 'pending-write:0': 'orphaned fragment' })
  const writes = durableWrites(storage, () => {})
  await writes.recover()
  assert.deepEqual([...data.keys()], ['todos'])
  await assert.rejects(() => writes.write({ todos: ['x'.repeat(5 * 1024 * 1024)] }), /storage capacity/)
  assert.deepEqual([...data.entries()], [['todos', []]])
  data.set(WRITE_JOURNAL_KEY, { phase: 'prepared', chunks: 2 })
  data.set('pending-write:0', 'incomplete')
  await assert.rejects(() => writes.recover(), /Missing write journal chunk/)
  assert.equal(data.has(WRITE_JOURNAL_KEY), true)
  assert.deepEqual(data.get('todos'), [])
})

test('a lost commit acknowledgement followed by cleanup failure still reports the durable commit', async () => {
  const { data, storage, logs } = fixture({ todos: [] })
  const writes = durableWrites({ ...storage, set: async (key, value) => {
    await storage.set(key, value)
    if (key === WRITE_JOURNAL_KEY && value && typeof value === 'object' && !Array.isArray(value) && value.phase === 'committed') throw new Error('Commit acknowledgement lost')
  }, delete: async key => {
    if (key === WRITE_JOURNAL_KEY) throw new Error('Cleanup unavailable')
    await storage.delete(key)
  } }, message => logs.push(message))
  await writes.write({ todos: [{ id: 'durably-created' }] })
  assert.deepEqual(data.get('todos'), [{ id: 'durably-created' }])
  assert.ok(logs.some(message => message.includes('awaits journal cleanup')))
  assert.equal(await durableWrites(storage, () => {}).recover(), true)
  assert.deepEqual([...data.keys()], ['todos'])
})

test('multi-key writes roll back a failed activity write without leaving a task or a false event', async () => {
  const { data, storage, logs } = fixture({ todos: [], activity: [] })
  const writes = durableWrites({ ...storage, set: async (key, value) => {
    if (key === 'activity') throw new Error('Activity unavailable')
    await storage.set(key, value)
  } }, message => logs.push(message))
  await assert.rejects(() => writes.write({ todos: [{ id: 'new' }], activity: [{ id: 'event' }] }), /Activity unavailable/)
  assert.deepEqual(data.get('todos'), [])
  assert.deepEqual(data.get('activity'), [])
  assert.equal(data.has(WRITE_JOURNAL_KEY), false)
})

test('restart rolls back prepared partial writes and preserves committed writes without replaying them', async () => {
  for (const phase of ['prepared', 'committed']) {
    const { data, storage } = fixture({ todos: [{ id: 'after' }], activity: [], [WRITE_JOURNAL_KEY]: { phase, writes: [
      { key: 'todos', before: [{ id: 'before' }], after: [{ id: 'after' }] }, { key: 'activity', before: [], after: [{ id: 'event' }] }
    ] } })
    const writes = durableWrites(storage, () => {})
    assert.equal(await writes.recover(), phase === 'committed')
    assert.deepEqual(data.get('todos'), [{ id: phase === 'prepared' ? 'before' : 'after' }])
    assert.equal(data.has(WRITE_JOURNAL_KEY), false)
    assert.equal(await writes.recover(), false)
  }
})

test('recovery refuses to overwrite newer external values and keeps evidence for inspection', async () => {
  const pending = { phase: 'prepared', writes: [{ key: 'todos', before: [], after: [{ id: 'transaction' }] }, { key: 'activity', before: [], after: [{ id: 'event' }] }] }
  const { data, storage } = fixture({ todos: [{ id: 'newer-user-edit' }], activity: [{ id: 'event' }], [WRITE_JOURNAL_KEY]: pending })
  await assert.rejects(() => durableWrites(storage, () => {}).recover(), /conflicts with newer storage/)
  assert.deepEqual(data.get('todos'), [{ id: 'newer-user-edit' }])
  assert.deepEqual(data.get('activity'), [{ id: 'event' }])
  assert.deepEqual(data.get(WRITE_JOURNAL_KEY), pending)
})

test('failed compensation stays recoverable, while failed committed-journal cleanup does not report a false failure', async () => {
  const { data, storage, logs } = fixture({ todos: [] })
  let fail = true
  const writes = durableWrites({ ...storage, set: async (key, value) => {
    if (fail && key === 'activity') throw new Error('Write failed')
    if (fail && key === 'todos' && Array.isArray(value) && !value.length) throw new Error('Rollback failed')
    await storage.set(key, value)
  } }, message => logs.push(message))
  await assert.rejects(() => writes.write({ todos: [{ id: 'new' }], activity: [{ id: 'event' }] }), /recovery failed/)
  assert.equal(data.has(WRITE_JOURNAL_KEY), true)
  fail = false
  await writes.recover()
  assert.deepEqual(data.get('todos'), [])
  const delayedCleanup = durableWrites({ ...storage, delete: async key => {
    if (key === WRITE_JOURNAL_KEY) throw new Error('Cleanup unavailable')
    await storage.delete(key)
  } }, message => logs.push(message))
  await delayedCleanup.write({ todos: [{ id: 'committed' }] })
  assert.deepEqual(data.get('todos'), [{ id: 'committed' }])
  assert.ok(logs.some(message => message.includes('awaits journal cleanup')))
  await durableWrites(storage, () => {}).recover()
  assert.deepEqual(data.get('todos'), [{ id: 'committed' }])
})
