import { readTodos } from './snapshot-fixture.ts'
import { assert, hostError, mockHost, mountWorker, test } from 'orca/testing'
import type { Todo } from '../core/types.ts'
import { patchBetween } from '../core/todo-changes.ts'
import { createWorker } from '../worker.ts'

const project = { hostId: 'ssh:build', id: 'p', name: 'Web', kind: 'git', path: '/repo' }
const workspace = { hostId: project.hostId, projectId: project.id, id: 'listed-w', kind: 'worktree', name: 'Fix', path: '/repo/fix', branch: 'fix', project: project.name }
const event = { workspaceId: 'internal-w', workspaceListId: workspace.id, kind: 'worktree' as const, path: workspace.path }
const task: Todo = { id: 'a', text: 'Keep the body', done: false, createdAt: 1, binding: { kind: 'workspace', hostId: project.hostId, projectId: project.id, projectName: project.name, workspaceId: workspace.id, workspaceName: workspace.name } }
const options = { timers: false, now: () => 100, inbox: { path: '/fixture/inbox', take: async () => undefined, ack: async () => undefined } }
const cli = async () => ({ environments: [] })
function fixture(todos: Todo[] = [task]) {
  return mockHost({ storage: { todos: todos as never }, results: {
    'project.list': { projects: [project], truncated: false },
    'workspace.list': { workspaces: [workspace], truncated: false },
    'notifications.show': { delivered: true }
  } })
}

test('workspace removal detaches all matching lists once, persists through restart and keeps other identities', async () => {
  const host = fixture([task, { ...task, id: 'archived', list: 'old-list', done: true, doneAt: 10, archivedAt: 20 }, { ...task, id: 'local', binding: { ...task.binding!, hostId: 'local' } }])
  const worker = await mountWorker(createWorker(cli, options), { host })
  try {
    await worker.request('projects.list')
    host.respond('workspace.list', { workspaces: [], truncated: false })
    await worker.emit('workspace.removed', event)
    await worker.emit('workspace.removed', event)
    const todos = await readTodos(worker)
    assert.equal(todos[0].binding, undefined)
    assert.equal(todos[0].removedTarget?.binding.hostId, project.hostId)
    assert.equal(todos[1].archivedAt, 20)
    assert.equal(todos[1].removedTarget?.path, workspace.path)
    assert.deepEqual(todos[2].binding, { ...task.binding!, hostId: 'local' })
    assert.equal(host.callsOf('notifications.show').length, 1)
    assert.deepEqual(host.callsOf('notifications.show')[0], { title: 'Workspace removed', body: '2 to-dos kept. Review their targets in TaskHarbor.' })
  } finally { await worker.deactivate() }
  const restarted = await mountWorker(createWorker(cli, options), { host })
  try {
    assert.equal((await readTodos(restarted))[0].removedTarget?.status, 'pending')
    await restarted.emit('workspace.removed', event)
    assert.equal(host.callsOf('notifications.show').length, 1)
  } finally { await restarted.deactivate() }
})

test('missing evidence, hidden projects, truncated lists and IDs reused in hidden projects preserve bindings', async () => {
  for (const situation of ['no-before', 'project-missing', 'project-hidden', 'truncated', 'unavailable', 'hidden-id']) {
    const host = fixture()
    if (situation === 'no-before') host.respond('workspace.list', { workspaces: [], truncated: false })
    const worker = await mountWorker(createWorker(cli, options), { host })
    try {
      if (situation !== 'no-before') await worker.request('projects.list')
      host.respond('workspace.list', { workspaces: [], truncated: situation === 'truncated' })
      if (situation === 'project-missing') host.respond('project.list', { projects: [], truncated: false })
      if (situation === 'project-hidden') host.respond('project.list', { projects: [{ ...project, hidden: true }], truncated: false })
      if (situation === 'unavailable') host.respond('workspace.list', () => { throw hostError('timeout', 'offline') })
      if (situation === 'hidden-id') {
        host.respond('project.list', { projects: [project, { ...project, id: 'hidden', hidden: true }], truncated: false })
        host.respond('workspace.list', { workspaces: [{ ...workspace, projectId: 'hidden' }], truncated: false })
      }
      await worker.emit('workspace.removed', event)
      assert.deepEqual((await readTodos(worker))[0], task, situation)
      assert.equal(host.callsOf('notifications.show').length, 0)
    } finally { await worker.deactivate() }
  }
})

test('keep, rebind, deletion and undo use conditional snapshots and cannot undo a newer binding', async () => {
  const host = fixture()
  const worker = await mountWorker(createWorker(cli, options), { host })
  try {
    await worker.request('projects.list')
    host.respond('workspace.list', { workspaces: [], truncated: false })
    await worker.emit('workspace.removed', event)
    const [removed] = await readTodos(worker)
    const keep = await worker.request('todo.keepRemoved', { id: task.id, removedTarget: removed.removedTarget! })
    assert.ok(keep.ok && keep.undo)
    assert.equal((await readTodos(worker))[0].removedTarget?.status, 'kept')
    assert.deepEqual(await worker.request('todo.undo', keep.undo), { ok: false, error: 'Invalid undo request.' })
    assert.deepEqual(await worker.request('todo.undo', { token: keep.undo.token }), { ok: true, restored: 1 })
    const keepAgain = await worker.request('todo.keepRemoved', { id: task.id, removedTarget: removed.removedTarget! })
    assert.ok(keepAgain.ok && keepAgain.undo)
    const [kept] = await readTodos(worker)
    const rebound = { ...kept, binding: { ...task.binding!, projectId: 'new' } }
    const changed = await worker.request('todo.change', { changes: [patchBetween(kept, rebound)!] })
    assert.ok(changed.ok && !changed.conflicts.length)
    assert.deepEqual(await worker.request('todo.undo', { token: keepAgain.undo.token }), { ok: true, restored: 0 })
    assert.equal((await worker.request('todo.keepRemoved', { id: task.id, removedTarget: removed.removedTarget! })).ok, false)
    const staleDelete = await worker.request('todo.change', { changes: [{ kind: 'delete', id: task.id, expected: removed }] })
    assert.ok(staleDelete.ok && staleDelete.conflicts.length === 1)
    const deleted = await worker.request('todo.change', { changes: [{ kind: 'delete', id: task.id, expected: rebound }] })
    assert.ok(deleted.ok && deleted.undo)
    assert.deepEqual(await worker.request('todo.undo', { token: deleted.undo.token }), { ok: true, restored: 1 })
    assert.deepEqual((await readTodos(worker))[0].binding, rebound.binding)
  } finally { await worker.deactivate() }
})

