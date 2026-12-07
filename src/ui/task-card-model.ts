import { agentLinkRef, type AgentLinkRef } from '../core/todo-decoder.ts'
import { pendingReview, priorityOf, taskProgress } from '../core/todos.ts'
import { titleOf } from '../core/task-presentation.ts'
import type { AgentOutcome, AgentReview, AgentState, Priority, Todo } from '../core/types.ts'
import { taskActions } from './task-actions.ts'
import type { RowAction, UiState } from './state.ts'

export type TaskCardCommand =
  | { kind: 'review'; link: AgentLinkRef; reviewAt: number }
  | { kind: 'launch' }

export interface TaskCardStatus {
  priority?: Exclude<Priority, 'none'>
  checklist?: ReturnType<typeof taskProgress>
  agent?: {
    title: string
    state?: AgentState
    outcome?: AgentOutcome
    review?: TaskCardReview
  }
}

type TaskCardReview = 'pending' | 'changes'

export interface TaskCardDetails {
  status?: TaskCardStatus
  association?: { project?: string; tags: string[] }
  audit: { createdAt: number; fromAgent: boolean }
}

export interface TaskCardModel {
  title: string
  archived: boolean
  review: AgentReview | undefined
  folded: boolean
  className: string
  action: RowAction | null
  showDoneControl: boolean
  command: TaskCardCommand | undefined
  menu: ReturnType<typeof taskActions>
  details: TaskCardDetails
}

export function reviewSubmissionKey(id: string, sentAt: number, reviewAt: number): string {
  return JSON.stringify([id, sentAt, reviewAt])
}

export function isLong(text: string): boolean {
  if (text.length > 480) return true
  let breaks = 0
  for (const char of text) if (char === '\n' && ++breaks === 8) return true
  return false
}

function detailsOf(task: Todo) {
  const agent = task.agent
  const review: TaskCardReview | undefined = pendingReview(task) ? 'pending'
    : !task.done && agent?.review?.status === 'changes_requested' && agent.review.at === agent.outcomeAt ? 'changes' : undefined
  const priority = priorityOf(task)
  const progress = taskProgress(task.text)
  const checklist = progress.total > 0 ? progress : undefined
  const agentFacts = agent ? {
    title: agent.title,
    ...(agent.state && !(agent.state === 'done' && !agent.started) ? { state: agent.state } : {}),
    ...(agent.outcome ? { outcome: agent.outcome } : {}),
    ...(review ? { review } : {}),
  } : undefined
  const status = priority !== 'none' || checklist || agentFacts ? {
    ...(priority !== 'none' ? { priority } : {}),
    ...(checklist ? { checklist } : {}),
    ...(agentFacts ? { agent: agentFacts } : {}),
  } : undefined
  const project = task.binding ? undefined : task.project
  const tags = task.tags ?? []
  return {
    status,
    association: project || tags.length ? { ...(project ? { project } : {}), tags } : undefined,
    audit: { createdAt: task.createdAt, fromAgent: task.origin === 'agent' },
  }
}

export function taskCardModel(state: Pick<UiState, 'row' | 'expanded' | 'prefs' | 'projects' | 'reviewSubmitting'>, task: Todo): TaskCardModel {
  const archived = task.archivedAt !== undefined
  const review = pendingReview(task)
  const action = state.row?.id === task.id ? state.row : null
  const title = titleOf(task)
  const command = !task.done && !archived
    ? review && task.agent
      ? { kind: 'review' as const, link: agentLinkRef(task.agent), reviewAt: review.at }
      : { kind: 'launch' as const }
    : undefined
  const primary = command ? command.kind === 'launch' ? ['launch', 'edit'] : ['edit'] : []
  const menu = action?.kind === 'menu' ? taskActions(state, task, primary) : []
  return {
    title,
    archived,
    review,
    folded: isLong(task.text) && !state.expanded.includes(task.id),
    className: ['row', `priority-${priorityOf(task)}`, review && 'needs-review', task.done && 'done', archived && 'archived', action && 'active'].filter(Boolean).join(' '),
    action,
    showDoneControl: !archived && (task.done || task.completionPolicy !== 'review_required'),
    command,
    menu,
    details: detailsOf(task),
  }
}
