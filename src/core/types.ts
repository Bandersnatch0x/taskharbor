// The data model, shared by the panel and the worker.
import type { Binding } from './binding.ts'
import type { RemovedTarget } from './removal.ts'
import type { LaunchReceipt } from './launch.ts'

/** Most pressing first. `none` is a task without a flag. */
export const PRIORITIES = ['urgent', 'high', 'medium', 'low', 'none'] as const
export type Priority = (typeof PRIORITIES)[number]

/** Orca 的执行状态。清单缺席不构成 gone 的证据。 */
export const AGENT_STATES = ['working', 'blocked', 'waiting', 'done', 'gone'] as const
export type AgentState = (typeof AGENT_STATES)[number]
export const AGENT_OUTCOMES = ['success', 'failure', 'cancellation', 'superseded', 'interruption', 'unconfirmed'] as const
export type AgentOutcome = (typeof AGENT_OUTCOMES)[number]
export type CompletionPolicy = 'manual' | 'review_required'
export interface AgentReview {
  status: 'pending' | 'changes_requested' | 'accepted'
  /** 宿主的主 Agent 结束时间，用于区分轮次。 */
  at: number
}
export interface AgentObservation {
  state: AgentState
  /** 当前状态在宿主上的开始时间，不能和本机 sentAt 比较。 */
  stateAt?: number
  outcome?: AgentOutcome
  settled: boolean
  outcomeAt?: number
  /** false 表示恢复未确认、停止中或子任务状态不可信。 */
  confirmed?: boolean
}

/** The agent a task was sent to, so its progress can be shown on the task. */
export type AgentIdentity =
  | { terminalId: string; sessionId?: never; hostId?: never; workspaceId?: never }
  | { sessionId: string; hostId: string; workspaceId: string; terminalId?: never }

export type AgentLink = AgentIdentity & {
  /** The paired Orca server that owns the terminal; absent for this Orca. */
  environmentId?: string
  /** What to call the agent: its terminal's title, or its kind for a new one. */
  title: string
  sentAt: number
  /** Unknown until the worker has looked. */
  state?: AgentState
  /** Whether the agent has been seen working since the task was sent. An agent that was idle
   *  when it got the task reads as `done` at first, which must not count as finishing it. */
  started?: boolean
  /** 宿主时间。只记录本关联实际观察到的活动状态。 */
  startedAt?: number
  /** Result of the most recent terminal turn, when Orca reports it. */
  outcome?: AgentOutcome
  outcomeAt?: number
  /** Whether the current turn was observed to finish without unresolved child agents. */
  settled?: boolean
  /** Human review for this exact terminal link. */
  review?: AgentReview
}

export interface Todo {
  id: string
  /** Markdown. */
  text: string
  acceptance?: string
  done: boolean
  createdAt: number
  /** The project this task is tagged with: an Orca project's name, or any name typed by hand. */
  project?: string
  binding?: Binding
  removedTarget?: RemovedTarget
  /** Absent means `none`. */
  priority?: Priority
  /** Free labels, without the `#`. */
  tags?: string[]
  /** The day it is due, as `YYYY-MM-DD` in local time. */
  due?: string
  /** 精确截止时刻（Unix 毫秒），与仅日期的 due 互斥。 */
  deadlineAt?: number
  /** 精确期限才有此设置。缺省不提醒，0 表示到点提醒。 */
  remindBeforeMinutes?: number
  /** When it was marked done. */
  doneAt?: number
  /** When it was archived: out of the lists, still searchable under "Archived". */
  archivedAt?: number
  /** The list it belongs to; absent means the first list (`DEFAULT_LIST`). */
  list?: string
  /** Absent preserves the legacy global autoComplete setting for stored to-dos. */
  completionPolicy?: CompletionPolicy
  /** Who marked this to-do complete. Old to-dos without a value remain unchanged. */
  completedBy?: 'manual' | 'auto' | 'review'
  agent?: AgentLink
  launch?: LaunchReceipt
  /** Set on a task an agent added through the inbox file. */
  origin?: 'agent'
}

/** The id of the list every installation starts with. */
export const DEFAULT_LIST = 'default'

/** The storage keys both sides read. */
export const TODOS_KEY = 'todos'
export const PREFS_KEY = 'prefs'
