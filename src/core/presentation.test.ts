import { assert, test } from 'orca/testing'
import type { Todo } from './types.ts'
import { sortByPriority, statusBarOf, summaryOf, titleOf } from './task-presentation.ts'
import { dayOf, daysBetween, deadlineStatus, dueLabel } from './deadline.ts'

const task = (id: string, extra: Partial<Todo> = {}): Todo => ({ id, text: id, createdAt: 20, done: false, ...extra })

test('task ordering keeps equal timestamps stable and never mutates the ledger', () => {
  const tasks = [task('unflagged'), task('later', { priority: 'high', createdAt: 21 }), task('same-a', { priority: 'high' }),
    task('same-b', { priority: 'high' }), task('critical', { priority: 'urgent' }), task('explicit-none', { priority: 'none' }),
    task('minor', { priority: 'low' }), task('normal', { priority: 'medium' })]
  const order = tasks.map(row => row.id)
  assert.deepEqual(sortByPriority(tasks).map(row => row.id), ['critical', 'same-a', 'same-b', 'later', 'normal', 'minor', 'unflagged', 'explicit-none'])
  assert.deepEqual(tasks.map(row => row.id), order)
  assert.equal(sortByPriority(tasks)[0], tasks[4])
  assert.deepEqual(sortByPriority([]), [])
})

test('task ordering keeps the legacy stable order for non-finite creation times', () => {
  const tasks = [
    task('high-one', { priority: 'high', createdAt: 1 }),
    task('high-invalid', { priority: 'high', createdAt: Number.NaN }),
    task('urgent-invalid-a', { priority: 'urgent', createdAt: Number.NaN }),
    task('high-zero', { priority: 'high', createdAt: 0 }),
    task('urgent-invalid-b', { priority: 'urgent', createdAt: Number.NaN }),
    task('urgent-invalid-c', { priority: 'urgent', createdAt: Number.NaN })
  ]
  assert.deepEqual(sortByPriority(tasks).map(row => row.id), [
    'urgent-invalid-a', 'urgent-invalid-b', 'urgent-invalid-c', 'high-zero', 'high-one', 'high-invalid'
  ])
  assert.deepEqual(sortByPriority([
    task('positive-infinity', { priority: 'high', createdAt: Number.POSITIVE_INFINITY }),
    task('zero', { priority: 'high', createdAt: 0 })
  ]).map(row => row.id), ['zero', 'positive-infinity'])
  assert.deepEqual(sortByPriority([
    task('zero', { priority: 'high', createdAt: 0 }),
    task('negative-infinity', { priority: 'high', createdAt: Number.NEGATIVE_INFINITY })
  ]).map(row => row.id), ['negative-infinity', 'zero'])
  assert.deepEqual(sortByPriority([
    task('maximum', { priority: 'high', createdAt: Number.MAX_VALUE }),
    task('minimum', { priority: 'high', createdAt: -Number.MAX_VALUE })
  ]).map(row => row.id), ['minimum', 'maximum'])
})

test('title rendering preserves the first meaningful line and the existing 60-unit preview budget', () => {
  for (const [source, expected] of [
    ['', ''], ['\n \n### **Check** `build`\nignored', 'Check build'], ['  + [X] Check delivery', 'Check delivery'],
    ['12) __Check__ delivery\nnext', 'Check delivery'], ['1. [x] Ship', '[x] Ship'],
    ['> ~~Check~~ delivery', 'Check delivery'], ['>note', '>note'], ['```ts', 'ts'],
    ['a\rb', 'a\rb'], ['- [ ]', '[ ]'], ['1. [x]  Ship', '[x]  Ship'],
    ['>\tShip', 'Ship'], ['#\rShip', 'Ship'], ['-\u00a0[x]\u00a0Ship', 'Ship'],
    ['z'.repeat(60), 'z'.repeat(60)], ['z'.repeat(61), 'z'.repeat(57) + '...']
  ]) assert.equal(titleOf(task('preview', { text: source })), expected)
})

