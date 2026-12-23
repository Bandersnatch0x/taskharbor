// Panel state is data. Form decoding and task selection run without a browser or host.
import { cleanTags } from '../core/todo-decoder.ts'
import { PRIORITIES, type CompletionPolicy, type Priority, type Todo } from '../core/types.ts'
import { parseBinding, type Binding } from '../core/binding.ts'
import { dayOf, parseDeadlineDraft, storedDeadline, validReminderMinutes, type DeadlineDraft } from '../core/deadline.ts'
import type { Directory, OrcaProject } from '../protocol.ts'
import type { ReminderEntry } from '../core/reminders.ts'
import type { TodoUndo } from '../core/todo-changes.ts'
import type { LaunchPreview, LaunchResult } from '../core/launch.ts'
import type { ActivityPage } from '../core/activity.ts'
import type { RescuePreview } from '../core/rescue-backup.ts'
import type { ReviewMetric, ReviewMode, ReviewPeriod, ReviewSnapshot } from '../core/review.ts'
import type { QuickEntry } from './quick-entry.ts'

export * from '../core/prefs.ts'

export const UNDO_NOTICE_MS = 9000
import { DEFAULT_PREFS, NO_PROJECT, type Prefs } from '../core/prefs.ts'

/** The fields of a task while it is being written or edited. */
export interface TaskForm {
  /** The task being edited; absent while writing a new one. */
  id?: string
  text: string
  acceptance?: string
  /** 身份只来自显式选择；project 始终是可兼容旧版本的文字标签。 */
  binding?: Binding
  project: string
  /** Whether the project is a name typed by hand (`customProject`). */
  custom: boolean
  customProject: string
  priority: Priority
  /** Tags as typed: separated by commas or spaces, with or without `#`. */
  tags: string
  deadline: DeadlineDraft
  remindBeforeMinutes?: number
  completionPolicy?: CompletionPolicy
}

export const EMPTY_FORM: TaskForm = {
  text: '',
  project: NO_PROJECT,
  custom: false,
  customProject: '',
  priority: 'none',
  tags: '',
  deadline: { kind: 'none' }
}

export function parseDraft(stored: unknown): TaskForm {
  const raw = stored && typeof stored === 'object' ? stored as Record<string, unknown> : {}
  const string = (key: string) => typeof raw[key] === 'string' ? raw[key] : ''
  const draft: TaskForm = { ...EMPTY_FORM, text: string('text'), project: string('project'), customProject: string('customProject'), custom: raw.custom === true, tags: string('tags'), priority: PRIORITIES.find(value => value === raw.priority) ?? 'none', deadline: parseDeadlineDraft(raw.deadline, raw.due) }
  const b = draft.custom ? undefined : parseBinding(raw.binding)
  if (b) draft.binding = b
  if (typeof raw.acceptance === 'string') draft.acceptance = raw.acceptance
  const d = draft.deadline
  if ((d.kind === 'day' && !d.day) || (d.kind === 'time' && !d.local)) draft.deadline = { kind: 'none' }
  if ((draft.deadline.kind === 'instant' || draft.deadline.kind === 'time') && validReminderMinutes(raw.remindBeforeMinutes)) draft.remindBeforeMinutes = raw.remindBeforeMinutes
  return draft
}

export function formOf(todo: Todo): TaskForm {
  const form = parseDraft({ ...todo, tags: todo.tags?.join(', ') ?? '', deadline: todo.deadlineAt === undefined ? undefined : { kind: 'instant', at: todo.deadlineAt } })
  form.id = todo.id
  if (todo.completionPolicy) form.completionPolicy = todo.completionPolicy
  return form
}

type FormFields = Omit<Pick<Todo, 'text' | 'acceptance' | 'project' | 'binding' | 'priority' | 'tags' | 'due' | 'deadlineAt' | 'remindBeforeMinutes' | 'completionPolicy'>, 'completionPolicy'> & Partial<Pick<Todo, 'completionPolicy'>>

/** The stored fields a form stands for; absent ones are left out rather than stored empty. */
export function fieldsOf(form: TaskForm): FormFields {
  const fields: FormFields = { text: form.text.trim() }
  const project = form.custom ? form.customProject.trim() : form.project.trim()
  const tags = cleanTags(form.tags.split(/[\s,]+/))
  if (project) fields.project = project
  if (tags.length) fields.tags = tags
  if (form.acceptance?.trim()) fields.acceptance = form.acceptance.trim()
  if (form.binding && !form.custom) fields.binding = form.binding
  if (form.completionPolicy) fields.completionPolicy = form.completionPolicy
  if (form.priority !== 'none') fields.priority = form.priority
  const d = form.deadline
  return Object.assign(fields, storedDeadline(d.kind === 'instant' ? d.at : undefined, d.kind === 'day' ? d.day : undefined, form.remindBeforeMinutes))
}


/** What is open under one task. One task at a time, and one thing under it. */
export type RowAction =
  | { kind: 'launch'; id: string; form: TaskForm; agent: string; busy: boolean; preview?: LaunchPreview; result?: LaunchResult; error?: string }
  | { kind: 'menu'; id: string }
  | { kind: 'move'; id: string; destination: string }
  | { kind: 'delete'; id: string; before: Todo }
  | { kind: 'edit'; id: string; before: Todo; form: TaskForm }

