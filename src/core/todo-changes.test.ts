import { assert, test } from 'orca/testing'
import { applyTodoChanges, applyTodoUndo, assertUniqueTodoWrites, patchBetween } from './todo-changes.ts'
import type { Todo } from './types.ts'

const binding = { kind: 'workspace' as const, hostId: 'local', projectId: 'p1', projectName: 'web', workspaceId: 'w1', workspaceName: 'fix' }

function patch(before: Todo, after: Todo, current = before) {
  const change = patchBetween(current, after, before)
  assert.ok(change)
  return change
}

test('editing one field keeps unrelated concurrent fields', () => {
  const before: Todo = { id: 'a', text: 'Old', done: false, createdAt: 1 }
  const current: Todo = { ...before, priority: 'high', agent: { terminalId: 't1', title: 'Review', sentAt: 2, state: 'working' } }
  const after: Todo = { ...before, text: 'New' }
  const result = applyTodoChanges([current], [patch(before, after, current)])
  assert.deepEqual(result.conflicts, [])
  assert.deepEqual(result.todos, [{ ...current, text: 'New' }])
  assert.deepEqual(result.undo.changes[0], {
    kind: 'patched', id: 'a', fields: ['text'],
    before: { text: { exists: true, value: 'Old' } },
    after: { text: { exists: true, value: 'New' } }
  })
})

test('delete undo retains repeated neighbor positions across batches and later insertions', () => {
  const a: Todo = { id: 'dup', text: 'A\nFirst body', done: false, createdAt: 1 }
  const b: Todo = { ...a, text: 'B\nSecond body', createdAt: 2 }
  const c: Todo = { ...a, id: 'c', text: 'C\nMiddle body' }
  const d: Todo = { ...a, id: 'd', text: 'D' }
  const added: Todo = { ...a, id: 'added', text: 'New task' }
  for (const before of [[c, a, b], [a, c, b], [a, b, c]]) {
    const deleted = applyTodoChanges(before, [{ kind: 'delete', id: c.id, expected: c }])
    assert.deepEqual(applyTodoUndo(deleted.todos, deleted.undo).todos, before)
  }
  const batch = applyTodoChanges([a, c, d, b], [c, d].map(todo => ({ kind: 'delete', id: todo.id, expected: todo })))
  assert.deepEqual(applyTodoUndo([added, ...batch.todos], batch.undo).todos, [added, a, c, d, b])
  const single = applyTodoChanges([a, c, b, d], [{ kind: 'delete', id: c.id, expected: c }])
  assert.deepEqual(applyTodoUndo([a, b], single.undo).todos, [a, c, b])
})

test('duplicate legacy IDs are explicit conflicts and never cross-delete or overwrite', () => {
  const first: Todo = { id: 'legacy-duplicate', text: 'First record', done: false, createdAt: 1 }
  const second: Todo = { id: 'legacy-duplicate', text: 'Second record', done: false, createdAt: 2 }
  const deleted = applyTodoChanges([first, second], [{ kind: 'delete', id: first.id, expected: first }])
  assert.deepEqual(deleted.conflicts, [first.id])
  assert.deepEqual(deleted.todos, [first, second])
  const edited = applyTodoChanges([first, second], [{ kind: 'patch', id: first.id, expected: { done: { exists: true, value: false } }, set: { done: true }, unset: [] }])
  assert.deepEqual(edited.conflicts, [first.id])
  assert.deepEqual(edited.todos, [first, second])
})

test('undo does not change an ambiguous duplicate ID', () => {
  const first: Todo = { id: 'legacy-duplicate', text: 'First record', done: false, createdAt: 1 }
  const second: Todo = { id: 'legacy-duplicate', text: 'Second record', done: false, createdAt: 2 }
  const patch = patchBetween(first, { ...first, done: true })!
  const changed = applyTodoChanges([first], [patch])
  const duplicateState = [{ ...first, done: true }, second]

  assert.throws(() => applyTodoUndo(duplicateState, changed.undo), /duplicated/)
  assert.deepEqual(duplicateState, [{ ...first, done: true }, second])
})

