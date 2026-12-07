// Pure task transitions shared by the panel and worker.
import { validInstant } from './deadline.ts'
import {
  DEFAULT_LIST,
  type AgentLink,
  type AgentObservation,
  type AgentReview,
  type Priority,
  type Todo
} from './types.ts'

export const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  none: 'No priority'
}

export function priorityOf(todo: Todo): Priority {
  return todo.priority ?? 'none'
}

export function listOf(todo: Todo): string {
  return todo.list ?? DEFAULT_LIST
}

/** Reopening invalidates the observed start so the same result cannot trigger review again. */
export function withDone(todo: Todo, done: boolean, now: number, completedBy: NonNullable<Todo['completedBy']> = 'manual'): Todo {
  const { doneAt: _doneAt, completedBy: _completedBy, agent, ...rest } = todo
  if (done) return { ...todo, done: true, doneAt: now, completedBy }
  if (!agent) return { ...rest, done: false }
  const { startedAt: _startedAt, review: _review, ...previous } = agent
  return { ...rest, done: false, agent: previous }
}

function reviewable(agent: AgentLink): agent is AgentLink & { outcomeAt: number } {
  return agent.state === 'done' && agent.settled === true && validInstant(agent.startedAt) &&
    validInstant(agent.outcomeAt) && agent.outcomeAt > agent.startedAt &&
    (agent.outcome === undefined || agent.outcome === 'success')
}

export function pendingReview(todo: Todo): AgentReview | undefined {
  const agent = todo.agent
  return !todo.done && todo.archivedAt === undefined && todo.completionPolicy === 'review_required' &&
    agent && reviewable(agent) && agent.review?.status === 'pending' && agent.review.at === agent.outcomeAt
    ? agent.review : undefined
}

export function observeAgent(todo: Todo, observation: AgentObservation, autoComplete: boolean, now: number): Todo {
  const link = todo.agent
  if (!link || todo.done || todo.archivedAt !== undefined || link.state === 'gone') return todo
  const { state, stateAt, outcomeAt, confirmed = true } = observation
  const active = state === 'working' || state === 'blocked'
  const priorAt = Math.max(link.startedAt ?? -Infinity, link.outcomeAt ?? -Infinity)
  if (active && confirmed && validInstant(stateAt) && stateAt < priorAt) return todo
  const startedAt = !confirmed ? undefined : active && validInstant(stateAt) ? stateAt : link.startedAt
  const ended = confirmed && state === 'done' && validInstant(startedAt) && validInstant(outcomeAt) && outcomeAt > startedAt
  const settled = ended && observation.settled
  const { startedAt: _start, outcome: _outcome, outcomeAt: _end, review: _review, ...kept } = link
  const agent: AgentLink = {
    ...kept,
    state,
    ...(link.started || (active && confirmed) ? { started: true } : {}),
    ...(startedAt !== undefined ? { startedAt } : {}),
    ...(ended ? { outcomeAt, ...(observation.outcome ? { outcome: observation.outcome } : {}) } : {}),
    ...(!confirmed ? { outcome: observation.outcome === 'interruption' ? 'interruption' as const : 'unconfirmed' as const } : {}),
    settled
  }
  const review = todo.completionPolicy === 'review_required' && reviewable(agent)
    ? link.review?.at === agent.outcomeAt ? link.review : { status: 'pending' as const, at: agent.outcomeAt }
    : undefined
  const next = review ? { ...agent, review } : agent
  if (todo.completionPolicy === undefined && autoComplete && settled && agent.outcome === 'success') {
    return withDone({ ...todo, agent: next }, true, now, 'auto')
  }
  return JSON.stringify(next) === JSON.stringify(link) ? todo : { ...todo, agent: next }
}

export { taskProgress } from './task-text.ts'
