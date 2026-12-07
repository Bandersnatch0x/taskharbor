import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { createWorker } from '../worker.ts'
import { fullBackup } from '../core/backup.ts'
import { parseActivity } from '../core/activity.ts'
import type { Todo } from '../core/types.ts'
import { readTodos } from './snapshot-fixture.ts'

const first: Todo = { id: 'dup', text: 'A\nFirst body', done: false, createdAt: 1 }
const second: Todo = { id: 'dup', text: 'B\nSecond body', done: true, doneAt: 10, createdAt: 2 }
const safe: Todo = { id: 'safe', text: 'C\nIndependent body', done: false, createdAt: 3 }
const lists = [{ id: 'default', title: 'Inbox' }]

async function fixture(todos: Todo[]) {
  const host = mockHost({ storage: { todos: todos as never, prefs: { lists, list: 'default' },
    activity: [{ id: 'prior', todoId: 'safe', at: 5, kind: 'created', actor: 'user', title: 'C', list: 'default' }], launches: [] } })
  const writes: string[] = []
  const handle = createWorker(async () => ({ environments: [] }), {
    timers: false, now: () => 100,
    inbox: { path: '/fixture/inbox', take: async () => undefined, ack: async () => undefined }
  })
  const worker = await mountWorker({ ...handle, default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage,
      set: async (key, value) => { writes.push(`set:${key}`); await orca.storage.set(key, value) },
      delete: async key => { writes.push(`delete:${key}`); await orca.storage.delete(key) }
    } })
  } }, { host })
  await readTodos(worker)
  writes.length = 0
  return { host, worker, writes }
}

for (const source of [
  '2026 release checklist', '1. First task\n2. Second task', 'true-up invoices',
  'false alarm follow-up', 'nullable column cleanup', '[Docs](https://example.invalid) update',
  '[Ops \\[Weekly\\]](https://example.invalid) update', '[Ops] Review checklist',
  '"Draft proposal" follow-up'
]) test(`text import preserves non-JSON prefixes: ${source}`, async () => {
  const { worker } = await fixture([safe])
  try {
    for (const chunked of [false, true]) {
      let input: { source: string } | { transferId: string } = { source }
      if (chunked) {
        const upload = await worker.request('import.begin', { length: source.length })
        assert.ok(upload.ok)
        assert.ok((await worker.request('import.append', { id: upload.id, offset: 0, chunk: source })).ok)
        input = { transferId: upload.id }
      }
      const imported = await worker.request('todo.import', input)
      assert.ok(imported.ok && imported.undo, JSON.stringify(imported))
      assert.equal(imported.count, source.split('\n').length)
      assert.deepEqual((await readTodos(worker)).map(todo => todo.text), [safe.text, ...source.split('\n')])
      assert.ok((await worker.request('todo.undo', { token: imported.undo.token })).ok)
      assert.deepEqual(await readTodos(worker), [safe])
      if ('transferId' in input) assert.ok((await worker.request('transfer.release', { id: input.transferId })).ok)
    }
  } finally { await worker.deactivate() }
})

test('invalid JSON never becomes text or writes storage through either import channel', async () => {
  const { host, worker, writes } = await fixture([safe])
  const initial = structuredClone(host.data().storage)
  const backup = { format: 'taskharbor', version: 2, todos: [safe], lists, activity: [], launches: [] }
  const sources = [
    JSON.stringify(backup).slice(0, -1), '{', '[', '[{"id":"truncated"}', '"truncated',
    JSON.stringify({ ...backup, version: 99 }), JSON.stringify({ ...backup, format: 'unknown' }),
    JSON.stringify({ todos: [] }), '[]', 'null', 'true', 'false', '42', '-2', '1.25', '"task"',
    ...['todos', 'lists', 'activity', 'launches'].map(missing => JSON.stringify(Object.fromEntries(Object.entries(backup).filter(([key]) => key !== missing)))),
    JSON.stringify({ format: 'taskharbor', version: 1, todos: [] }),
    JSON.stringify({ format: 'taskharbor', version: 1, lists: [] })
  ]
  try {
    for (const source of sources) for (const chunked of [false, true]) {
      let input: { source: string } | { transferId: string } = { source }
      if (chunked) {
        const upload = await worker.request('import.begin', { length: source.length })
        assert.ok(upload.ok)
        assert.ok((await worker.request('import.append', { id: upload.id, offset: 0, chunk: source })).ok)
        input = { transferId: upload.id }
      }
      const result = await worker.request('todo.import', input)
      assert.ok(!result.ok && result.error.length > 0, source)
      if ('transferId' in input) {
        assert.deepEqual(await worker.request('todo.import', input), result)
        assert.ok((await worker.request('transfer.release', { id: input.transferId })).ok)
      }
      assert.deepEqual(writes, [], source)
      assert.deepEqual(host.data().storage, initial, source)
    }
  } finally { await worker.deactivate() }
})

