import { assert, test } from 'orca/testing'
import type { Todo } from '../core/types.ts'
import { applyTodoChanges } from '../core/todo-changes.ts'
import { EMPTY_FORM, formOf } from './state.ts'
import { isTaskFormScope, prepareTaskFormChange } from './task-form-change.ts'

const validForm = { ...EMPTY_FORM, text: 'Deliver\nCheck the release' }
const make = (id = 'new-task', now = 20, list = 'release') => ({ id, now, list })

test('invalid task forms do not request an ID or produce a change', () => {
  let requested = false
  const create = () => { requested = true; return make() }
  assert.equal(isTaskFormScope('add'), true)
  assert.equal(isTaskFormScope('edit'), true)
  assert.equal(isTaskFormScope('unknown'), false)
  for (const form of [undefined, { ...validForm, text: '  \nDetails' }, { ...validForm, deadline: { kind: 'day' as const, day: 'invalid' } }]) {
    assert.deepEqual(prepareTaskFormChange('add', form, [], undefined, create), { kind: 'invalid' })
  }
  assert.equal(requested, false)
})

test('adding creates one change only after validation and captures list and time', () => {
  let requests = 0
  const result = prepareTaskFormChange('add', validForm, [], undefined, () => { requests++; return make() })
  assert.equal(requests, 1)
  assert.deepEqual(result, { kind: 'change', change: { kind: 'create', todo: {
    id: 'new-task', text: 'Deliver\nCheck the release', createdAt: 20, done: false,
    completionPolicy: 'manual', list: 'release'
  } } })
})

test('edit builds a conditional patch from the captured form baseline', () => {
  const before: Todo = { id: 'task', text: 'Old title', createdAt: 1, done: false }
  const current: Todo = { ...before, text: 'Remote title', priority: 'high' }
  const result = prepareTaskFormChange('edit', { ...EMPTY_FORM, id: before.id, text: 'My title' }, [current], { id: before.id, before }, make)
  assert.deepEqual(result, { kind: 'change', change: {
    kind: 'patch', id: 'task', expected: { text: { exists: true, value: 'Old title' } },
    set: { text: 'My title' }, unset: []
  } })
})

test('stale edits preserve the draft, while an unchanged edit produces no write', () => {
  const before: Todo = { id: 'task', text: 'Same title', createdAt: 1, done: false }
  const editing = { id: before.id, before }
  assert.deepEqual(prepareTaskFormChange('edit', { ...EMPTY_FORM, id: 'different-task', text: 'New title' }, [before], editing, make), { kind: 'stale' })
  assert.deepEqual(prepareTaskFormChange('edit', { ...EMPTY_FORM, id: before.id, text: 'New title' }, [], editing, make), { kind: 'stale' })
  assert.deepEqual(prepareTaskFormChange('edit', { ...EMPTY_FORM, id: before.id, text: before.text }, [before], editing, make), { kind: 'unchanged' })
})

test('create preserves explicit fields, omits the default list and never mutates the draft', () => {
  const binding = { kind: 'workspace', hostId: 'ssh:build', projectId: 'p1', projectName: 'Web', workspaceId: 'w1', workspaceName: 'Fix' } as const
  const form = { ...validForm, binding, acceptance: '  Tests pass  ', completionPolicy: 'review_required' as const }
  const snapshot = structuredClone(form)
  const result = prepareTaskFormChange('add', form, [], undefined, () => make('created', 31, 'default'))
  assert.deepEqual(result, { kind: 'change', change: { kind: 'create', todo: {
    id: 'created', text: form.text, acceptance: 'Tests pass', binding,
    createdAt: 31, done: false, completionPolicy: 'review_required'
  } } })
  assert.deepEqual(form, snapshot)
})

test('editing clears form optionals without resetting record identity, history or concurrent execution fields', () => {
  const binding = { kind: 'workspace', hostId: 'local', projectId: 'p1', projectName: 'Web', workspaceId: 'w1', workspaceName: 'Fix' } as const
  const agent = { terminalId: 'old-run', title: 'Existing run', sentAt: 12 }
  const before: Todo = { id: 'edit', text: 'Before', done: true, createdAt: 10, doneAt: 20, archivedAt: 21, list: 'notes',
    acceptance: 'Old criteria', project: 'Web', binding, priority: 'urgent', tags: ['Old'], deadlineAt: 100, remindBeforeMinutes: 15,
    agent, completionPolicy: 'review_required' }
  const current = { ...before, agent: { ...agent, title: 'Updated run' } }
  const form = { ...EMPTY_FORM, id: before.id, text: '  After  ', completionPolicy: before.completionPolicy }
  const snapshot = structuredClone({ before, current, form })
  const result = prepareTaskFormChange('edit', form, [current], { id: before.id, before }, () => { throw new Error('Edit must not request an ID') })
  assert.equal(result.kind, 'change')
  if (result.kind !== 'change') throw new Error('Expected a conditional edit')
  const saved = applyTodoChanges([current], [result.change])
  assert.deepEqual(saved.conflicts, [])
  assert.deepEqual(saved.todos, [{ id: 'edit', text: 'After', done: true, createdAt: 10, doneAt: 20, archivedAt: 21, list: 'notes',
    agent: current.agent, completionPolicy: 'review_required' }])
  assert.deepEqual({ before, current, form }, snapshot)
  const conflicted = { ...current, text: 'Another edit' }
  const refused = applyTodoChanges([conflicted], [result.change])
  assert.deepEqual(refused.conflicts, ['edit'])
  assert.deepEqual(refused.todos, [conflicted])
})

test('editing preserves legacy policy absence and supports every explicit policy transition', () => {
  for (const previous of [undefined, 'manual', 'review_required'] as const) {
    const before: Todo = { id: 'policy', text: 'Task', done: false, createdAt: 1 }
    if (previous !== undefined) before.completionPolicy = previous
    for (const completionPolicy of [undefined, 'manual', 'review_required'] as const) {
      const form = { ...formOf(before), text: 'Edited', completionPolicy }
      const result = prepareTaskFormChange('edit', form, [before], { id: before.id, before }, make)
      if (result.kind !== 'change') throw new Error('Expected a conditional edit')
      const saved = applyTodoChanges([before], [result.change])
      assert.deepEqual(saved.conflicts, [])
      assert.equal(saved.todos[0].completionPolicy, completionPolicy)
      assert.equal(Object.hasOwn(saved.todos[0], 'completionPolicy'), completionPolicy !== undefined)
    }
  }
})
