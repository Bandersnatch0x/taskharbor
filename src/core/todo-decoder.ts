// Decode untrusted stored task data and keep Agent identity comparisons in one place.
import { parseBinding, validId } from './binding.ts'
import { parseRemovedTarget } from './removal.ts'
import { parseLaunchReceipt } from './launch.ts'
import { storedDeadline, validInstant } from './deadline.ts'
import {
  AGENT_OUTCOMES,
  AGENT_STATES,
  DEFAULT_LIST,
  PRIORITIES,
  type AgentLink,
  type AgentIdentity,
  type Todo
} from './types.ts'

const REVIEW_STATUSES = ['pending', 'changes_requested', 'accepted'] as const
const COMPLETION_POLICIES = ['manual', 'review_required'] as const

export function cleanTags(tags: readonly unknown[]): string[] {
  const byName = new Map<string, string>()
  for (const value of tags) {
    if (typeof value !== 'string') continue
    const label = value.trim().replace(/^#+/, '').replace(/[\s,]+/g, '-')
    if (label && !byName.has(label.toLowerCase())) byName.set(label.toLowerCase(), label)
  }
  return [...byName.values()]
}

function parseAgent(value: unknown): AgentLink | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const source = value as Record<string, unknown>
  const identity = parseAgentIdentity(source)
  if (!identity) return undefined
  const agent: AgentLink = { ...identity, title: typeof source.title === 'string' && source.title ? source.title : 'Agent', sentAt: validInstant(source.sentAt) ? source.sentAt : 0 }
  if (typeof source.environmentId === 'string' && source.environmentId) agent.environmentId = source.environmentId
  const state = AGENT_STATES.find(entry => entry === source.state)
  const outcome = AGENT_OUTCOMES.find(entry => entry === source.outcome)
  if (state) agent.state = state
  if (outcome) agent.outcome = outcome
  if (source.started === true) agent.started = true
  if (validInstant(source.startedAt)) agent.startedAt = source.startedAt
  if (validInstant(source.outcomeAt)) agent.outcomeAt = source.outcomeAt
  if (typeof source.settled === 'boolean') agent.settled = source.settled
  const review = source.review
  if (review && typeof review === 'object' && 'status' in review && 'at' in review && validInstant(review.at)) {
    const status = REVIEW_STATUSES.find(entry => entry === review.status)
    if (status) agent.review = { status, at: review.at }
  }
  return agent
}

// Retired link text is decoded separately from the current Agent identity protocol.
function legacyMentions(source: string): string {
  const output: string[] = []
  let copied = 0
  let scan = 0
  while (scan < source.length) {
    const anchor = source.indexOf('](agent:', scan)
    if (anchor < 0) break
    const boundary = Math.max(copied - 1, source.lastIndexOf('\n', anchor - 1), source.lastIndexOf(']', anchor - 1))
    const start = source.indexOf('[@', boundary + 1)
    const end = source.indexOf(')', anchor + 8)
    if (end < 0) break
    if (start >= 0 && start + 2 < anchor && !/\s/.test(source.slice(anchor + 8, end))) {
      output.push(source.slice(copied, start), '@', source.slice(start + 2, anchor))
      copied = end + 1
      scan = copied
    } else scan = anchor + 8
  }
  return output.join('') + source.slice(copied)
}

export interface StoredTodos { todos: Todo[]; preserved: unknown[] }

export function parseTodos(stored: unknown): Todo[] {
  return parseTodosWithPreserved(stored).todos
}

export function parseTodosWithPreserved(stored: unknown): StoredTodos {
  if (!Array.isArray(stored)) return { todos: [], preserved: [] }
  const preserved: unknown[] = []
  const todos = stored.flatMap(value => {
    if (typeof value !== 'object' || value === null) { preserved.push(value); return [] }
    const source = value as Record<string, unknown>
    if (typeof source.id !== 'string' || typeof source.text !== 'string') { preserved.push(value); return [] }
    const task: Todo = { id: source.id, text: legacyMentions(source.text), done: source.done === true, createdAt: typeof source.createdAt === 'number' ? source.createdAt : 0 }
    const agent = parseAgent(source.agent)
    const binding = parseBinding(source.binding)
    const removedTarget = parseRemovedTarget(source.removedTarget)
    const launch = parseLaunchReceipt(source.launch)
    const tags = Array.isArray(source.tags) ? cleanTags(source.tags) : []
    const priority = PRIORITIES.find(entry => entry === source.priority)
    const completionPolicy = COMPLETION_POLICIES.find(entry => entry === source.completionPolicy)
    if (agent) task.agent = agent
    if (binding) task.binding = binding
    if (removedTarget) task.removedTarget = removedTarget
    if (launch) task.launch = launch
    if (tags.length) task.tags = tags
    if (priority && priority !== 'none') task.priority = priority
    if (completionPolicy) task.completionPolicy = completionPolicy
    if (typeof source.acceptance === 'string' && source.acceptance.trim()) task.acceptance = source.acceptance.trim()
    if (typeof source.project === 'string' && source.project) task.project = source.project
    if (typeof source.doneAt === 'number') task.doneAt = source.doneAt
    if (typeof source.archivedAt === 'number') task.archivedAt = source.archivedAt
    if (source.completedBy === 'manual' || source.completedBy === 'auto' || source.completedBy === 'review') task.completedBy = source.completedBy
    if (typeof source.list === 'string' && source.list && source.list !== DEFAULT_LIST) task.list = source.list
    if (source.origin === 'agent') task.origin = 'agent'
    Object.assign(task, storedDeadline(source.deadlineAt, source.due, source.remindBeforeMinutes))
    return [task]
  })
  return { todos, preserved }
}

export function parseAgentIdentity(raw: Record<string, unknown>): AgentIdentity | undefined {
  if (raw.sessionId !== undefined) return validId(raw.sessionId) && validId(raw.hostId) && validId(raw.workspaceId) && raw.terminalId === undefined
    ? { sessionId: raw.sessionId, hostId: raw.hostId, workspaceId: raw.workspaceId } : undefined
  return validId(raw.terminalId) ? { terminalId: raw.terminalId } : undefined
}

export type AgentLinkRef = AgentIdentity & Pick<AgentLink, 'environmentId' | 'sentAt'>

export function agentLinkRef(link: AgentLink): AgentLinkRef {
  return { ...parseAgentIdentity(link)!, sentAt: link.sentAt, ...(link.environmentId ? { environmentId: link.environmentId } : {}) }
}

export function validAgentLinkRef(value: unknown): value is AgentLinkRef {
  if (!value || typeof value !== 'object') return false
  const raw = value as Record<string, unknown>
  return !!parseAgentIdentity(raw) && validInstant(raw.sentAt) && (raw.environmentId === undefined || validId(raw.environmentId))
}

export function sameAgentLink(a: AgentLinkRef | undefined, b: AgentLinkRef | undefined): boolean {
  return !!a && !!b && a.environmentId === b.environmentId && a.sentAt === b.sentAt &&
    (a.sessionId !== undefined ? b.sessionId === a.sessionId && a.hostId === b.hostId && a.workspaceId === b.workspaceId : b.sessionId === undefined && a.terminalId === b.terminalId)
}