for (const source of [
  '[{"id":"unfinished","tags":[]',
  '[{"format":"taskharbor","version":2,"todos":[]'
]) for (const chunked of [false, true]) test(`截断嵌套 JSON 拒绝且零写入（${chunked ? '分块' : '直接'}）：${source}`, async () => {
  const { host, worker, writes } = await fixture([safe])
  const initial = structuredClone(host.data().storage)
  let transferId: string | undefined
  try {
    let input: { source: string } | { transferId: string } = { source }
    if (chunked) {
      const upload = await worker.request('import.begin', { length: source.length })
      assert.ok(upload.ok)
      transferId = upload.id
      const size = Math.max(1, Math.floor(source.length / 3))
      for (let offset = 0; offset < source.length; offset += size) {
        assert.ok((await worker.request('import.append', { id: upload.id, offset, chunk: source.slice(offset, offset + size) })).ok)
      }
      input = { transferId: upload.id }
    }
    const result = await worker.request('todo.import', input)
    assert.deepEqual(result, { ok: false, error: 'Invalid JSON backup.' })
    if (chunked) assert.deepEqual(await worker.request('todo.import', input), result)
    assert.deepEqual(writes, [])
    assert.deepEqual(host.data().storage, initial)
    assert.deepEqual(await readTodos(worker), [safe])
  } finally {
    if (transferId) assert.ok((await worker.request('transfer.release', { id: transferId })).ok)
    await worker.deactivate()
  }
})

test('completing a unique task does not invent activity for unchanged duplicate records', async () => {
  const { host, worker } = await fixture([first, second, safe])
  try {
    assert.deepEqual(await worker.request('todo.complete', { id: safe.id, done: true }), { ok: true })
    assert.deepEqual((await readTodos(worker)).slice(0, 2), [first, second])
    assert.deepEqual(parseActivity(host.data().storage.activity).map(event => [event.todoId, event.kind]), [
      ['safe', 'created'], ['safe', 'completed']
    ])
  } finally { await worker.deactivate() }
})

test('duplicate task IDs reject full backup preparation without writes or a download receipt', async () => {
  const { host, worker, writes } = await fixture([first, second])
  const initial = structuredClone(host.data().storage)
  try {
    const result = await worker.request('backup.prepare')
    assert.ok(!result.ok && /duplicated|Invalid backup/.test(result.error), JSON.stringify(result))
    assert.equal('id' in result, false)
    assert.equal('length' in result, false)
    assert.deepEqual(writes, [])
    assert.deepEqual(host.data().storage, initial)
    assert.throws(() => fullBackup([first, second], lists, { activity: [], launches: [] }, 100), /duplicated|Invalid backup/)
  } finally { await worker.deactivate() }
})

test('undo restores the unique task between duplicate neighbors with all bodies in original order', async () => {
  const { worker } = await fixture([first, safe, second])
  try {
    const removed = await worker.request('todo.change', { changes: [{ kind: 'delete', id: safe.id, expected: safe }] })
    assert.ok(removed.ok && removed.undo)
    assert.deepEqual(await readTodos(worker), [first, second])
    assert.deepEqual(await worker.request('todo.undo', { token: removed.undo.token }), { ok: true, restored: 1 })
    assert.deepEqual(await readTodos(worker), [first, safe, second])
  } finally { await worker.deactivate() }
})
