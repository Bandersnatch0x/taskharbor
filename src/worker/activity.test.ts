import { readTodos, snapshotValue } from './snapshot-fixture.ts'
import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { createWorker } from '../worker.ts'
import { ACTIVITY_KEY, activityPage, parseActivity } from '../core/activity.ts'
import { patchBetween } from '../core/todo-changes.ts'
import { fullBackup, MAX_TRANSFER_BYTES, TRANSFER_CHUNK_UNITS } from '../core/backup.ts'
import { parsePrefs } from '../core/prefs.ts'
import type { StoredLaunch } from '../core/launch-journal.ts'
import type { Todo } from '../core/types.ts'
import { taskIntent } from '../ui/task-intent.ts'
import { WRITE_JOURNAL_KEY } from './writes.ts'

const quiet = { timers: false, now: () => 100, inbox: { path: '/fixture/inbox', take: async () => undefined, ack: async () => undefined } }
const cli = async () => ({ environments: [] })
const task: Todo = { id: 'task', text: 'Review work', done: false, createdAt: 1, completionPolicy: 'manual' }
const unknown: StoredLaunch = {
  preview: { id: 'launch-id', todoId: task.id, agent: 'codex', text: task.text, prompt: task.text, target: { binding: { kind: 'workspace', hostId: 'local', projectId: 'p', projectName: 'Web', workspaceId: 'w', workspaceName: 'Fix' }, path: '/repo/fix', environment: 'local', worktree: 'identity:known' } },
  before: { text: task.text }, result: { id: 'launch-id', todoId: task.id, state: 'unknown', target: { binding: { kind: 'workspace', hostId: 'local', projectId: 'p', projectName: 'Web', workspaceId: 'w', workspaceName: 'Fix' }, path: '/repo/fix', environment: 'local', worktree: 'identity:known' }, message: 'Unknown', operationId: '1795096800000-0123456789abcdef0123456789abcdef', canRecover: true }, cwd: '/original'
}

test('activity follows completed commits, repeated requests do not double count, and undo retains the original event', async () => {
  const host = mockHost({ storage: { todos: [] } })
  let now = 100
  const worker = await mountWorker(createWorker(cli, { ...quiet, now: () => now }), { host })
  try {
    const created = await worker.request('todo.change', { changes: [{ kind: 'create', todo: task }] })
    assert.ok(created.ok)
    await worker.request('todo.change', { changes: [{ kind: 'create', todo: task }] })
    assert.equal(parseActivity(host.data().storage[ACTIVITY_KEY]).length, 1)
    await worker.request('todo.complete', { id: task.id, done: true })
    now = 200
    await worker.request('todo.complete', { id: task.id, done: true })
    const [done] = await readTodos(worker)
    assert.equal(done.doneAt, 100)
    now = 100
    const archived = await worker.request('todo.change', { changes: [patchBetween(done, { ...done, archivedAt: 30 })!] })
    assert.ok(archived.ok && archived.undo)
    await worker.request('todo.undo', { token: archived.undo.token })
    const events = parseActivity(host.data().storage[ACTIVITY_KEY])
    assert.deepEqual(events.map(event => [event.kind, event.actor]), [['created', 'user'], ['completed', 'user'], ['archived', 'user'], ['restored', 'undo']])
    const firstReply = await worker.request('activity.list', { limit: 2, todoId: task.id, from: 100, to: 101 })
    assert.ok(firstReply.ok)
    const first = await snapshotValue(worker, firstReply)
    assert.ok(first.next)
    const olderReply = await worker.request('activity.list', { limit: 2, before: first.next })
    assert.ok(olderReply.ok)
    const older = await snapshotValue(worker, olderReply)
    assert.deepEqual([...first.items, ...older.items].map(event => event.kind), ['restored', 'archived', 'completed', 'created'])
    assert.equal((await worker.request('activity.list', { limit: 101 })).ok, false)
  } finally { await worker.deactivate() }
})

test('manual and Markdown-imported tasks archive through a JSON-compatible panel request', async () => {
  const host = mockHost({ storage: { todos: [] } })
  const worker = await mountWorker(createWorker(cli, quiet), { host })
  try {
    assert.ok((await worker.request('todo.change', { changes: [{ kind: 'create', todo: task }] })).ok)
    const imported = await worker.request('todo.import', { source: '- [ ] Imported task !low' })
    assert.ok(imported.ok)
    assert.equal(imported.count, 1)
    const todos = await readTodos(worker)
    assert.deepEqual(todos.map(todo => [todo.text, todo.priority]), [[task.text, undefined], ['Imported task', 'low']])

    const archivedAt = 200
    for (const todo of todos) {
      const input = { changes: taskIntent(todo, { kind: 'archive', at: archivedAt }) }
      assert.deepEqual(input, JSON.parse(JSON.stringify(input)))
      const archived = await worker.request('todo.change', input)
      assert.ok(archived.ok && archived.undo)
      assert.deepEqual(archived.conflicts, [])
    }
    assert.deepEqual(await readTodos(worker), todos.map(todo => ({ ...todo, archivedAt })))
  } finally { await worker.deactivate() }
})