export const PICKER_FIELDS = ['priority', 'remind-before', 'deadline-offset', 'launch-project', 'launch-workspace', 'launch-agent', 'review-mode', 'move-destination', 'quick-list', 'quick-reference-target', 'quick-reference-workspace'] as const
export type PickerField = (typeof PICKER_FIELDS)[number]

export interface Toast {
  tone: 'success' | 'danger' | 'neutral'
  text: string
  values?: Record<string, string | number>
  undoToken?: string
}

export type UndoNotice = TodoUndo & Pick<Toast, 'tone' | 'text' | 'values'> & { expiresAt: number }

export function taskDataReady(state: Pick<UiState, 'todoLoad' | 'prefsLoad'>): boolean {
  return state.todoLoad.status === 'ready' && state.prefsLoad.status === 'ready'
}

export function showsTaskFilters(screen: UiState['screen']): boolean {
  return screen === 'tasks' || screen === 'calendar'
}

export function addUndoPending(pending: readonly string[], token: string): string[] {
  return pending.includes(token) ? [...pending] : [...pending, token]
}

export function removeUndoPending(pending: readonly string[], token: string): string[] {
  return pending.filter(candidate => candidate !== token)
}

export interface UiState {
  screen: 'tasks' | 'calendar' | 'review' | 'review-queue'
  /** Whether the tasks page shows the calendar drawer. Session-only: not persisted. */
  calendarOpen: boolean
  calendar: { day: string; undated: boolean }
  review: {
    mode: ReviewMode
    day: string
    metric: ReviewMetric | 'overdue'
    limit: number
    data: { status: 'idle' | 'loading' } | { status: 'error'; message: string } | { status: 'ready'; snapshot: ReviewSnapshot; period: ReviewPeriod; timezone: string }
  }
  /** Every to-do, of every list. */
  todos: Todo[]
  reminders: ReminderEntry[]
  remindersOpen: boolean
  targetsOpen: boolean
  launches: LaunchResult[]
  activity: ActivityPage
  activityOpen: boolean
  activityBusy: boolean
  preparedBackup?: string
  rescueBackup?: 'available' | 'prepared'
  rescuePreview?: RescuePreview
  transfer?: { kind: 'backup' | 'import'; processed: number; total: number }
  confirmRemoved: Todo[] | null
  prefs: Prefs
  search: string
  /** Whether the list's title is being renamed in place. */
  renaming: boolean
  /** Whether the search box is showing; the header's search icon opens it. */
  searching: boolean
  /** Orca's projects, here and on paired servers. */
  projects: OrcaProject[]
  focusedWorkspaceId: string | null
  projectLabels: string[]
  coverage: Directory['coverage']
  /** The form for a new task, when the header's + opened it. */
  adding: boolean
  quick?: QuickEntry
  draft: TaskForm
  savingForms: ('add' | 'edit')[]
  row: RowAction | null
  popover: 'filter' | 'lists' | 'lists-manage' | 'settings' | 'pick-project' | 'pick-workspace' | 'pick-scope' | 'pick-sort' | `pick-${PickerField}` | null
  /** Which form scope the project/workspace picker popover belongs to. */
  pickScope?: 'add' | 'edit'
  confirmClear: boolean
  /** Whether the list menu is asking before deleting the list. */
  confirmList: { id: string; title: string; todos: Todo[] } | null
  /** Long to-dos shown in full. */
  expanded: string[]
  toast: Toast | null
  /** All still-valid worker receipts; feedback may show only the latest message. */
  undoReceipts: UndoNotice[]
  /** Receipts currently being retried. */
  undoPending: string[]
  reviewSubmitting: string[]
  todoLoad: LoadPhase
  prefsLoad: LoadPhase
}

export type LoadPhase = { status: 'loading' } | { status: 'ready' } | { status: 'error'; message: string }

export function initialState(): UiState {
  return {
    screen: 'tasks',
    calendarOpen: false,
    calendar: { day: dayOf(Date.now()), undated: false },
    review: { mode: 'week', day: dayOf(Date.now()), metric: 'all', limit: 50, data: { status: 'idle' } },
    todos: [],
    reminders: [],
    remindersOpen: false,
    targetsOpen: false,
    launches: [],
    activity: { items: [] },
    activityOpen: false,
    activityBusy: false,
    confirmRemoved: null,
    prefs: structuredClone(DEFAULT_PREFS),
    search: '',
    renaming: false,
    searching: false,
    projects: [],
    focusedWorkspaceId: null,
    projectLabels: [],
    coverage: { projects: 'unavailable', workspaces: 'unavailable' },
    adding: false,
    draft: structuredClone(EMPTY_FORM),
    savingForms: [],
    row: null,
    popover: null,
    pickScope: undefined,
    confirmClear: false,
    confirmList: null,
    expanded: [],
    toast: null,
    undoReceipts: [],
    undoPending: [],
    reviewSubmitting: [],
    todoLoad: { status: 'loading' },
    prefsLoad: { status: 'loading' }
  }
}