test('a panel refresh queued with the event cannot replace its prior identity evidence', async () => {
  const host = fixture()
  const worker = await mountWorker(createWorker(cli, options), { host })
  try {
    await worker.request('projects.list')
    host.respond('workspace.list', { workspaces: [], truncated: false })
    await Promise.all([worker.request('projects.list'), worker.emit('workspace.removed', event)])
    assert.equal((await readTodos(worker))[0].removedTarget?.status, 'pending')
  } finally { await worker.deactivate() }
})

test('notification failure never loses the review entry or repeats the removal notice', async () => {
  for (const outcome of ['undelivered', 'unknown']) {
    const host = fixture()
    host.respond('notifications.show', () => {
      if (outcome === 'unknown') throw hostError('timeout', 'notification acknowledgement lost')
      return { delivered: false }
    })
    const worker = await mountWorker(createWorker(cli, options), { host })
    try {
      await worker.request('projects.list')
      host.respond('workspace.list', { workspaces: [], truncated: false })
      await worker.emit('workspace.removed', event)
      await worker.emit('workspace.removed', event)
      assert.equal((await readTodos(worker))[0].removedTarget?.status, 'pending')
      assert.equal(host.callsOf('notifications.show').length, 1)
      assert.ok(worker.logs.some(log => String(log).includes('notice was not delivered') || String(log).includes('acknowledgement lost')))
    } finally { await worker.deactivate() }
  }
})

test('cleanup is all-or-nothing for the confirmed records, preserves new additions and is reversible', async () => {
  const host = fixture([task, { ...task, id: 'archived', done: true, archivedAt: 4 }])
  const worker = await mountWorker(createWorker(cli, options), { host })
  try {
    await worker.request('projects.list')
    host.respond('workspace.list', { workspaces: [], truncated: false })
    await worker.emit('workspace.removed', event)
    const confirmed = await readTodos(worker)
    const rebound = { ...confirmed[0], binding: { ...task.binding!, projectId: 'new' } }
    const changed = await worker.request('todo.change', { changes: [patchBetween(confirmed[0], rebound)!] })
    assert.ok(changed.ok)
    assert.equal((await worker.request('todo.deleteRemoved', { todos: confirmed })).ok, false)
    assert.equal((await readTodos(worker)).length, 2)
    const added = { id: 'new', text: 'Keep new task', done: false, createdAt: 2 }
    await worker.request('todo.change', { changes: [{ kind: 'create', todo: added }] })
    const deleted = await worker.request('todo.deleteRemoved', { todos: [confirmed[1]] })
    assert.ok(deleted.ok && deleted.count === 1)
    assert.deepEqual((await readTodos(worker)).map(todo => todo.id), ['a', 'new'])
    assert.deepEqual(await worker.request('todo.undo', { token: deleted.undo.token }), { ok: true, restored: 1 })
    const restored = await readTodos(worker)
    assert.deepEqual(restored.find(todo => todo.id === 'archived'), confirmed[1])
    assert.deepEqual(restored.find(todo => todo.id === 'a')?.binding, rebound.binding)
    assert.equal((await worker.request('todo.deleteRemoved', { todos: [rebound] })).ok, false)
    assert.equal((await worker.request('todo.deleteRemoved', { todos: [] })).ok, false)
  } finally { await worker.deactivate() }
})

test('a rebind queued before removal survives and a failed removal write can retry without a false notice', async () => {
  const host = fixture([task, { ...task, id: 'changed' }])
  const handle = createWorker(cli, options)
  let fail = false
  const worker = await mountWorker({ default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
      if (fail && key === 'todos') throw new Error('Storage unavailable')
      await orca.storage.set(key, value)
    } } })
  } }, { host })
  try {
    await worker.request('projects.list')
    const original = { ...task, id: 'changed' }
    const rebound = { ...original, binding: { ...task.binding!, projectId: 'other' } }
    await worker.request('todo.change', { changes: [patchBetween(original, rebound)!] })
    host.respond('workspace.list', { workspaces: [], truncated: false })
    fail = true
    await worker.emit('workspace.removed', event)
    assert.deepEqual((await readTodos(worker))[0], task)
    assert.equal(host.callsOf('notifications.show').length, 0)
    assert.ok(worker.logs.some(log => String(log).includes('Storage unavailable')))
    fail = false
    await worker.emit('workspace.removed', event)
    const todos = await readTodos(worker)
    assert.equal(todos[0].binding, undefined)
    assert.deepEqual(todos[1].binding, rebound.binding)
    assert.equal(host.callsOf('notifications.show').length, 1)
  } finally { await handle.deactivate(); await worker.deactivate() }
})
