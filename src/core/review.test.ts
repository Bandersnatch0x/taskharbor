import { assert, test } from 'orca/testing'
import { reviewPeriod, reviewSnapshot, buildReview, reviewMarkdown } from './review.ts'
import type { Activity } from './activity.ts'
import type { Todo } from './types.ts'

const binding = { kind: 'workspace' as const, hostId: 'local', projectId: 'p', projectName: 'Web', workspaceId: 'w', workspaceName: 'Fix' }
const period = reviewPeriod('2026-01-01', 'week')
const event = (id: string, kind: Activity['kind'], changes: Partial<Activity> = {}): Activity => ({ id, todoId: 'task', kind, at: period.from + 100, actor: 'user', title: 'Old <task> | title', list: 'default', binding, ...changes })
const selection = { list: { id: 'default', title: 'Inbox' }, scope: { id: '["local","p","w"]', label: 'Web / Fix' } }

test('review periods use local half-open days and Monday weeks across years', () => {
  assert.equal(period.start, '2025-12-29')
  assert.equal(period.end, '2026-01-05')
  assert.equal(period.from, new Date('2025-12-29T00:00:00').getTime())
  assert.equal(period.to, new Date('2026-01-05T00:00:00').getTime())
  const day = reviewPeriod('2026-03-08', 'day')
  assert.equal(day.to, new Date('2026-03-09T00:00:00').getTime())
  assert.throws(() => reviewPeriod('2026-02-30', 'day'), /Invalid/)
})

test('report snapshot includes the whole interval and rejects invalid boundaries and duplicate source IDs', () => {
  const history = Array.from({ length: 130 }, (_, index) => event(`event-${index}`, 'created'))
  history.push(event('before', 'created', { at: period.from - 1 }), event('after', 'created', { at: period.to }))
  const result = reviewSnapshot({ from: period.from, to: period.to }, [], history, period.to + 1)
  assert.equal(result.activity.length, 130)
  assert.throws(() => reviewSnapshot({ from: period.to, to: period.from }, [], [], period.to), /Invalid/)
  assert.throws(() => reviewSnapshot({ from: NaN, to: period.to }, [], [], period.to), /Invalid/)
  assert.throws(() => reviewSnapshot({ from: period.from, to: period.to }, [], [history[0], history[0]], period.to), /Invalid activity/)
})

test('reports count completion events separately from tasks and filter historical identities without inventing history', () => {
  const history = [event('create', 'created'), event('complete-1', 'completed'), event('reopen', 'reopened'), event('complete-2', 'completed'),
    event('accept', 'review_decided', { detail: 'accepted' }), event('agent', 'agent_state', { actor: 'agent', detail: 'done · success' }),
    event('remote', 'completed', { binding: { ...binding, hostId: 'ssh:build' } }), event('list', 'completed', { list: 'other' })]
  const todos: Todo[] = [{ id: 'late', text: 'Current overdue', done: false, createdAt: period.from, due: '2026-01-05', binding },
    { id: 'historic', text: 'Done without events', done: true, createdAt: 1, doneAt: period.from + 1, binding }]
  const snapshot = reviewSnapshot({ from: period.from, to: period.to }, todos, history, new Date('2026-01-10T12:00:00').getTime())
  const before = structuredClone(snapshot)
  const report = buildReview(snapshot, period, selection, 'fixture/timezone')
  assert.equal(report.metrics.completed.events, 2)
  assert.equal(report.metrics.completed.tasks, 1)
  assert.equal(report.metrics.review.events, 1)
  assert.equal(report.metrics.agent.events, 1)
  assert.deepEqual(report.overdue.map(todo => todo.id), ['late'])
  assert.equal(report.activity.length, 6)
  assert.equal(report.historyComplete, false)
  assert.deepEqual(snapshot, before)
  const text = reviewMarkdown(report, 'zh-CN')
  assert.match(text, /2025-12-29/)
  assert.match(text, /fixture\/timezone/)
  assert.match(text, /complete-2/)
  assert.ok(!text.includes('<task>'))
  assert.match(text, /历史可能不完整/)
})