test('activity storage failure leaves the original task intact and retry creates exactly one event', async () => {
  const host = mockHost({ storage: { todos: [task] as never, activity: [] } })
  const handle = createWorker(cli, quiet)
  let fail = true
  const worker = await mountWorker({ default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage, set: async (key, value) => {
      if (fail && key === ACTIVITY_KEY) throw new Error('History unavailable')
      await orca.storage.set(key, value)
    } } })
  } }, { host })
  try {
    assert.equal((await worker.request('todo.complete', { id: task.id, done: true })).ok, false)
    assert.deepEqual(await readTodos(worker), [task])
    assert.deepEqual(host.data().storage.activity, [])
    fail = false
    assert.deepEqual(await worker.request('todo.complete', { id: task.id, done: true }), { ok: true })
    assert.equal(parseActivity(host.data().storage.activity).length, 1)
    assert.equal(host.data().storage[WRITE_JOURNAL_KEY] ?? null, null)
  } finally { await handle.deactivate(); await worker.deactivate() }
})

test('worker startup recovers a partial write before exposing its snapshot or allowing a new edit', async () => {
  const after = { ...task, done: true, doneAt: 90 }
  const host = mockHost({ storage: { todos: [after] as never, activity: [], [WRITE_JOURNAL_KEY]: { phase: 'prepared', writes: [{ key: 'todos', before: [task], after: [after] }, { key: 'activity', before: [], after: [] }] } as never } })
  const worker = await mountWorker(createWorker(cli, quiet), { host })
  try {
    assert.deepEqual(await readTodos(worker), [task])
    const result = await worker.request('todo.change', { changes: [patchBetween(task, { ...task, text: 'New edit' })!] })
    assert.ok(result.ok && !result.conflicts.length)
    assert.equal((await readTodos(worker))[0].text, 'New edit')
    assert.equal(parseActivity(host.data().storage.activity)[0].kind, 'updated')
  } finally { await worker.deactivate() }
})

test('full backup retains activity and unknown launches, merges without overwrites, and never grants replay authority', async () => {
  const sourceHost = mockHost({ storage: { todos: [task] as never, launches: [unknown] as never } })
  const sourceWorker = await mountWorker(createWorker(cli, quiet), { host: sourceHost })
  let backup = ''
  try {
    await sourceWorker.request('todo.complete', { id: task.id, done: true })
    const result = await sourceWorker.request('backup.prepare')
    assert.ok(result.ok)
    while (backup.length < result.length) {
      const part = await sourceWorker.request('backup.read', { id: result.id, offset: backup.length })
      assert.ok(part.ok)
      backup += part.chunk
    }
    await sourceWorker.request('transfer.release', { id: result.id })
    const raw = JSON.parse(backup)
    assert.equal(raw.format, 'taskharbor')
    assert.equal(raw.version, 2)
    assert.equal(raw.launches[0].result.state, 'unknown')
    assert.equal(raw.activity[0].kind, 'completed')
  } finally { await sourceWorker.deactivate() }
  const local = { ...task, text: 'Local edit must survive' }
  const host = mockHost({ storage: { todos: [local] as never } })
  const worker = await mountWorker(createWorker(async () => { throw new Error('Import must never invoke CLI') }, quiet), { host })
  try {
    const legacy = JSON.stringify({ ...JSON.parse(backup), format: 'taskharbor' })
    const result = await worker.request('todo.import', { source: legacy })
    assert.ok(result.ok && result.count === 0)
    assert.equal(result.activityCount, 1)
    assert.equal(result.launchCount, 1)
    assert.deepEqual(await readTodos(worker), [local])
    const records = (host.data().storage.launches as unknown as StoredLaunch[])
    assert.equal(records[0].imported, true)
    assert.equal(records[0].result.canRecover, false)
    assert.equal((await worker.request('launch.recover', { id: 'launch-id' })).ok, false)
    const again = await worker.request('todo.import', { source: backup })
    assert.ok(again.ok)
    assert.equal(again.activityCount, 0)
    assert.equal(again.launchCount, 0)
    assert.equal(parseActivity(host.data().storage.activity).length, 1)
    assert.equal((host.data().storage.launches as unknown[]).length, 1)
    const altered = JSON.parse(backup)
    altered.activity[0].title = 'Conflicting history'
    assert.equal((await worker.request('todo.import', { source: JSON.stringify(altered) })).ok, false)
    assert.equal(parseActivity(host.data().storage.activity)[0].title, task.text)
    const malformed = JSON.parse(backup)
    malformed.todos[0].launch = { fake: true }
    assert.equal((await worker.request('todo.import', { source: JSON.stringify(malformed) })).ok, false)
  } finally { await worker.deactivate() }
})

