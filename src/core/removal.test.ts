import { assert, test } from 'orca/testing'
import type { Directory } from '../protocol.ts'
import type { Todo } from './types.ts'
import { applyRemoval, removedWorkspace } from './removal.ts'
import { parseTodos } from './todo-decoder.ts'
import { exportJson, importFile } from './transfer.ts'

const project = { hostId: 'ssh:build', id: 'p', name: 'Same name', path: '/repo', kind: 'git' as const }
const workspace = { id: 'w', kind: 'worktree' as const, name: 'Fix', path: '/repo/fix', branch: 'fix', uniqueId: true }
const before: Directory = { projects: [{ ...project, workspaces: [workspace] }], listedWorkspaceIds: ['w'], labels: [], coverage: { projects: 'listed', workspaces: 'listed' } }
const after: Directory = { ...before, listedWorkspaceIds: [], projects: [{ ...project, workspaces: [] }] }
const event = { workspaceId: 'w', kind: 'worktree' as const, path: '/repo/fix' }

test('removal requires unique prior identity, matching path and complete before/after evidence', () => {
  const proof = removedWorkspace(before, after, event, 100)
  assert.equal(proof?.binding.hostId, 'ssh:build')
  assert.equal(proof?.binding.projectId, 'p')
  assert.equal(proof?.binding.workspaceId, 'w')
  assert.deepEqual(removedWorkspace(before, after, { ...event, workspaceId: 'internal', workspaceListId: 'w' }, 100), proof)
  assert.equal(removedWorkspace(before, { ...after, listedWorkspaceIds: ['w'] }, event, 100), undefined)
  assert.equal(removedWorkspace(before, { ...after, listedWorkspaceIds: undefined }, event, 100), undefined)
  for (const next of [before, { ...after, projects: [] }, { ...after, coverage: { projects: 'listed' as const, workspaces: 'truncated' as const } }]) {
    assert.equal(removedWorkspace(before, next, event, 100), undefined)
  }
  assert.equal(removedWorkspace(undefined, after, event, 100), undefined)
  assert.equal(removedWorkspace(before, after, { ...event, path: '/different' }, 100), undefined)
  const ambiguous = { ...before, projects: [...before.projects, { ...project, hostId: 'local', workspaces: [workspace] }] }
  assert.equal(removedWorkspace(ambiguous, after, event, 100), undefined)
  assert.equal(removedWorkspace({ ...before, coverage: { projects: 'unavailable', workspaces: 'listed' } }, after, event, 100), undefined)
})

test('confirmed removal preserves body, history and other bindings across repeated delivery and storage', () => {
  const proof = removedWorkspace(before, after, event, 100)!
  const task: Todo = { id: 'a', text: 'Keep body', done: false, createdAt: 1, binding: proof.binding }
  const todos = [task, { ...task, id: 'done', done: true, doneAt: 5, archivedAt: 6 }, { ...task, id: 'other', binding: { ...proof.binding, hostId: 'local' } }, { ...task, id: 'rebound', binding: { ...proof.binding, workspaceId: 'new' } }]
  const changed = applyRemoval(todos, proof)
  assert.equal(changed.filter(todo => todo.removedTarget).length, 2)
  assert.equal(changed[0].binding, undefined)
  assert.equal(changed[0].text, task.text)
  assert.equal(changed[1].archivedAt, 6)
  assert.deepEqual(changed.slice(2), todos.slice(2))
  assert.deepEqual(applyRemoval(changed, proof), changed)
  assert.deepEqual(parseTodos(JSON.parse(JSON.stringify(changed))), changed)
  const backup = importFile(exportJson(changed, [], 100), [], [], 'default', () => 'unused', 101, '2026-11-19')
  assert.deepEqual(backup.todos, changed)
  assert.equal(parseTodos([{ ...task, removedTarget: { invalid: true } }])[0].text, task.text)
})