test('the shared write boundary preserves unchanged duplicate records and rejects any grouped edit', () => {
  const first: Todo = { id: 'legacy-duplicate', text: 'First record', done: false, createdAt: 1 }
  const second: Todo = { id: 'legacy-duplicate', text: 'Second record', done: false, createdAt: 2 }
  assertUniqueTodoWrites([first, second], [first, second])
  assert.throws(() => assertUniqueTodoWrites([first, second], [first]), /duplicated/)
  assert.throws(() => assertUniqueTodoWrites([first, second], [first, { ...second, done: true }]), /duplicated/)
})

test('editing a field rejects a concurrent change to that same field', () => {
  const before: Todo = { id: 'a', text: 'Old', done: false, createdAt: 1 }
  const current: Todo = { ...before, text: 'Changed elsewhere' }
  const after: Todo = { ...before, text: 'My edit' }
  const result = applyTodoChanges([current], [patch(before, after, current)])
  assert.deepEqual(result.conflicts, ['a'])
  assert.deepEqual(result.todos, [current])
  assert.deepEqual(result.undo.changes, [])
})

test('project and deadline changes compare their related stored fields', () => {
  const before: Todo = { id: 'a', text: 'Task', done: false, createdAt: 1, project: 'Old project', binding, due: '2026-11-20' }
  const projectEdit: Todo = { ...before, project: 'New project', binding: { ...binding, projectId: 'p2' } }
  const currentProject: Todo = { ...before, project: 'Renamed elsewhere' }
  const projectChange = patchBetween(currentProject, projectEdit, before)
  assert.ok(projectChange)
  const projectResult = applyTodoChanges([currentProject], [projectChange])
  assert.deepEqual(projectResult.conflicts, ['a'])
  assert.deepEqual(projectResult.todos, [currentProject])

  const { due: _due, ...withoutDue } = before
  const deadlineEdit: Todo = { ...withoutDue, deadlineAt: Date.parse('2026-11-20T15:00:00Z'), remindBeforeMinutes: 15 }
  const currentDeadline: Todo = { ...before, due: '2026-11-21' }
  const deadlineChange = patchBetween(currentDeadline, deadlineEdit, before)
  assert.ok(deadlineChange)
  const deadlineResult = applyTodoChanges([currentDeadline], [deadlineChange])
  assert.deepEqual(deadlineResult.conflicts, ['a'])
  assert.deepEqual(deadlineResult.todos, [currentDeadline])
})

test('an old reminder edit does not modify a rescheduled deadline', () => {
  const before: Todo = { id: 'a', text: 'Refund', done: false, createdAt: 1,
    deadlineAt: Date.parse('2026-11-20T15:30:00Z'), remindBeforeMinutes: 15 }
  const current: Todo = { ...before, deadlineAt: Date.parse('2026-11-20T16:00:00Z') }
  const edit: Todo = { ...before, remindBeforeMinutes: 30 }
  const result = applyTodoChanges([current], [patch(before, edit, current)])
  assert.deepEqual(result.todos, [current])
  assert.deepEqual(result.conflicts, ['a'])
})

test('undo checks the related deadline and project fields before reverting an edit', () => {
  const before: Todo = { id: 'a', text: 'Refund', done: false, createdAt: 1, binding, project: 'web',
    deadlineAt: Date.parse('2026-11-20T15:30:00Z'), remindBeforeMinutes: 15 }
  const edited: Todo = { ...before, remindBeforeMinutes: 30, project: 'New label' }
  const result = applyTodoChanges([before], [patch(before, edited)])
  for (const current of [
    { ...edited, deadlineAt: Date.parse('2026-11-21T15:30:00Z') },
    { ...edited, binding: { ...binding, workspaceId: 'another' } }
  ]) {
    assert.deepEqual(applyTodoUndo([current], result.undo), { todos: [current], restored: 0 })
  }
  const unrelated = { ...edited, text: 'Edited later' }
  assert.deepEqual(applyTodoUndo([unrelated], result.undo), { todos: [{ ...before, text: 'Edited later' }], restored: 1 })
})
