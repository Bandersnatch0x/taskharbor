import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { createWorker } from '../worker.ts'
import { backupHistory, fullBackup } from '../core/backup.ts'
import { parseActivity } from '../core/activity.ts'
import { patchBetween } from '../core/todo-changes.ts'
import type { Todo } from '../core/types.ts'
import { readTodos } from './snapshot-fixture.ts'

const first: Todo = { id: 'dup', text: 'A\nFirst body', done: false, createdAt: 1 }
const second: Todo = { id: 'dup', text: 'B\nSecond body', done: true, doneAt: 10, createdAt: 2 }
const safe: Todo = { id: 'safe', text: 'C\nIndependent body', done: false, createdAt: 3 }
const lists = [{ id: 'default', title: 'Inbox' }]

async function fixture(todos: unknown[]) {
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

const undecodable = [{ id: 17, text: '保留这条原始任务正文', done: false, createdAt: 1 }, null, { id: 'bad-text', text: 42 }]

test('完整备份把无法解码的记录原样导出到独立 preserved 数组', async () => {
  const { host, worker, writes } = await fixture([undecodable[0], safe, ...undecodable.slice(1)])
  try {
    const prepared = await worker.request('backup.prepare')
    assert.ok(prepared.ok)
    let source = ''
    while (source.length < prepared.length) {
      const part = await worker.request('backup.read', { id: prepared.id, offset: source.length })
      assert.ok(part.ok)
      source += part.chunk
    }
    assert.ok((await worker.request('transfer.release', { id: prepared.id })).ok)
    const backup = JSON.parse(source)
    assert.deepEqual(backup.todos, [safe])
    assert.deepEqual(backup.preserved, undecodable)
    assert.deepEqual(host.data().storage.todos, [undecodable[0], safe, ...undecodable.slice(1)])
    assert.deepEqual(writes, [])
    const restored = await fixture([])
    try {
      const result = await restored.worker.request('todo.import', { source })
      assert.ok(result.ok, JSON.stringify(result))
      assert.deepEqual(await readTodos(restored.worker), [safe])
      assert.deepEqual(restored.host.data().storage.todos, [safe, ...undecodable])
    } finally { await restored.worker.deactivate() }
  } finally { await worker.deactivate() }
})

for (const existing of [[], [{ id: 99, text: '目标存储中已有的原文' }, undecodable[0]]]) {
  for (const chunked of [false, true]) test(`完整备份恢复原文并去重（已有 ${existing.length} 条，${chunked ? '分块' : '直接'}）`, async () => {
    const { host, worker } = await fixture(existing)
    const source = JSON.stringify({ format: 'taskharbor', version: 2, todos: [safe], lists, activity: [], launches: [],
      preserved: [...undecodable, { text: '保留这条原始任务正文', createdAt: 1, done: false, id: 17 }] })
    const expected = existing.length ? [existing[0], ...undecodable] : undecodable
    try {
      for (let round = 0; round < 2; round++) {
        let input: { source: string } | { transferId: string } = { source }
        if (chunked) {
          const upload = await worker.request('import.begin', { length: source.length })
          assert.ok(upload.ok)
          for (let offset = 0; offset < source.length; offset += 37) {
            assert.ok((await worker.request('import.append', { id: upload.id, offset, chunk: source.slice(offset, offset + 37) })).ok)
          }
          input = { transferId: upload.id }
        }
        const result = await worker.request('todo.import', input)
        assert.ok(result.ok, JSON.stringify(result))
        assert.equal(result.count, round === 0 ? 1 : 0)
        assert.deepEqual(await readTodos(worker), [safe])
        assert.deepEqual(host.data().storage.todos, [safe, ...expected])
        if ('transferId' in input) assert.ok((await worker.request('transfer.release', { id: input.transferId })).ok)
      }
    } finally { await worker.deactivate() }
  })
}

test('结构去重不依赖 Unicode 键的排序权重，也不合并不同字段名', async () => {
  const original = { id: 17, 'é': 1, 'é': 2 }
  const reordered = { 'é': 2, 'é': 1, id: 17 }
  const distinct = { id: 17, 'é': 2, 'é': 1 }
  const { host, worker } = await fixture([original])
  try {
    const source = JSON.stringify({ format: 'taskharbor', version: 2, todos: [], lists, activity: [], launches: [], preserved: [reordered, distinct] })
    for (let round = 0; round < 2; round++) {
      assert.ok((await worker.request('todo.import', { source })).ok)
      assert.deepEqual(host.data().storage.todos, [original, distinct])
    }
  } finally { await worker.deactivate() }
})

test('只含 preserved 的备份也恢复原文，旧 v1/v2 无该字段仍可导入', async () => {
  for (const version of [1, 2]) {
    const { host, worker } = await fixture(undecodable)
    try {
      const source = JSON.stringify({ format: 'taskharbor', version, todos: [safe], lists, activity: [], launches: [] })
      const result = await worker.request('todo.import', { source })
      assert.ok(result.ok, JSON.stringify(result))
      assert.deepEqual(await readTodos(worker), [safe])
      assert.deepEqual(host.data().storage.todos, [safe, ...undecodable])
    } finally { await worker.deactivate() }
  }
  const { host, worker } = await fixture([])
  try {
    const source = JSON.stringify({ format: 'taskharbor', version: 2, todos: [], lists, activity: [], launches: [], preserved: undecodable })
    assert.ok((await worker.request('todo.import', { source })).ok)
    assert.deepEqual(await readTodos(worker), [])
    assert.deepEqual(host.data().storage.todos, undecodable)
  } finally { await worker.deactivate() }
})

test('preserved 不是数组或含可解码任务时拒绝，两个导入通道均零写入', async () => {
  const { host, worker, writes } = await fixture([safe, ...undecodable])
  const initial = structuredClone(host.data().storage)
  try {
    for (const preserved of [null, {}, 'raw', 42, [safe], [{ id: 'normalizable', text: '仍能解码', done: 'invalid' }], [...undecodable, safe]]) {
      const source = JSON.stringify({ format: 'taskharbor', version: 2, todos: [], lists, activity: [], launches: [], preserved })
      assert.throws(() => backupHistory(source), /Invalid backup preserved/)
      for (const chunked of [false, true]) {
        let input: { source: string } | { transferId: string } = { source }
        if (chunked) {
          const upload = await worker.request('import.begin', { length: source.length })
          assert.ok(upload.ok)
          assert.ok((await worker.request('import.append', { id: upload.id, offset: 0, chunk: source })).ok)
          input = { transferId: upload.id }
        }
        const result = await worker.request('todo.import', input)
        assert.ok(!result.ok && /Invalid backup preserved/.test(result.error), JSON.stringify(result))
        assert.deepEqual(writes, [])
        assert.deepEqual(host.data().storage, initial)
        if ('transferId' in input) assert.ok((await worker.request('transfer.release', { id: input.transferId })).ok)
      }
    }
  } finally { await worker.deactivate() }
})

for (const action of ['complete', 'edit', 'delete', 'import'] as const) {
  test(`${action} 保留无法解码的原始记录，业务仅操作正常任务`, async () => {
    const { host, worker } = await fixture([undecodable[0], safe, ...undecodable.slice(1)])
    try {
      const result = action === 'complete' ? await worker.request('todo.complete', { id: safe.id, done: true })
        : action === 'edit' ? await worker.request('todo.change', { changes: [patchBetween(safe, { ...safe, text: '已编辑的正常任务' })!] })
        : action === 'delete' ? await worker.request('todo.change', { changes: [{ kind: 'delete', id: safe.id, expected: safe }] })
        : await worker.request('todo.import', { source: '- [ ] 新导入的正常任务' })
      assert.ok(result.ok, JSON.stringify(result))
      const todos = await readTodos(worker)
      if (action === 'complete') assert.equal(todos[0].done, true)
      if (action === 'edit') assert.equal(todos[0].text, '已编辑的正常任务')
      if (action === 'delete') assert.deepEqual(todos, [])
      if (action === 'import') assert.equal(todos.length, 2)
      assert.deepEqual((host.data().storage.todos as unknown[]).slice(todos.length), undecodable)
      assert.ok(worker.logs.some(line => line.includes('保留了 3 条无法解码的记录')))
    } finally { await worker.deactivate() }
  })
}

test('连续写入与 worker 重启不重复或丢失无法解码的记录', async () => {
  const { host, worker } = await fixture([...undecodable, safe])
  let stored: unknown[] = []
  try {
    for (const done of [true, false, true, false]) {
      assert.ok((await worker.request('todo.complete', { id: safe.id, done })).ok)
      const todos = await readTodos(worker)
      stored = host.data().storage.todos as unknown[]
      assert.equal(stored.length, 1 + undecodable.length)
      assert.deepEqual(stored.slice(todos.length), undecodable)
      assert.equal(todos[0].done, done)
    }
  } finally { await worker.deactivate() }
  const restarted = await fixture(stored)
  try {
    assert.ok((await restarted.worker.request('todo.complete', { id: safe.id, done: true })).ok)
    assert.deepEqual((restarted.host.data().storage.todos as unknown[]).slice(1), undecodable)
  } finally { await restarted.worker.deactivate() }
})

test('自动归档写入分片后，重启和完整备份仍保留损坏的大记录', async () => {
  const at = 14 * 86_400_000 + 1
  const broken = { id: 17, text: '损坏原文'.repeat(30_000) }
  const completed = { ...safe, done: true, doneAt: 1 }
  const host = mockHost({ storage: { todos: [completed, broken] as never } })
  for (let activation = 0; activation < 2; activation++) {
    const handle = createWorker(async () => ({ environments: [] }), {
      timers: false, now: () => at,
      inbox: { path: '/fixture/inbox', take: async () => undefined, ack: async () => undefined }
    })
    const worker = await mountWorker(handle, { host })
    try {
      await handle.look()
      assert.deepEqual(await readTodos(worker), [{ ...completed, archivedAt: at }])
      assert.ok(!Array.isArray(host.data().storage.todos))
      const prepared = await worker.request('backup.prepare')
      assert.ok(prepared.ok)
      let source = ''
      while (source.length < prepared.length) {
        const part = await worker.request('backup.read', { id: prepared.id, offset: source.length })
        assert.ok(part.ok)
        source += part.chunk
      }
      assert.deepEqual(JSON.parse(source).preserved, [broken])
      assert.ok((await worker.request('transfer.release', { id: prepared.id })).ok)
    } finally { await worker.deactivate() }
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
