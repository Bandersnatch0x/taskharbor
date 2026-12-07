import { assert, test } from 'orca/testing'
import { parseTodos } from './todo-decoder.ts'
import { statusBarOf } from './task-presentation.ts'
import { addDays, type DeadlineDraft } from './deadline.ts'
import { exportJson, importFile } from './transfer.ts'
import type { Todo } from './types.ts'
import { applyTodoChanges } from './todo-changes.ts'
import { formOf, initialState, parseDraft, type TaskForm } from '../ui/state.ts'
import { prepareTaskFormChange } from '../ui/task-form-change.ts'
import { countsOf, visibleTodos } from '../ui/task-query.ts'

const date = '2026-03-04'
const at = new Date(`${date}T15:30`).getTime()
const base = { id: 'timed', text: '核对退款', done: false, createdAt: 1 }
const timed = { ...base, deadlineAt: at }
const day = { ...base, id: 'day', due: date }

function saveEdit(todo: Todo, form: TaskForm): Todo[] {
  const plan = prepareTaskFormChange('edit', form, [todo], { id: todo.id, before: todo }, () => { throw new Error('Edit must not create') })
  if (plan.kind !== 'change') throw new Error(`Expected a deadline change, got ${plan.kind}`)
  const result = applyTodoChanges([todo], [plan.change])
  assert.deepEqual(result.conflicts, [])
  return result.todos
}

test('calendar arithmetic crosses month and year boundaries without changing its day format', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
})

test('精确期限经过存储和备份仍是同一时刻，坏扩展不丢正文或旧日期', () => {
  assert.deepEqual(parseTodos([timed, day, { ...timed, due: date }]), [timed, day, timed])
  const backup = exportJson([timed, day], [], 1)
  assert.deepEqual(importFile(backup, [], [], 'default', () => 'unused', 1, date).todos, [timed, day])
  for (const invalid of [null, '2026-03-04T15:30', NaN, Infinity, 9e15]) {
    assert.deepEqual(parseTodos([{ ...day, deadlineAt: invalid }, { ...base, deadlineAt: invalid }]), [day, base])
  }
})

test('提前提醒经草稿、编辑和 JSON 备份往返；坏设置不打开闹钟', () => {
  const alarm = { ...timed, remindBeforeMinutes: 15, completionPolicy: 'manual' as const }
  const added = prepareTaskFormChange('add', parseDraft({ text: base.text, deadline: { kind: 'instant', at }, remindBeforeMinutes: 15 }), [], undefined, () => ({ id: base.id, now: 1, list: 'default' }))
  assert.deepEqual(added, { kind: 'change', change: { kind: 'create', todo: alarm } })
  assert.deepEqual(importFile(exportJson([alarm], [], 1), [], [], 'default', () => 'unused', 1, date).todos, [alarm])
  const edit = formOf(alarm)
  assert.deepEqual(saveEdit(alarm, { ...edit, text: '改正文' }), [{ ...alarm, text: '改正文' }])
  assert.equal(saveEdit(alarm, { ...edit, deadline: { kind: 'none' } })[0].remindBeforeMinutes, undefined)
  assert.equal(saveEdit(alarm, { ...edit, remindBeforeMinutes: undefined })[0].remindBeforeMinutes, undefined)
  for (const bad of [-15, 0.5, null, '15', 100000000000]) assert.deepEqual(parseTodos([{ ...timed, remindBeforeMinutes: bad }]), [timed])
  assert.deepEqual(parseTodos([{ ...day, remindBeforeMinutes: 0 }]), [day])
})

test('到点转逾期，纯日期在当地次日零点才转，筛选、状态栏和汇总采用同一时钟', () => {
  const state = { ...initialState(), todos: [day, timed, { ...base, id: 'free' }] }
  const shown = (due: typeof state.prefs.due, now: number) => visibleTodos({ ...state, prefs: { ...state.prefs, due, sort: 'due' } }, now).map(t => t.id)
  assert.deepEqual(shown('today', at - 60_000), ['timed', 'day'])
  assert.deepEqual(shown('overdue', at - 60_000), [])
  assert.deepEqual(shown('today', at), ['day'])
  assert.deepEqual(shown('overdue', at), ['timed'])
  assert.deepEqual(shown('none', at), ['free'])
  assert.equal(countsOf(state.todos, at).overdue, 1)
  assert.equal(statusBarOf(state.todos, at).text, 'TaskHarbor · 3 open, 1 overdue')
  assert.deepEqual(shown('overdue', new Date('2026-03-05T00:00').getTime()), ['timed', 'day'])
})

test('截止前提示只在有效的正提前量窗口内计数，完成、归档、删除和改期立即取消', () => {
  const alarm = { ...timed, remindBeforeMinutes: 15 }
  const start = at - 15 * 60_000
  const bar = (todos: typeof alarm[], now = start) => statusBarOf(todos, now)
  assert.equal(bar([alarm], start - 1).text, 'TaskHarbor · 1 open')
  assert.equal(bar([alarm]).text, 'TaskHarbor · 1 open, 1 due soon')
  assert.equal(bar([alarm], at - 1).tone, 'warning')
  assert.equal(bar([alarm], at).text, 'TaskHarbor · 1 open, 1 overdue')
  for (const row of [timed, day, { ...alarm, remindBeforeMinutes: 0 }, { ...alarm, deadlineAt: at + 60 * 60_000 }]) {
    assert.equal(statusBarOf([row], start).text, 'TaskHarbor · 1 open')
  }
  for (const minutes of [-1, 0.5, 2, '15', null]) {
    assert.equal(statusBarOf(parseTodos([{ ...alarm, remindBeforeMinutes: minutes }]), start).text, 'TaskHarbor · 1 open')
  }
  for (const rows of [[], [{ ...alarm, done: true }], [{ ...alarm, archivedAt: start }]]) {
    assert.equal(bar(rows).text, 'TaskHarbor · Ready')
  }
  const mixed = bar([alarm, { ...alarm, id: 'overdue', deadlineAt: start }])
  assert.equal(mixed.text, 'TaskHarbor · 2 open, 1 overdue, 1 due soon')
  assert.equal(mixed.tone, 'danger')
})

test('精确草稿可保存，改正文保留原时刻，显式切换日期或无期限时清除旧时刻', () => {
  const draft = parseDraft({ text: '核对退款', deadline: { kind: 'instant', at } })
  const plan = prepareTaskFormChange('add', draft, [], undefined, () => ({ id: 'timed', now: 1, list: 'default' }))
  if (plan.kind !== 'change' || plan.change.kind !== 'create') throw new Error('Expected a scheduled create')
  const created = plan.change.todo
  const manual = { ...base, completionPolicy: 'manual' }
  const exact = { ...manual, deadlineAt: at }
  assert.deepEqual(created, exact)
  const form = formOf(created)
  assert.deepEqual(saveEdit(created, { ...form, text: '新正文' }), [{ ...exact, text: '新正文' }])
  const change = (deadline: DeadlineDraft) => saveEdit(created, { ...form, deadline })
  assert.deepEqual(change({ kind: 'day', day: date }), [{ ...manual, due: date }])
  assert.deepEqual(change({ kind: 'none' }), [manual])
  for (const deadline of [{ kind: 'time', local: '' }, { kind: 'day', day: '2026-02-30' }] as const) {
    assert.deepEqual(prepareTaskFormChange('edit', { ...form, deadline }, [created], { id: created.id, before: created }, () => { throw new Error('Invalid form must not create') }), { kind: 'invalid' })
  }
})
