import { parseBinding, validId, type Binding } from './binding.ts'
import { validInstant } from './deadline.ts'
import { agentLinkRef, sameAgentLink, validAgentLinkRef, type AgentLinkRef } from './todo-decoder.ts'
import { listOf } from './todos.ts'
import { titleOf } from './task-presentation.ts'
import { equal } from './todo-changes.ts'
import type { Todo } from './types.ts'

export const ACTIVITY_KEY = 'activity'
export const ACTIVITY_KINDS = ['created', 'deleted', 'updated', 'completed', 'reopened', 'archived', 'restored', 'moved', 'binding_changed', 'target_removed', 'target_kept', 'agent_linked', 'agent_unlinked', 'agent_state', 'review_requested', 'review_decided', 'launch_recorded'] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]
export type ActivityActor = 'user' | 'agent' | 'system' | 'import' | 'undo'
export interface ActivityQuery { todoId?: string; from?: number; to?: number; before?: string; limit?: number }
export interface ActivityPage { items: Activity[]; next?: string }
export interface Activity {
  id: string
  todoId: string
  at: number
  kind: ActivityKind
  actor: ActivityActor
  title: string
  list: string
  binding?: Binding
  detail?: string
  agent?: AgentLinkRef
  roundAt?: number
}

export function activityPage(history: readonly Activity[], query: ActivityQuery): ActivityPage {
  const limit = query?.limit ?? 50
  if (!query || typeof query !== 'object' || Array.isArray(query) || Object.keys(query).some(key => !['todoId', 'from', 'to', 'before', 'limit'].includes(key)) ||
    (query.todoId !== undefined && !validId(query.todoId)) || (query.from !== undefined && !validInstant(query.from)) ||
    (query.to !== undefined && !validInstant(query.to)) || (query.from !== undefined && query.to !== undefined && query.from > query.to) ||
    (query.before !== undefined && !validId(query.before)) || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('Invalid activity query.')
  const ordered = [...history].sort((left, right) => left.at - right.at)
  const end = query.before === undefined ? ordered.length : ordered.findIndex(event => event.id === query.before)
  if (end < 0) throw new Error('The activity cursor is no longer available.')
  const matches = ordered.slice(0, end).reverse().filter(event => (query.todoId === undefined || event.todoId === query.todoId) && (query.from === undefined || event.at >= query.from) && (query.to === undefined || event.at < query.to))
  const items = matches.slice(0, limit)
  return { items, ...(matches.length > items.length ? { next: items.at(-1)!.id } : {}) }
}

export function parseActivity(value: unknown): Activity[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) throw new Error('Invalid activity history.')
  const ids = new Set<string>()
  return value.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Invalid activity record.')
    const raw = item as Record<string, unknown>
    const binding = raw.binding === undefined ? undefined : parseBinding(raw.binding)
    if (!validId(raw.id) || ids.has(raw.id) || !validId(raw.todoId) || !validInstant(raw.at) || !(ACTIVITY_KINDS as readonly unknown[]).includes(raw.kind) ||
      !['user', 'agent', 'system', 'import', 'undo'].includes(raw.actor as string) || typeof raw.title !== 'string' || !validId(raw.list) ||
      (raw.binding !== undefined && (!binding || !equal(binding, raw.binding))) || (raw.detail !== undefined && typeof raw.detail !== 'string') ||
      (raw.agent !== undefined && !validAgentLinkRef(raw.agent)) || (raw.roundAt !== undefined && !validInstant(raw.roundAt))) throw new Error('Invalid activity record.')
    ids.add(raw.id)
    return { id: raw.id, todoId: raw.todoId, at: raw.at, kind: raw.kind as ActivityKind, actor: raw.actor as ActivityActor, title: raw.title, list: raw.list,
      ...(binding ? { binding } : {}), ...(raw.detail !== undefined ? { detail: raw.detail as string } : {}),
      ...(raw.agent ? { agent: raw.agent as AgentLinkRef } : {}), ...(raw.roundAt !== undefined ? { roundAt: raw.roundAt as number } : {}) }
  })
}

export function activitiesBetween(before: readonly Todo[], after: readonly Todo[], actor: ActivityActor, at: number, newId: () => string): Activity[] {
  // Legacy IDs can repeat; pair each occurrence in order without collapsing records.
  const previous = new Map<string, Todo[]>()
  for (const todo of before) {
    const records = previous.get(todo.id)
    if (records) records.push(todo)
    else previous.set(todo.id, [todo])
  }
  const remaining = new Map<string, number>()
  for (const todo of after) remaining.set(todo.id, (remaining.get(todo.id) ?? 0) + 1)
  const events: Activity[] = []
  const add = (todo: Todo, kind: ActivityKind, detail?: string) => {
    const binding = todo.binding ?? todo.removedTarget?.binding
    events.push({ id: newId(), todoId: todo.id, at, actor, kind, title: titleOf(todo), list: listOf(todo),
      ...(binding ? { binding } : {}), ...(detail === undefined ? {} : { detail }), ...(todo.agent ? { agent: agentLinkRef(todo.agent) } : {}),
      ...(todo.agent?.outcomeAt === undefined && todo.agent?.startedAt === undefined ? {} : { roundAt: todo.agent.outcomeAt ?? todo.agent.startedAt }) })
  }
  for (const todo of before) {
    const count = remaining.get(todo.id) ?? 0
    if (count) remaining.set(todo.id, count - 1)
    else add(todo, 'deleted')
  }
  for (const todo of after) {
    const old = previous.get(todo.id)?.shift()
    if (!old) { add(todo, 'created'); continue }
    if (equal(old, todo)) continue
    const count = events.length
    if (old.done !== todo.done) add(todo, todo.done ? 'completed' : 'reopened', todo.done ? todo.completedBy : undefined)
    if (old.archivedAt !== todo.archivedAt) add(todo, todo.archivedAt === undefined ? 'restored' : 'archived')
    if (listOf(old) !== listOf(todo)) add(todo, 'moved', `${listOf(old)} → ${listOf(todo)}`)
    if (!equal(old.removedTarget, todo.removedTarget)) add(todo, todo.removedTarget?.status === 'kept' ? 'target_kept' : 'target_removed')
    else if (!equal(old.binding, todo.binding)) add(todo, 'binding_changed')
    if (old.launch?.id !== todo.launch?.id && todo.launch) add(todo, 'launch_recorded', `${todo.launch.outcome.kind} · ${todo.launch.promptOutcome}`)
    if (todo.agent ? !sameAgentLink(old.agent, todo.agent) : !!old.agent) add(todo, todo.agent ? 'agent_linked' : 'agent_unlinked')
    else if (todo.agent && old.agent) {
      if (!equal([old.agent.state, old.agent.startedAt, old.agent.outcome, old.agent.outcomeAt, old.agent.settled], [todo.agent.state, todo.agent.startedAt, todo.agent.outcome, todo.agent.outcomeAt, todo.agent.settled])) add(todo, 'agent_state', [todo.agent.state, todo.agent.outcome].filter(Boolean).join(' · '))
      if (!equal(old.agent.review, todo.agent.review) && todo.agent.review) add(todo, todo.agent.review.status === 'pending' ? 'review_requested' : 'review_decided', todo.agent.review.status)
    }
    if (old.text !== todo.text || count === events.length) add(todo, 'updated')
  }
  return events
}