test('backup limits are explicit, history is not truncated, and dated queries include imported earlier records', () => {
  assert.throws(() => fullBackup([{ ...task, text: 'x'.repeat(MAX_TRANSFER_BYTES) }], parsePrefs(null).lists, { activity: [], launches: [] }, 100), /No history was truncated/)
  const record = { id: 'new', todoId: task.id, title: task.text, list: 'default', at: 100, kind: 'created' as const, actor: 'user' as const }
  const history = [record, { ...record, id: 'imported-old', at: 50 }]
  assert.deepEqual(activityPage(history, { from: 50, to: 101 }).items.map(event => event.id), ['new', 'imported-old'])
})

test('a backup above the old transfer cap restores tasks and history once through bounded worker requests', async () => {
  const todos = Array.from({ length: 100 }, (_, index) => ({ ...task, id: `task-${index}`, text: `Task ${index}\n${'x'.repeat(12000)}` }))
  const activity = Array.from({ length: 500 }, (_, index) => ({ id: `event-${index}`, todoId: 'task-0', title: 'Historical task', list: 'default', at: index, kind: 'updated' as const, actor: 'user' as const, detail: '史'.repeat(60) }))
  const launch = { ...unknown, preview: { ...unknown.preview, prompt: 'Actual prompt '.repeat(24_000) } }
  const source = fullBackup(todos, parsePrefs(null).lists, { activity, launches: [launch] }, 100)
  assert.ok(new TextEncoder().encode(source).length > 1024 * 1024)
  const host = mockHost()
  const worker = await mountWorker(createWorker(async () => { throw new Error('Import must never invoke CLI') }, quiet), { host })
  try {
    const started = await worker.request('import.begin', { length: source.length })
    assert.ok(started.ok)
    assert.equal((await worker.request('todo.import', { transferId: started.id })).ok, false)
    assert.deepEqual(await readTodos(worker), [])
    for (let offset = 0; offset < source.length; offset += TRANSFER_CHUNK_UNITS) {
      const input = { id: started.id, offset, chunk: source.slice(offset, offset + TRANSFER_CHUNK_UNITS) }
      assert.ok(new TextEncoder().encode(JSON.stringify(input)).length < 64 * 1024)
      assert.ok((await worker.request('import.append', input)).ok)
    }
    const result = await worker.request('todo.import', { transferId: started.id })
    assert.ok(result.ok)
    assert.equal(result.count, todos.length)
    assert.equal(result.activityCount, activity.length)
    assert.equal(result.launchCount, 1)
    assert.deepEqual(await worker.request('todo.import', { transferId: started.id }), result)
    assert.deepEqual(await readTodos(worker), todos)
    const data = host.data().storage
    assert.equal(parseActivity(data.activity).length, activity.length + todos.length)
    assert.ok(!Array.isArray(data.todos))
    assert.ok(!Array.isArray(data.launches))
    assert.ok(Object.keys(data).every(key => !key.startsWith(WRITE_JOURNAL_KEY)))
    for (const value of Object.values(data)) assert.ok(new TextEncoder().encode(JSON.stringify(value)).length <= 256 * 1024)
    await worker.request('transfer.release', { id: started.id })
    assert.equal((await worker.request('todo.import', { transferId: started.id })).ok, false)
    await worker.deactivate()
    const restarted = await mountWorker(createWorker(async () => { throw new Error('Restore must never invoke CLI') }, quiet), { host })
    try {
      assert.deepEqual(await readTodos(restarted), todos)
      const exported = await restarted.request('backup.prepare')
      assert.ok(exported.ok)
      const saved: { todos: Todo[]; launches: StoredLaunch[] } = await snapshotValue(restarted, { transfer: exported })
      assert.deepEqual(saved.todos, todos)
      assert.equal(saved.launches[0].preview.prompt, launch.preview.prompt)
      assert.equal(saved.launches[0].imported, true)
      const complete = await restarted.request('todo.complete', { id: 'task-0', done: true })
      assert.ok(complete.ok)
      assert.equal((await readTodos(restarted))[0].done, true)
    } finally { await restarted.deactivate() }
  } finally { await worker.deactivate() }
})
