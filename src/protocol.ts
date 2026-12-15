// 面板和 worker 的请求类型。两边从插件存储读取待办；验收和完成请求由 worker 核对后写入。

import type { ReminderAction } from './core/reminders.ts'
import type { AgentLinkRef } from './core/todo-decoder.ts'
import type { Todo } from './core/types.ts'
import type { TodoChange, TodoUndo } from './core/todo-changes.ts'
import type { Prefs } from './core/prefs.ts'
import type { RemovedTarget } from './core/removal.ts'
import type { LaunchPreview, LaunchResult } from './core/launch.ts'
import type { ActivityPage, ActivityQuery } from './core/activity.ts'
import type { ReviewQuery, ReviewSnapshot } from './core/review.ts'
import type { Snapshot, TransferRef } from './core/backup.ts'
import type { RescuePreview } from './core/rescue-backup.ts'

export interface ImportResult { count: number; lists: { id: string; title: string }[]; activityCount?: number; launchCount?: number; undo?: TodoUndo; rescued?: true }
type ImportInput = { source: string } | { transferId: string }

export interface OrcaWorkspace {
  id: string
  kind: 'worktree' | 'folder'
  name: string
  branch: string | null
  path: string
  /** 宿主定位只接收 id；完整清单中恰有一行使用此 id 时才可定位。 */
  uniqueId: boolean
  /** The paired Orca server that owns it; absent for a workspace of this Orca. */
  environment?: { id: string; name: string }
}


/** An Orca project: one repository with all its worktrees, or one folder. */
export interface OrcaProject {
  hostId: string
  id: string
  name: string
  path: string
  kind: 'git' | 'folder'
  workspaces: OrcaWorkspace[]
}

export type WorkspaceTarget = { hostId: string; projectId: string; workspaceId: string }
export type ListCoverage = 'listed' | 'truncated' | 'unavailable'
export interface Directory {
  projects: OrcaProject[]
  labels: string[]
  listedWorkspaceIds?: string[]
  /** 只描述本次 Host API 答复，不证明缺席对象已删除。 */
  coverage: { projects: ListCoverage; workspaces: ListCoverage }
}


/** A request either worked or failed with a message fit to show the person. */
export type Outcome<T = object> = ({ ok: true } & T) | { ok: false; error: string }

export type PanelNavigation = { screen: 'tasks'; scope: 'today' } | { screen: 'review-queue' | 'review' }

declare module 'orca' {
  interface PluginRequests {
    /** Every Orca project, here and on paired Orca servers, sorted by name. */
    'projects.list': { output: Outcome<Directory> }
    /** 定位前由 worker 重新核实完整身份。 */
    'workspace.open': { input: WorkspaceTarget; output: Outcome }
    'launch.prepare': { input: { todoId: string; target: WorkspaceTarget; agent: string }; output: Outcome<{ preview: LaunchPreview }> }
    'launch.submit': { input: { id: string }; output: Outcome<{ result: LaunchResult }> }
    'launch.recover': { input: { id: string }; output: Outcome<{ result: LaunchResult }> }
    'launch.list': { output: Outcome<Snapshot<LaunchResult[]>> }
    'todo.review': {
      input: { id: string; link: AgentLinkRef; at: number; action: 'accept' | 'changes_requested' }
      output: Outcome
    }
    'todo.complete': { input: { id: string; done: boolean }; output: Outcome }
    'todo.change': { input: { changes: TodoChange[] }; output: Outcome<{ undo?: TodoUndo; conflicts: string[] }> }
    'prefs.change': { input: { before: Prefs; after: Prefs }; output: Outcome }
    'todo.deleteList': { input: { id: string; title: string; todos: Todo[] }; output: Outcome<{ count: number; undo: TodoUndo }> }
    'todo.undo': { input: { token: string }; output: Outcome<{ restored: number }> }
    'todo.import': { input: ImportInput & { digest?: string }; output: Outcome<ImportResult> }
    'import.preview': { input: ImportInput; output: Outcome<Snapshot<RescuePreview | null>> }
    'todo.snapshot': { output: Snapshot<Todo[]> }
    'prefs.snapshot': { output: Snapshot<Prefs> }
    'activity.list': { input: ActivityQuery; output: Outcome<Snapshot<ActivityPage>> }
    'review.snapshot': { input: ReviewQuery; output: Outcome<Snapshot<ReviewSnapshot>> }
    'backup.prepare': { input: { rescue: true } | undefined; output: Outcome<TransferRef> | { ok: false; error: string; rescueAvailable: true } }
    'backup.read': { input: { id: string; offset: number }; output: Outcome<{ chunk: string; next: number }> }
    'import.begin': { input: { length: number }; output: Outcome<TransferRef> }
    'import.append': { input: { id: string; offset: number; chunk: string }; output: Outcome<{ received: number }> }
    'transfer.release': { input: { id: string }; output: Outcome }
    'todo.keepRemoved': { input: { id: string; removedTarget: RemovedTarget }; output: Outcome<{ undo?: TodoUndo }> }
    'todo.deleteRemoved': { input: { todos: Todo[] }; output: Outcome<{ count: number; undo: TodoUndo }> }
    'reminder.act': { input: ReminderAction; output: Outcome }
    /** The file agents append to-dos to. */
    'inbox.path': { output: { path: string } }
    /** Whether the quick-add shortcut was pressed while no panel was open to hear it. Asking clears it. */
    'compose.take': { output: { pending: boolean } }
    'navigation.take': { output: { intent: PanelNavigation; token: string } | { intent: null; token: null } }
    'navigation.ack': { input: { token: string }; output: Record<string, never> }
  }
  interface PluginPanelEvents {
    /** The quick-add shortcut was pressed: open the form for a new to-do. */
    compose: Record<string, never>
    navigation: Record<string, never>
  }
}