test('command digest bounds output and excludes completed and archived records before counting overflow', () => {
  const tasks = Array.from({ length: 11 }, (_, index) => task(`item-${index}`, { createdAt: index }))
  const hidden = [task('finished', { done: true, priority: 'urgent' }), task('retired', { archivedAt: 1, priority: 'urgent' })]
  assert.equal(summaryOf(hidden), 'No open to-dos.')
  assert.equal(summaryOf([task('project', { project: 'shipping', priority: 'low' })]), '- [Low] project (shipping)')
  assert.equal(summaryOf([task('ordinary'), task('urgent', { priority: 'high' })]), '- [High] urgent\n- ordinary')
  assert.equal(summaryOf([...tasks, ...hidden]), tasks.slice(0, 10).map(row => `- ${row.id}`).join('\n') + '\n...and 1 more')
  assert.equal(summaryOf(tasks.slice(0, 10)).split('\n').length, 10)
})

test('status overview counts active work, urgent tasks and the current review queue', () => {
  const ready = statusBarOf([task('done', { done: true }), task('archived', { archivedAt: 1 })])
  assert.deepEqual(ready, {
    visible: true, text: 'TaskHarbor · Ready', tone: 'neutral', tooltip: 'No open tasks · Open TaskHarbor'
  })

  const regular = statusBarOf([task('release'), task('finished', { done: true })])
  assert.deepEqual(regular, {
    visible: true, text: 'TaskHarbor · 1 open', tone: 'neutral', tooltip: 'Next: release · Open TaskHarbor'
  })

  const urgent = statusBarOf([task('normal'), task('critical', { priority: 'urgent' })])
  assert.equal(urgent.text, 'TaskHarbor · 2 open, 1 urgent')
  assert.equal(urgent.tone, 'danger')
  assert.equal(urgent.tooltip, 'Next: critical · Open TaskHarbor')

  const pending = task('review', { completionPolicy: 'review_required', agent: {
    terminalId: 'term_fixture', title: 'Agent', sentAt: 1, state: 'done', settled: true,
    startedAt: 2, outcomeAt: 3, review: { status: 'pending', at: 3 }
  } })
  assert.equal(statusBarOf([pending]).text, 'TaskHarbor · 1 open, 1 to review')
  assert.equal(statusBarOf([pending]).tone, 'warning')
  assert.equal(statusBarOf([{ ...pending, agent: { ...pending.agent!, review: { status: 'pending', at: 2 } } }]).text, 'TaskHarbor · 1 open')
})

test('calendar presentation treats UTC day distances and locale date formatting consistently across years', () => {
  assert.equal(dayOf(new Date(2028, 1, 28, 23, 59).getTime()), '2028-02-28')
  assert.equal(daysBetween('2028-03-11', '2028-03-13'), 2)
  assert.equal(daysBetween('2028-03-13', '2028-03-11'), -2)
  const today = '2028-02-28'
  for (const [due, state, english] of [
    ['2028-02-27', 'overdue', '1d overdue'], [today, 'today', 'Today'], ['2028-02-29', 'soon', 'Tomorrow'],
    ['2028-03-05', 'soon', 'Sun'], ['2028-03-06', 'soon', 'Mar 6'], ['2028-03-07', 'later', 'Mar 7'],
    ['2029-01-02', 'later', 'Jan 2, 2029']
  ]) {
    assert.equal(deadlineStatus(task('day', { due }), new Date(`${today}T12:00`).getTime()), state)
    assert.equal(dueLabel(due, today), english)
  }
  assert.equal(dueLabel('2028-02-27', today, 'zh-CN'), '逾期 1 天')
  assert.equal(dueLabel(today, today, 'zh-CN'), '今天')
  assert.equal(dueLabel('2028-02-29', today, 'zh-CN'), '明天')
  assert.equal(dueLabel('2028-03-05', today, 'zh-CN'), new Intl.DateTimeFormat('zh-CN', { weekday: 'short', timeZone: 'UTC' }).format(new Date('2028-03-05T00:00Z')))
  assert.equal(deadlineStatus(task('edge', { due: '9999-12-31' }), new Date('9999-12-29T12:00').getTime()), 'soon')
})
