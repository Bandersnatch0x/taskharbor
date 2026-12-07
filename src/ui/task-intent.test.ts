import { assert, test } from 'orca/testing'
import { applyTodoChanges } from '../core/todo-changes.ts'
import type { Todo } from '../core/types.ts'
import { taskIntent } from './task-intent.ts'

const binding = { kind: 'workspace', hostId: 'local', projectId: 'app', projectName: 'App', workspaceId: 'fix', workspaceName: 'Fix' } as const
const task: Todo = { id: 'shipping', text: 'Deliver\n- [ ] Review', createdAt: 1, done: true, doneAt: 2, binding }

test('archival intent merges unrelated concurrent updates and refuses a changed archive field', () => {
  const changes = taskIntent(task, { kind: 'archive', at: 5 })
  const concurrent = { ...task, text: 'New wording', priority: 'high' as const }
  const result = applyTodoChanges([concurrent], changes)
  assert.deepEqual(result.todos, [{ ...concurrent, archivedAt: 5 }])
  assert.deepEqual(result.conflicts, [])
  assert.deepEqual(applyTodoChanges([{ ...task, archivedAt: 4 }], changes).conflicts, ['shipping'])
  assert.deepEqual(taskIntent({ ...task, archivedAt: 5 }, { kind: 'archive', at: 5 }), [])
  const restored = applyTodoChanges(result.todos, taskIntent(result.todos[0], { kind: 'restore' })).todos[0]
  assert.deepEqual(restored, concurrent)
  assert.equal('archivedAt' in restored, false)
  assert.equal('archivedAt' in task, false)
})

test('list movement preserves task identity and workspace binding, including default-list encoding', () => {
  const moved = applyTodoChanges([task], taskIntent(task, { kind: 'move', list: 'release' })).todos[0]
  assert.deepEqual(moved, { ...task, list: 'release' })
  assert.deepEqual(applyTodoChanges([moved], taskIntent(moved, { kind: 'move', list: 'default' })).todos, [task])
  assert.deepEqual(taskIntent(task, { kind: 'move', list: 'default' }), [])
})

test('checkbox intent only changes text and never mutates an archived task or a stale text revision', () => {
  const changes = taskIntent(task, { kind: 'check', index: 0 })
  assert.deepEqual(applyTodoChanges([task], changes).todos, [{ ...task, text: 'Deliver\n- [x] Review' }])
  assert.deepEqual(applyTodoChanges([{ ...task, text: 'Updated elsewhere' }], changes).conflicts, ['shipping'])
  for (const index of [-1, 1.5, NaN, 9]) assert.deepEqual(taskIntent(task, { kind: 'check', index }), [])
  assert.deepEqual(taskIntent({ ...task, archivedAt: 0 }, { kind: 'check', index: 0 }), [])
})

test('deletion is conditional on the complete confirmed record', () => {
  const changes = taskIntent(task, { kind: 'delete' })
  assert.deepEqual(applyTodoChanges([task], changes).todos, [])
  const concurrent = { ...task, priority: 'urgent' as const }
  const result = applyTodoChanges([concurrent], changes)
  assert.deepEqual(result.todos, [concurrent])
  assert.deepEqual(result.conflicts, ['shipping'])
})
