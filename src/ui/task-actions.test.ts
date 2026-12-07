import { assert, test } from 'orca/testing'
import { initialState } from './state.ts'
import { allowsTaskAction, taskActions } from './task-actions.ts'
import type { Todo } from '../core/types.ts'

const task: Todo = { id: 'task', text: 'Review delivery', done: false, createdAt: 1 }

test('task actions distinguish open, finished and archived records without mutating state', () => {
  const state = initialState()
  const before = JSON.stringify(state)
  const ids = (value: Todo, primary: string[]) => taskActions(state, value, primary).map(action => action.id)
  assert.deepEqual(ids(task, ['launch', 'edit']), ['move-up', 'move-down', 'archive', 'delete'])
  assert.deepEqual(ids({ ...task, done: true }, []), ['edit', 'move-up', 'move-down', 'archive', 'delete'])
  assert.deepEqual(ids({ ...task, archivedAt: 0 }, []), ['restore', 'delete'])
  assert.deepEqual(ids(task, ['archive', 'delete', 'move-up', 'move-down']), ['launch', 'edit'])
  assert.equal(JSON.stringify(state), before)
})

test('menu visibility matches dispatch eligibility for every task action', () => {
  const state = initialState()
  const bound: Todo = { ...task, binding: { kind: 'workspace', hostId: 'local', projectId: 'p', projectName: 'App', workspaceId: 'w', workspaceName: 'Fix' } }
  state.projects = [{ id: 'p', hostId: 'local', name: 'App', kind: 'git', path: '/app', workspaces: [
    { id: 'w', name: 'Fix', path: '/app/fix', kind: 'worktree', branch: 'fix', uniqueId: true },
  ] }]
  const ids = ['launch', 'edit', 'jump', 'move-up', 'move-down', 'move-list', 'archive', 'restore', 'delete'] as const
  for (const value of [task, { ...task, done: true }, { ...task, archivedAt: 1 }, bound, { ...bound, archivedAt: 1 }]) {
    const visible = taskActions(state, value, []).map(action => action.id)
    for (const id of ids) assert.equal(visible.includes(id), allowsTaskAction(state, value, id), `${id} on ${value.archivedAt ? 'archived' : value.done ? 'finished' : 'open'} task`)
  }
})

test('a workspace jump requires a verified stable identity; moving requires another list', () => {
  const state = initialState()
  const bound: Todo = { ...task, binding: { kind: 'workspace', hostId: 'local', projectId: 'p', projectName: 'App', workspaceId: 'w', workspaceName: 'Fix' } }
  state.projects = [{ id: 'p', hostId: 'local', name: 'App', kind: 'git', path: '/app', workspaces: [
    { id: 'w', name: 'Fix', path: '/app/fix', kind: 'worktree', branch: 'fix', uniqueId: false },
  ] }]
  assert.equal(allowsTaskAction(state, bound, 'jump'), false)
  state.projects[0].workspaces[0].uniqueId = true
  assert.equal(allowsTaskAction(state, bound, 'jump'), true)
  const archivedBound = { ...bound, archivedAt: 1 }
  assert.equal(allowsTaskAction(state, archivedBound, 'jump'), true)
  assert.deepEqual(taskActions(state, archivedBound, []).map(action => action.id), ['jump', 'restore', 'delete'])
  state.prefs.lists = [{ id: 'work', title: 'Work' }]
  assert.equal(allowsTaskAction(state, { ...task, list: 'work' }, 'move-list'), false)
  state.prefs.lists.push({ id: 'default', title: 'Inbox' })
  assert.equal(allowsTaskAction(state, { ...task, list: 'work' }, 'move-list'), true)
})

test('stale task actions are refused but unrelated panel controls remain available', () => {
  const state = initialState()
  const archived = { ...task, archivedAt: 1 }
  for (const action of ['launch', 'edit', 'jump', 'move-up', 'move-down', 'move-list', 'archive']) {
    assert.equal(allowsTaskAction(state, archived, action), false, action)
  }
  assert.equal(allowsTaskAction(state, archived, 'restore'), true)
  assert.equal(allowsTaskAction(state, archived, 'delete'), true)
  assert.equal(allowsTaskAction(state, { ...task, done: true }, 'launch'), false)
  assert.equal(allowsTaskAction(state, undefined, 'delete'), false)
  assert.equal(allowsTaskAction(state, undefined, 'calendar-toggle'), true)
})
