import { deadlineStatus, isDueSoon } from './deadline.ts'
import { pendingReview, PRIORITY_LABELS, priorityOf } from './todos.ts'
import { textTitle } from './task-text.ts'
import { PRIORITIES, type Todo } from './types.ts'

/** Stable display ordering: priority first, then creation time, then source position. */
export function sortByPriority(todos: readonly Todo[]): Todo[] {
  return todos
    .map((task, index) => ({ task, index }))
    .sort((left, right) => {
      const priority = PRIORITIES.indexOf(priorityOf(left.task)) - PRIORITIES.indexOf(priorityOf(right.task))
      if (priority) return priority
      const createdAt = left.task.createdAt - right.task.createdAt
      return Number.isNaN(createdAt) ? 0 : createdAt || left.index - right.index
    })
    .map(({ task }) => task)
}

export function titleOf(todo: Todo): string {
  return textTitle(todo.text)
}

export interface StatusBarState {
  visible: boolean
  text: string
  tone: 'neutral' | 'warning' | 'danger'
  tooltip: string
}

export interface TaskCounts {
  open: number
  done: number
  urgent: number
  overdue: number
  dueSoon: number
  archived: number
  review: number
}

export function taskCounts(todos: readonly Todo[], now?: number): TaskCounts {
  const counts: TaskCounts = { open: 0, done: 0, urgent: 0, overdue: 0, dueSoon: 0, archived: 0, review: 0 }
  for (const task of todos) {
    if (task.archivedAt !== undefined) {
      counts.archived++
      continue
    }
    if (task.done) {
      counts.done++
      continue
    }
    counts.open++
    if (priorityOf(task) === 'urgent') counts.urgent++
    if (pendingReview(task)) counts.review++
    if (now === undefined) continue
    if (deadlineStatus(task, now) === 'overdue') counts.overdue++
    if (isDueSoon(task, now)) counts.dueSoon++
  }
  return counts
}

export function statusBarOf(todos: readonly Todo[], now?: number): StatusBarState {
  const { open, urgent, overdue, dueSoon, review } = taskCounts(todos, now)
  if (!open) {
    return { visible: true, text: 'TaskHarbor · Ready', tone: 'neutral', tooltip: 'No open tasks · Open TaskHarbor' }
  }
  const parts = [`TaskHarbor · ${open} open`]
  for (const [count, label] of [[review, 'to review'], [urgent, 'urgent'], [overdue, 'overdue'], [dueSoon, 'due soon']] as const) {
    if (count) parts.push(`${count} ${label}`)
  }
  const next = sortByPriority(todos.filter(task => !task.done && task.archivedAt === undefined))[0]
  return {
    visible: true,
    text: parts.join(', '),
    tone: urgent > 0 || overdue > 0 ? 'danger' : dueSoon > 0 || review > 0 ? 'warning' : 'neutral',
    tooltip: `Next: ${titleOf(next)} · Open TaskHarbor`
  }
}

export function summaryOf(todos: readonly Todo[]): string {
  const buckets: Todo[][] = PRIORITIES.map(() => [])
  let total = 0
  for (const task of todos) {
    if (task.done || task.archivedAt !== undefined) continue
    total++
    buckets[PRIORITIES.indexOf(priorityOf(task))].push(task)
  }
  if (!total) return 'No open to-dos.'
  const lines: string[] = []
  for (let rank = 0; rank < buckets.length && lines.length < 10; rank++) {
    const label = PRIORITIES[rank] === 'none' ? '' : '[' + PRIORITY_LABELS[PRIORITIES[rank]] + '] '
    buckets[rank].sort((a, b) => {
      const age = a.createdAt - b.createdAt
      return Number.isNaN(age) ? 0 : age
    })
    for (const task of buckets[rank]) {
      if (lines.length === 10) break
      lines.push('- ' + label + titleOf(task) + (task.project ? ' (' + task.project + ')' : ''))
    }
  }
  if (total > lines.length) lines.push('...and ' + (total - lines.length) + ' more')
  return lines.join('\n')
}
