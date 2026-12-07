import { parseActivity, type Activity } from './activity.ts'
import { matchesScope } from './binding.ts'
import { addDays, deadlineStatus, validDay, validInstant } from './deadline.ts'
import { translator, type Language } from './i18n.ts'
import { listOf } from './todos.ts'
import { titleOf } from './task-presentation.ts'
import type { Todo } from './types.ts'

export type ReviewMode = 'day' | 'week'
export interface ReviewQuery { from: number; to: number }
export interface ReviewPeriod extends ReviewQuery { mode: ReviewMode; start: string; end: string }
export interface ReviewSnapshot extends ReviewQuery { at: number; activity: Activity[]; todos: Todo[] }
export const REVIEW_METRICS = ['all', 'created', 'completed', 'review', 'agent'] as const
export type ReviewMetric = (typeof REVIEW_METRICS)[number]
export const REVIEW_LABELS: Record<ReviewMetric | 'overdue', string> = { all: 'Recorded events', created: 'Created tasks', completed: 'Completion events', review: 'Human reviews', agent: 'Agent activity', overdue: 'Overdue now' }
export const HISTORY_NOTICE = 'History may be incomplete. Only retained events are included; earlier unrecorded work is not reconstructed.'
export interface ReviewSelection { list: { id: string; title: string }; scope: { id: string; label: string } }
export interface ReviewReport extends ReviewSelection {
  format: 'taskharbor-review'
  version: 1
  period: ReviewPeriod
  timezone: string
  generatedAt: number
  historyComplete: false
  metrics: Record<ReviewMetric, { events: number; tasks: number }>
  activity: Activity[]
  overdue: Todo[]
}

export function reviewPeriod(day: string, mode: ReviewMode): ReviewPeriod {
  if (!validDay(day) || (mode !== 'day' && mode !== 'week')) throw new Error('Invalid review period.')
  const weekday = (new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7
  const start = mode === 'week' ? addDays(day, -weekday) : day
  const end = addDays(start, mode === 'week' ? 7 : 1)
  const from = new Date(`${start}T00:00:00`).getTime()
  const to = new Date(`${end}T00:00:00`).getTime()
  if (!validDay(start) || !validDay(end) || !validInstant(from) || !validInstant(to) || from >= to) throw new Error('Invalid review period.')
  return { mode, start, end, from, to }
}

export function reviewSnapshot(query: ReviewQuery, todos: readonly Todo[], history: readonly Activity[], at: number): ReviewSnapshot {
  if (!query || typeof query !== 'object' || Object.keys(query).some(key => !['from', 'to'].includes(key)) || !validInstant(query.from) || !validInstant(query.to) || query.from >= query.to) throw new Error('Invalid review query.')
  const activity = parseActivity(history).filter(event => event.at >= query.from && event.at < query.to).sort((left, right) => right.at - left.at || left.id.localeCompare(right.id))
  return { from: query.from, to: query.to, at, activity, todos: [...todos] }
}

export function reviewEvents(activity: readonly Activity[], metric: ReviewMetric): Activity[] {
  return activity.filter(event => metric === 'all' || (metric === 'review' ? event.kind === 'review_decided'
    : metric === 'agent' ? event.actor === 'agent' || ['agent_linked', 'agent_unlinked', 'agent_state', 'review_requested', 'launch_recorded'].includes(event.kind)
      : event.kind === metric))
}

export function buildReview(snapshot: ReviewSnapshot, period: ReviewPeriod, selection: ReviewSelection, timezone: string): ReviewReport {
  if (snapshot.from !== period.from || snapshot.to !== period.to) throw new Error('Review snapshot does not match the selected period.')
  const activity = snapshot.activity.filter(event => event.list === selection.list.id && matchesScope(event, selection.scope.id))
  const metrics = Object.fromEntries(REVIEW_METRICS.map(metric => {
    const events = reviewEvents(activity, metric)
    return [metric, { events: events.length, tasks: new Set(events.map(event => event.todoId)).size }]
  })) as ReviewReport['metrics']
  const overdue = snapshot.todos.filter(todo => listOf(todo) === selection.list.id && matchesScope(todo, selection.scope.id) && !todo.done && todo.archivedAt === undefined && deadlineStatus(todo, snapshot.at) === 'overdue')
  return { format: 'taskharbor-review', version: 1, period, timezone, generatedAt: snapshot.at, historyComplete: false, ...selection, metrics, activity, overdue }
}

function markdownText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replace(/[\\`*_[\]{}()|#!]/g, '\\$&').replace(/[\r\n]+/g, ' ')
}

export function reviewMarkdown(report: ReviewReport, language: Language): string {
  const translate = translator(language)
  const lines = [`# TaskHarbor · ${translate(report.period.mode === 'week' ? 'Weekly review' : 'Daily review')}`, '',
    `${translate('Period')}: [${report.period.start}, ${report.period.end}) · ${report.timezone}`,
    `${translate('List')}: ${markdownText(report.list.title)} (${markdownText(report.list.id)})`, `${translate('Scope')}: ${markdownText(report.scope.label)} (${markdownText(report.scope.id)})`,
    `${translate('Snapshot at')}: ${new Date(report.generatedAt).toISOString()}`, '', translate(HISTORY_NOTICE), '',
    ...REVIEW_METRICS.map(metric => `- ${translate(REVIEW_LABELS[metric])}: ${report.metrics[metric].events} ${translate('events')} · ${report.metrics[metric].tasks} ${translate('distinct tasks')}`),
    `- ${translate('Overdue now')}: ${report.overdue.length} (${translate('Current snapshot, not historical overdue')})`, '',
    `## ${translate('Event sources')}`, '', `| ${translate('Time')} (UTC) | ${translate('Event')} | ${translate('Task')} | ${translate('Actor')} | ${translate('Target')} | ${translate('Details')} | ID |`, '| --- | --- | --- | --- | --- | --- | --- |']
  for (const event of report.activity) {
    const target = event.binding ? JSON.stringify(event.binding) : ''
    const detail = [event.detail, event.agent ? JSON.stringify(event.agent) : '', event.roundAt === undefined ? '' : new Date(event.roundAt).toISOString()].filter(Boolean).join(' · ')
    lines.push(`| ${new Date(event.at).toISOString()} | ${translate(event.kind.replaceAll('_', ' '))} | ${markdownText(event.title)} (${markdownText(event.todoId)}) | ${translate(event.actor)} | ${markdownText(target)} | ${markdownText(detail)} | ${markdownText(event.id)} |`)
  }
  lines.push('', `## ${translate('Overdue now')}`, '', translate('Current snapshot, not historical overdue'), '')
  for (const todo of report.overdue) lines.push(`- ${markdownText(titleOf(todo))} (${markdownText(todo.id)}) · ${todo.deadlineAt === undefined ? todo.due : new Date(todo.deadlineAt).toISOString()}`)
  return lines.join('\n') + '\n'
}
