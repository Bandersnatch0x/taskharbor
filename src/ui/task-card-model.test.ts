import { assert, test } from 'orca/testing'
import { initialState } from './state.ts'
import { isLong, taskCardModel } from './task-card-model.ts'
import type { Todo } from '../core/types.ts'

const base: Todo = { id: 'task-card', text: 'A task\n- [ ] one', done: false, createdAt: 1 }

test('task card model owns visibility, command and menu decisions', () => {
  const state = initialState()
  const model = taskCardModel(state, base)
  assert.equal(model.title, 'A task')
  assert.equal(model.archived, false)
  assert.equal(model.showDoneControl, true)
  assert.deepEqual(model.command, { kind: 'launch' })
  assert.deepEqual(model.menu, [])
  assert.ok(model.className.includes('row') && !model.className.includes('done'))
  assert.equal(isLong('x'.repeat(480)), false)
  assert.equal(isLong('x'.repeat(481)), true)
  assert.equal(isLong('line\n'.repeat(7)), false)
  assert.equal(isLong('line\n'.repeat(8)), true)

  const long = { ...base, text: 'x'.repeat(481) }
  assert.equal(taskCardModel(state, long).folded, true)
  state.expanded.push(long.id)
  assert.equal(taskCardModel(state, long).folded, false)

  const done = taskCardModel(state, { ...base, done: true })
  assert.equal(done.command, undefined)
  assert.equal(done.showDoneControl, true)
  assert.ok(done.className.includes('done'))
})

test('review required and archived tasks keep distinct card commands', () => {
  const state = initialState()
  const review = { ...base, completionPolicy: 'review_required' as const, agent: {
    terminalId: 'terminal', title: 'Agent', sentAt: 1, state: 'done' as const, started: true,
    startedAt: 2, outcomeAt: 3, settled: true, outcome: 'success' as const,
    review: { status: 'pending' as const, at: 3 },
  } }
  state.row = { kind: 'menu', id: review.id }
  const reviewModel = taskCardModel(state, review)
  assert.equal(reviewModel.command?.kind, 'review')
  assert.equal(reviewModel.showDoneControl, false)
  assert.ok(reviewModel.className.includes('needs-review'))
  assert.ok(reviewModel.menu.some(action => action.id === 'launch'))
  assert.ok(!reviewModel.menu.some(action => action.id === 'edit'))

  const archived = taskCardModel(state, { ...base, archivedAt: 4 })
  assert.equal(archived.command, undefined)
  assert.equal(archived.archived, true)
  assert.equal(archived.showDoneControl, false)
})

test('menu actions are derived only for the active task menu', () => {
  const state = initialState()
  state.row = { kind: 'menu', id: base.id }
  const model = taskCardModel(state, base)
  assert.deepEqual(model.menu.map(action => action.id), ['move-up', 'move-down', 'archive', 'delete'])
  assert.deepEqual(taskCardModel(state, { ...base, id: 'another-task' }).menu, [])
  assert.deepEqual(taskCardModel(state, { ...base, archivedAt: 4 }).menu.map(action => action.id), ['restore', 'delete'])
})

test('card facts separate status, text context and provenance without inventing an Agent result', () => {
  const state = initialState()
  const task: Todo = { ...base, text: 'Reconcile\n- [x] Received\n- [ ] Verified', tags: ['finance'], project: 'Text context', origin: 'agent',
    agent: { terminalId: 'observed', title: 'Bookkeeping', sentAt: 2, state: 'done' } }
  const details = taskCardModel(state, task).details
  assert.deepEqual(details.status?.checklist, { done: 1, total: 2 })
  assert.deepEqual(details.association, { project: 'Text context', tags: ['finance'] })
  assert.deepEqual(details.audit, { createdAt: 1, fromAgent: true })
  assert.equal(details.status?.agent?.state, undefined)
  assert.equal(details.status?.agent?.review, undefined)
  task.binding = { kind: 'project', hostId: 'local', projectId: 'p', projectName: 'Verified target' }
  assert.deepEqual(taskCardModel(state, task).details.association, { tags: ['finance'] })
})

test('task facts expose named status, association and audit groups only when present', () => {
  const state = initialState()
  const task: Todo = {
    ...base,
    text: 'Reconcile\n- [x] Received\n- [ ] Verified',
    priority: 'high',
    project: 'Text label',
    tags: ['finance'],
    origin: 'agent',
    agent: {
      terminalId: 'terminal', title: 'Bookkeeping', sentAt: 1, state: 'working', started: true,
      outcome: 'failure', outcomeAt: 5, review: { status: 'changes_requested', at: 5 },
    },
  }
  assert.deepEqual(taskCardModel(state, task).details, {
    status: {
      priority: 'high',
      checklist: { done: 1, total: 2 },
      agent: { title: 'Bookkeeping', state: 'working', outcome: 'failure', review: 'changes' },
    },
    association: { project: 'Text label', tags: ['finance'] },
    audit: { createdAt: 1, fromAgent: true },
  })

  task.binding = { kind: 'project', hostId: 'local', projectId: 'p', projectName: 'Bound target' }
  assert.deepEqual(taskCardModel(state, task).details.association, { tags: ['finance'] })

  const empty = taskCardModel(state, { ...base, text: 'No metadata' }).details
  assert.equal(empty.status, undefined)
  assert.equal(empty.association, undefined)
  assert.deepEqual(empty.audit, { createdAt: base.createdAt, fromAgent: false })
})
