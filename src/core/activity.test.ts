import { assert, test } from 'orca/testing'
import { activitiesBetween, parseActivity } from './activity.ts'
import type { Todo } from './types.ts'

const todo: Todo = { id: 'task', text: 'Do work', done: false, createdAt: 1 }
let counter = 0
const id = () => `activity-${++counter}`

test('activity pairs repeated IDs by occurrence and retains every creation and deletion', () => {
  const first = { ...todo, text: 'First' }
  const second = { ...todo, text: 'Second', createdAt: 2, done: true }
  assert.deepEqual(activitiesBetween([first, second], structuredClone([first, second]), 'user', 100, id), [])
  assert.deepEqual(activitiesBetween([first, second], [first, { ...second, text: 'Edited second' }], 'user', 100, id)
    .map(event => [event.title, event.kind]), [['Edited second', 'updated']])
  assert.deepEqual(activitiesBetween([], [first, second], 'import', 100, id).map(event => [event.title, event.kind]),
    [['First', 'created'], ['Second', 'created']])
  assert.deepEqual(activitiesBetween([first, second], [], 'user', 100, id).map(event => [event.title, event.kind]),
    [['First', 'deleted'], ['Second', 'deleted']])
  assert.deepEqual(activitiesBetween([first, first], [first], 'user', 100, id).map(event => event.kind), ['deleted'])
  assert.deepEqual(activitiesBetween([first], [first, first], 'import', 100, id).map(event => event.kind), ['created'])
})

test('records observed changes with actor and target but never reconstructs unobserved old history', () => {
  const history = { ...todo, done: true, doneAt: 5, archivedAt: 6 }
  const imported = activitiesBetween([], [history], 'import', 100, id)
  assert.deepEqual(imported.map(event => [event.kind, event.actor, event.at]), [['created', 'import', 100]])
  const completed = activitiesBetween([todo], [{ ...todo, done: true, completedBy: 'manual' }], 'user', 101, id)
  assert.equal(completed[0].kind, 'completed')
  assert.equal(completed[0].detail, 'manual')
  const reopened = activitiesBetween([history], [todo], 'undo', 102, id)
  assert.deepEqual(reopened.map(event => event.kind), ['reopened', 'restored'])
  assert.ok(reopened.every(event => event.actor === 'undo'))
  assert.deepEqual(parseActivity([...imported, ...completed, ...reopened]), [...imported, ...completed, ...reopened])
})

test('duplicate observations do not add activity; Agent result and human decision stay separate', () => {
  const linked: Todo = { ...todo, agent: { terminalId: 'term_actual', title: 'Codex', sentAt: 3, state: 'working', startedAt: 4 } }
  const reviewed: Todo = { ...linked, agent: { ...linked.agent!, state: 'done', outcomeAt: 5, outcome: 'success', settled: true, review: { at: 5, status: 'pending' } } }
  const events = activitiesBetween([linked], [reviewed], 'agent', 100, id)
  assert.deepEqual(events.map(event => event.kind), ['agent_state', 'review_requested'])
  assert.ok(events.every(event => event.roundAt === 5 && event.agent?.terminalId === 'term_actual'))
  const nextRound = activitiesBetween([linked], [{ ...linked, agent: { ...linked.agent!, startedAt: 6 } }], 'agent', 101, id)
  assert.equal(nextRound[0].kind, 'agent_state')
  assert.equal(nextRound[0].roundAt, 6)
  assert.deepEqual(activitiesBetween([reviewed], [structuredClone(reviewed)], 'agent', 101, id), [])
  const accepted: Todo = { ...reviewed, done: true, completedBy: 'review', agent: { ...reviewed.agent!, review: { at: 5, status: 'accepted' } } }
  assert.deepEqual(activitiesBetween([reviewed], [accepted], 'user', 102, id).map(event => event.kind), ['completed', 'review_decided'])
  assert.throws(() => parseActivity([{ ...events[0], at: 'yesterday' }]), /Invalid activity/)
  assert.throws(() => parseActivity([events[0], events[0]]), /Invalid activity/)
})
