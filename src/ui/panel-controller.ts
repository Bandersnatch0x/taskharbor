import { mountPanel } from './panel-root.tsx'
import type { PanelEvents } from './panel-events.tsx'
import { panelSession } from './panel-session.ts'
import { panelNotices } from './panel-notices.ts'
import { panelDraft } from './panel-draft.ts'
import { savePanelFile } from './panel-file.ts'
import { copyPanelText } from './panel-clipboard.ts'
import { installTaskDrag } from './drag.ts'
import { installTextCommands } from './text-commands.ts'
import { dialogModel } from './task-dialog.tsx'
import { parseTodos } from '../core/todo-decoder.ts'
import { titleOf } from '../core/task-presentation.ts'
import { dayOf, nextDeadlineBoundary, validDay, validInstant } from '../core/deadline.ts'
import { shiftMonth } from '../core/calendar.ts'
import { exportMarkdown, inboxInstructions } from '../core/transfer.ts'
import { MAX_TRANSFER_BYTES, TRANSFER_CHUNK_UNITS, TRANSFER_INTERVAL_MS } from '../core/backup.ts'
import type { RescuePreview } from '../core/rescue-backup.ts'
import { DEFAULT_LIST, TODOS_KEY, type Todo } from '../core/types.ts'
import type { ImportResult, Outcome } from '../protocol.ts'
import { type TodoChange, type TodoUndo } from '../core/todo-changes.ts'
import { isSnoozeDelay, parseReminders, REMINDED_KEY, type ReminderAction } from '../core/reminders.ts'
import {
  addList,
  addUndoPending,
  currentList,
  formOf,
  initialState,
  parseDraft,
  parsePrefs,
  PICKER_FIELDS,
  removeUndoPending,
  renameList,
  type Prefs,
  type UiState
} from './state.ts'
import { listTodos, nudgeTodo, toggled, visibleTodos } from './task-query.ts'
import { allowsTaskAction } from './task-actions.ts'
import { reviewSubmissionKey } from './task-card-model.ts'
import { taskIntent } from './task-intent.ts'
import { preferenceChange } from './preference-actions.ts'
import { defaultLaunchWorkspace, selectProject, selectWorkspace } from './target.ts'
import { validScope } from './scope.ts'
import { reviewPeriod, reviewMarkdown, REVIEW_METRICS } from '../core/review.ts'
import { currentReview } from './review.ts'
import { handlePanelKeyboard, type KeyboardFocusAction } from './panel-keyboard.ts'
import { handlePanelInput, handlePickerSelection, type PanelInputContext } from './panel-input.ts'
import { ask, report, unwrap } from './panel-request.ts'
import { createSnapshotReader } from './panel-snapshot.ts'
import { prepareBackupTransfer } from './panel-backup.ts'
import { uploadImport } from './panel-import.ts'
import { exportFileName } from './export-name.ts'
import { isTaskFormScope, prepareTaskFormChange } from './task-form-change.ts'
import { ambiguousLaunchHistory } from './launch.ts'
import { translator } from '../core/i18n.ts'

const PREFS_KEY = 'prefs'
const DRAFT_KEY = 'draft'
const MINUTE_MS = 60_000

/** Agents Orca can launch, by the id `agent.launch` takes. */
const AGENT_KINDS = [
  { value: 'claude', label: 'Claude Code' },
  { value: 'codex', label: 'Codex' },
  { value: 'gemini', label: 'Gemini' },
  { value: 'opencode', label: 'OpenCode' },
  { value: 'cursor', label: 'Cursor' },
  { value: 'copilot', label: 'Copilot' },
  { value: 'amp', label: 'Amp' },
  { value: 'aider', label: 'Aider' },
  { value: 'goose', label: 'Goose' }
] as const

export function startPanel(host: HTMLElement) {
const state: UiState = initialState()
const session = panelSession(state, saveDraftSoon)
let closed = false
const subscriptions: { dispose: () => void }[] = []
const lifetime = new AbortController()
const protectedNodes = { menu: new Set<HTMLElement>(), center: new Set<HTMLElement>() }
const dom = mountPanel(host)
const textCommands = installTextCommands(host, syncText, () => state.prefs.language)
function track(disposable: { dispose: () => void } | undefined | void) {
  if (disposable) subscriptions.push(disposable)
}
type ActionFocus = KeyboardFocusAction
let menuOrigin: ActionFocus | undefined

function focusAction(action: ActionFocus | undefined): void {
  if (!action) return
  [...host.querySelectorAll<HTMLElement>('[data-act]')].find(element =>
    element.dataset.act === action.act && element.dataset.id === action.id && element.dataset.value === action.value
  )?.focus({ preventScroll: true })
}

function renderMenu(trigger: HTMLElement): void {
  menuOrigin = { act: trigger.dataset.act!, id: trigger.dataset.id, value: trigger.dataset.value }
  if (state.popover && state.row?.kind === 'menu') state.row = null
  publish()
  const first = host.querySelector<HTMLElement>('.popover[role="menu"] button:not(:disabled), .popover[role="dialog"] input:not(:disabled)')
  if (first) first.focus()
  else focusAction(menuOrigin)
}

function dismissRow(): void {
  const action = state.row
  if (action?.kind === 'launch' && action.busy) return
  if (action?.kind === 'edit') return closeForm('edit')
  closeTransientRow()
  publish()
  if (action) focusAction({ act: action.kind === 'launch' ? 'launch' : 'menu', id: action.id })
}

let dialogOrigin: ActionFocus | undefined
let dialogKey: string | undefined
let dialogVersion = 0
function dismissDialog(): void {
  if (textCommands.field) return textCommands.close()
  if (state.popover) {
    state.popover = null
    publish()
    focusAction(menuOrigin)
  } else if (state.adding) closeForm('add')
  else dismissRow()
}
function dialogClosed(version: number): void {
  if (closed || version !== dialogVersion) return
  focusAction(dialogOrigin)
  if (!host.contains(document.activeElement)) focusAction(dialogOrigin?.id ? { act: 'menu', id: dialogOrigin.id } : { act: 'add-toggle' })
  dialogOrigin = undefined
}
function grow(textarea: HTMLTextAreaElement): void {
  textarea.style.height = 'auto'
  textarea.style.height = `${textarea.scrollHeight + 2}px`
}
function publish(): void {
  if (closed) return
  const model = dialogModel(state)
  if (model && !dialogKey) {
    const focused = document.activeElement?.closest<HTMLElement>('[data-act]')
    const row = state.row
    dialogOrigin = focused?.dataset.act ? { act: focused.dataset.act, id: focused.dataset.id, value: focused.dataset.value }
      : state.adding ? { act: 'add-toggle' } : row ? { act: row.kind === 'launch' ? 'launch' : 'edit', id: row.id } : undefined
  }
  if (model?.key !== dialogKey) {
    textCommands.close()
    if (dialogKey) state.popover = null
  }
  if (model && model.key !== dialogKey) dialogVersion++
  const version = dialogVersion
  dialogKey = model?.key
  dom.render({ state, events, kinds: AGENT_KINDS, dismiss: dismissDialog, closed: () => dialogClosed(version), importFile })
  scheduleClock(Date.now())
}

let clockTimer: ReturnType<typeof setTimeout> | undefined
function scheduleClock(now: number): void {
  clearTimeout(clockTimer)
  let delay = MINUTE_MS - now % MINUTE_MS
  for (const todo of state.todos) {
    if (todo.done || todo.archivedAt !== undefined) continue
    const boundary = todo.deadlineAt === undefined ? undefined : nextDeadlineBoundary(todo, now)
    if (boundary !== undefined) delay = Math.min(delay, boundary - now)
  }
  clockTimer = setTimeout(() => {
    if (state.popover || state.renaming) {
      scheduleClock(Date.now())
      return
    }
    const keepContent = state.row || state.screen === 'review' || state.screen === 'calendar'
    publish()
    if (keepContent) scheduleClock(Date.now())
  }, delay)
}

function focusField(input: string, scope: string): void {
  const field = [...host.querySelectorAll<HTMLElement>(`[data-input="${input}"]`)].find(
    (element) => (element.dataset.scope ?? '') === scope
  )
  field?.focus()
  if (field instanceof HTMLTextAreaElement || (field instanceof HTMLInputElement && field.type === 'text')) {
    field.setSelectionRange(field.value.length, field.value.length)
  }
}

function closeCenters(restoreFocus = false): void {
  if (!state.activityOpen && !state.remindersOpen) return
  const focused = document.activeElement?.closest('.center-popover')
  const act = state.activityOpen ? 'activity-toggle' : 'reminders-toggle'
  state.activityOpen = false
  state.remindersOpen = false
  publish()
  if (restoreFocus || focused) focusAction({ act })
}


window.addEventListener('scroll', () => closeCenters(), { passive: true, signal: lifetime.signal })
window.addEventListener('resize', () => closeCenters(), { signal: lifetime.signal })
host.addEventListener('scroll', event => {
  if (event.target instanceof Element && event.target.id === 'app') closeCenters()
}, { capture: true, passive: true, signal: lifetime.signal })

/** Takes a text box's value into its form after the script changed it. */
function syncText(field: HTMLTextAreaElement | HTMLInputElement): void {
  const scope = field.dataset.scope ?? ''
  const form = formIn(scope)
  if (!form) return
  const [title, ...details] = form.text.split('\n')
  const text = field.dataset.input === 'task-title'
    ? [field.value, ...details].join('\n')
    : title + (field.value ? `\n${field.value}` : '')
  changeForm(scope, { text })
  if (field instanceof HTMLTextAreaElement) grow(field)
  publish()
}

// --- talking to Orca -----------------------------------------------------------------------

const notices = panelNotices(state, publish)
const showToast = notices.show
const draftPersistence = panelDraft(
  () => state.draft,
  value => orca.storage.set(DRAFT_KEY, value),
  error => {
    if (closed) console.error('Could not save panel draft', error)
    else showToast('danger', 'Could not save: {error}', undefined, { error: report(error) })
  }
)

function today(): string {
  return dayOf(Date.now())
}

/** The to-dos listed right now, in order. */
function shownTodos(): Todo[] {
  return visibleTodos(state, Date.now())
}

let latestTodoRead = 0
let localTodoWrite = 0
async function refreshTodos(): Promise<void> {
  if (closed) return
  const revision = ++latestTodoRead
  const initial = state.todoLoad.status !== 'ready'
  if (initial) { state.todoLoad = { status: 'loading' }; publish() }
  try {
    const next = parseTodos(await snapshotRequest(() => orca.plugin.request('todo.snapshot'), () => revision === latestTodoRead))
    if (revision !== latestTodoRead || localTodoWrite) return
    if (JSON.stringify(next) !== JSON.stringify(state.todos)) {
      state.todos = next
      publish()
    }
    if (revision === latestTodoRead) { state.todoLoad = { status: 'ready' }; publish() }
  } catch (error) {
    if (revision === latestTodoRead) {
      const message = report(error)
      if (initial) state.todoLoad = { status: 'error', message }
      showToast('danger', 'Could not refresh to-dos: {error}', undefined, { error: message })
      publish()
    }
  }
}

async function saveChanges(changes: TodoChange[], undoText?: string, values?: Record<string, string | number>): Promise<boolean> {
  if (closed) return false
  if (changes.length === 0) return true
  localTodoWrite++
  await prefsQueue
  if (closed) { localTodoWrite--; return false }
  const result = await ask(orca.plugin.request('todo.change', { changes }))
  localTodoWrite--
  await refreshTodos()
  if (!result.ok) {
    showToast('danger', 'Could not save to-dos: {error}', undefined, { error: result.error })
    return false
  }
  if (result.conflicts.length > 0) {
    showToast('danger', 'The to-do changed elsewhere. Your draft is still here. Reopen the latest copy before retrying.', result.undo)
    return false
  }
  if (undoText && result.undo) showToast('neutral', undoText, result.undo, values)
  return true
}

async function undoTodos(undo: TodoUndo): Promise<void> {
  const nextPending = addUndoPending(state.undoPending, undo.token)
  if (nextPending.length === state.undoPending.length) return
  state.undoPending = nextPending
  publish()
  const result = await ask(orca.plugin.request('todo.undo', { token: undo.token }))
  await refreshTodos()
  await refreshPrefs()
  if (!result.ok) {
    state.undoPending = removeUndoPending(state.undoPending, undo.token)
    publish()
    showToast('danger', 'Could not undo: {error}', undefined, { error: result.error })
    return
  }
  notices.removeUndo(undo.token)
  state.undoPending = removeUndoPending(state.undoPending, undo.token)
  publish()
  if (result.restored < undo.count) showToast('neutral', 'Undid {restored} of {count} applicable changes.', undefined, { restored: result.restored, count: undo.count })
}

async function keepRemoved(todo: Todo): Promise<void> {
  if (!todo.removedTarget || todo.binding) return
  const result = await ask(orca.plugin.request('todo.keepRemoved', { id: todo.id, removedTarget: todo.removedTarget }))
  await refreshTodos()
  if (!result.ok) return showToast('danger', '{error}', undefined, { error: result.error })
  showToast('neutral', 'Kept "{title}" without a binding.', result.undo, { title: titleOf(todo) })
}

async function deleteRemoved(todos: Todo[]): Promise<void> {
  const result = await ask(orca.plugin.request('todo.deleteRemoved', { todos }))
  await refreshTodos()
  if (!result.ok) return showToast('danger', '{error}', undefined, { error: result.error })
  showToast('neutral', 'Deleted {count} affected to-dos.', result.undo, { count: result.count })
}

async function completeTodo(todo: Todo, done: boolean): Promise<void> {
  const result = await ask(orca.plugin.request('todo.complete', { id: todo.id, done }))
  if (!result.ok) showToast('danger', 'Could not update completion: {error}', undefined, { error: result.error })
}

async function reviewTodo(target: HTMLElement, action: 'accept' | 'changes_requested'): Promise<void> {
  const { id, terminalId, sessionId, hostId, workspaceId, environmentId, sentAt, reviewAt } = target.dataset
  if (!id || !sentAt || !reviewAt) return
  const identity = sessionId && hostId && workspaceId ? { sessionId, hostId, workspaceId } : terminalId ? { terminalId } : undefined
  if (!identity) return
  const at = Number(reviewAt)
  const sent = Number(sentAt)
  if (!validInstant(at) || !validInstant(sent)) return
  const key = reviewSubmissionKey(id, sent, at)
  if (state.reviewSubmitting.includes(key)) return
  state.reviewSubmitting = [...state.reviewSubmitting, key]
  publish()
  try {
    const result = await ask(orca.plugin.request('todo.review', {
      id,
      link: { ...identity, ...(environmentId ? { environmentId } : {}), sentAt: sent },
      at,
      action
    }))
    await refreshTodos()
    if (!result.ok && !closed) showToast('danger', 'Could not review agent result: {error}', undefined, { error: result.error })
  } finally {
    state.reviewSubmitting = state.reviewSubmitting.filter(item => item !== key)
    publish()
  }
}

let pendingPrefs = 0
let prefsQueue: Promise<void> = Promise.resolve()
let prefsRead = 0
async function refreshPrefs(): Promise<void> {
  if (closed) return
  const revision = ++prefsRead
  const initial = state.prefsLoad.status !== 'ready'
  if (initial) { state.prefsLoad = { status: 'loading' }; publish() }
  try {
    const next = parsePrefs(await snapshotRequest(() => orca.plugin.request('prefs.snapshot')))
    if (closed || revision !== prefsRead || pendingPrefs) return
    if (JSON.stringify(next) !== JSON.stringify(state.prefs)) state.prefs = next
    state.prefsLoad = { status: 'ready' }
    publish()
  } catch (error) {
    if (revision === prefsRead) {
      const message = report(error)
      if (initial) state.prefsLoad = { status: 'error', message }
      showToast('danger', 'Could not refresh preferences: {error}', undefined, { error: message })
      publish()
    }
  }
}

function setPrefs(patch: Partial<Prefs>): void {
  if (closed) return
  const before = state.prefs
  const after = { ...before, ...patch }
  state.prefs = after
  pendingPrefs++
  prefsQueue = prefsQueue.then(async () => {
    if (closed) return
    const result = await ask(orca.plugin.request('prefs.change', { before, after }))
    if (!result.ok) showToast('danger', 'Could not save preferences: {error}', undefined, { error: result.error })
  }).finally(async () => {
    pendingPrefs--
    if (!closed && !pendingPrefs) await refreshPrefs()
  })
}

function saveDraftSoon(): void {
  draftPersistence.schedule()
}

let latestDirectory = 0
async function loadProjects(): Promise<void> {
  if (closed) return
  const revision = ++latestDirectory
  const outcome = await ask(orca.plugin.request('projects.list'))
  if (revision !== latestDirectory) return
  state.projects = outcome.ok ? outcome.projects : []
  state.projectLabels = outcome.ok ? outcome.labels : []
  state.coverage = outcome.ok ? outcome.coverage : { projects: 'unavailable', workspaces: 'unavailable' }
  // Directory updates rerender the unified panel tree and its stable dialog nodes.
  publish()
}

// --- forms ---------------------------------------------------------------------------------

const formIn = session.form
const changeForm = session.change

function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}

function submitForm(scope: string): void {
  if (!isTaskFormScope(scope)) return
  const row = state.row
  const editing = row?.kind === 'edit' ? { id: row.id, before: row.before } : undefined
  const plan = prepareTaskFormChange(scope, formIn(scope), state.todos, editing, () => ({
    id: newId(), now: Date.now(), list: scope === 'add' && state.quick ? state.quick.list : state.prefs.list
  }))
  if (plan.kind === 'invalid') return
  if (plan.kind === 'stale') {
    showToast('danger', 'This to-do was removed elsewhere. Your draft is still here.')
    return
  }
  if (plan.kind === 'unchanged') return closeForm(scope)
  const saving = session.beginSave(scope)
  if (!saving) return
  publish()
  void saveChanges([plan.change]).then(saved => saving.finish(saved), error => {
    saving.finish(false)
    showToast('danger', 'Could not save: {error}', undefined, { error: report(error) })
  }).finally(publish)
}

function closeForm(scope: string): void {
  if (session.close(scope)) publish()
}

function closeTransientRow(): void {
  if (state.row?.kind !== 'edit') state.row = null
  if (state.popover === 'pick-move-destination') state.popover = null
}

// --- sending to agents and opening workspaces ----------------------------------------------

function todoOf(id: string | undefined): Todo | undefined {
  return state.todos.find((todo) => todo.id === id)
}

let latestLaunchRead = 0
async function loadLaunches(): Promise<void> {
  if (closed) return
  const revision = ++latestLaunchRead
  try {
    const results = await snapshotRequest(async () => unwrap(await orca.plugin.request('launch.list')), () => revision === latestLaunchRead)
    if (revision !== latestLaunchRead || JSON.stringify(state.launches) === JSON.stringify(results)) return
    state.launches = results
    publish()
  } catch (error) { if (revision === latestLaunchRead) showToast('danger', '{error}', undefined, { error: report(error) }) }
}

async function loadActivity(more = false): Promise<void> {
  if (closed || state.activityBusy) return
  state.activityBusy = true
  publish()
  try {
    const result = await snapshotRequest(async () => unwrap(await orca.plugin.request('activity.list', { limit: 50, ...(more && state.activity.next ? { before: state.activity.next } : {}) })))
    state.activity = { items: more ? [...state.activity.items, ...result.items] : result.items, ...(result.next ? { next: result.next } : {}) }
  } catch (error) { showToast('danger', '{error}', undefined, { error: report(error) }) }
  finally { state.activityBusy = false; publish() }
}

let reviewRevision = 0
async function loadReview(): Promise<void> {
  if (closed) return
  const revision = ++reviewRevision
  state.review = { ...state.review, data: { status: 'loading' }, limit: 50 }
  publish()
  try {
    const period = reviewPeriod(state.review.day, state.review.mode)
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const snapshot = await snapshotRequest(async () => unwrap(await orca.plugin.request('review.snapshot', { from: period.from, to: period.to })), () => revision === reviewRevision)
    if (revision !== reviewRevision) return
    if (snapshot.from !== period.from || snapshot.to !== period.to) throw new Error('Review snapshot does not match the selected period.')
    state.review = { ...state.review, data: { status: 'ready', snapshot, period, timezone } }
  } catch (error) {
    if (revision === reviewRevision) state.review = { ...state.review, data: { status: 'error', message: report(error) } }
  } finally {
    if (revision === reviewRevision && state.screen === 'review') publish()
  }
}

const snapshotRequest = createSnapshotReader({
  closed: () => closed,
  interval: TRANSFER_INTERVAL_MS,
  wait: milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)),
  release: releaseTransfer,
  read: async (id, offset) => unwrap(await ask(orca.plugin.request('backup.read', { id, offset })))
})

async function prepareBackup(rescue = false): Promise<void> {
  if (state.transfer) return
  state.transfer = { kind: 'backup', processed: 0, total: 0 }
  state.preparedBackup = undefined
  state.rescueBackup = undefined
  state.popover = null
  publish()
  try {
    await prefsQueue
    if (closed) return
    const result = await prepareBackupTransfer({
      closed: () => closed,
      prepare: async () => ask(rescue ? orca.plugin.request('backup.prepare', { rescue: true }) : orca.plugin.request('backup.prepare')),
      read: async (id, offset) => ask(orca.plugin.request('backup.read', { id, offset })),
      release: releaseTransfer,
      progress: async (processed, total) => transferProgress('backup', processed, total),
    })
    if (!result) return
    if (!result.ok) {
      if (result.rescueAvailable) state.rescueBackup = 'available'
      else showToast('danger', result.error)
      return
    }
    state.preparedBackup = result.source
    if (rescue) state.rescueBackup = 'prepared'
  } finally {
    state.transfer = undefined
    publish()
    if (state.rescueBackup) focusAction({ act: state.rescueBackup === 'available' ? 'backup-rescue' : 'backup-save' })
  }
}

async function transferProgress(kind: 'backup' | 'import', processed: number, total: number): Promise<void> {
  if (closed) throw new Error('Panel closed')
  state.transfer = { kind, processed, total }
  publish()
  await new Promise(resolve => setTimeout(resolve, TRANSFER_INTERVAL_MS))
}

async function releaseTransfer(id: string): Promise<void> {
  const result = await ask(orca.plugin.request('transfer.release', { id }))
  if (!result.ok) showToast('danger', 'Could not release temporary transfer: {error}', undefined, { error: result.error })
}

async function openLaunch(todo: Todo): Promise<void> {
  if (todo.done || todo.archivedAt !== undefined) return
  if (ambiguousLaunchHistory(state, todo.id)) return showToast('danger', 'This to-do ID is duplicated. No single record was changed.')
  if (state.row?.kind === 'edit') return showToast('neutral', 'Save or cancel your edit first.')
  const action = { kind: 'launch' as const, id: todo.id, form: formOf(todo), agent: state.prefs.agentKind, busy: true }
  state.popover = null
  state.row = action
  publish()
  await Promise.all([loadProjects(), loadLaunches()])
  if (state.row !== action) return
  if (ambiguousLaunchHistory(state, todo.id)) {
    closeTransientRow()
    return showToast('danger', 'This to-do ID is duplicated. No single record was changed.')
  }
  state.row = { ...action, form: defaultLaunchWorkspace(action.form, state.projects, state.focusedWorkspaceId), busy: false, result: state.launches.find(result => result.todoId === todo.id && result.state === 'unknown') }
  publish()
  host.querySelector<HTMLElement>('.launch-form .picker-trigger:not(:disabled), .launch-form [role="status"]')?.focus()
}

async function previewLaunch(): Promise<void> {
  if (state.row?.kind !== 'launch' || state.row.busy || state.row.form.binding?.kind !== 'workspace') return
  const action = { ...state.row, busy: true, error: undefined }
  const binding = state.row.form.binding
  state.row = action
  publish()
  const result = await ask(orca.plugin.request('launch.prepare', { todoId: action.id, agent: action.agent, target: { hostId: binding.hostId, projectId: binding.projectId, workspaceId: binding.workspaceId } }))
  if (state.row !== action) return
  state.row = { ...action, busy: false, ...(result.ok ? { preview: result.preview } : { error: result.error }) }
  publish()
  host.querySelector<HTMLElement>(result.ok ? '.launch-summary' : '.launch-form [role="alert"]')?.focus()
}

async function confirmLaunch(recover = false): Promise<void> {
  if (state.row?.kind !== 'launch' || state.row.busy) return
  const id = state.row.preview?.id ?? (state.row.result?.state === 'unknown' ? state.row.result.id : undefined)
  if (!id) return
  const action = { ...state.row, busy: true, error: undefined }
  state.row = action
  publish()
  const result = await ask(recover ? orca.plugin.request('launch.recover', { id }) : orca.plugin.request('launch.submit', { id }))
  await Promise.all([refreshTodos(), loadLaunches()])
  if (state.row !== action) return
  state.row = { ...action, busy: false, ...(result.ok ? { result: result.result } : {
    ...(result.error.endsWith('Review a fresh preview.') || result.error === 'The to-do changed after preview. Nothing was launched.' ? { preview: undefined } : {}),
    error: result.error
  }) }
  publish()
  host.querySelector<HTMLElement>(result.ok ? '.launch-form [role="status"]' : '.launch-form [role="alert"]')?.focus()
}

async function openLaunchLocation(todo: Todo): Promise<void> {
  if (ambiguousLaunchHistory(state, todo.id)) return
  const current = state.row?.kind === 'launch' && state.row.id === todo.id ? state.row.result : undefined
  const target = current?.target ?? state.launches.find(result => result.todoId === todo.id && result.state === 'unknown')?.target ?? todo.launch?.target ?? state.launches.filter(result => result.todoId === todo.id && result.receipt).at(-1)?.target
  if (!target) return
  const { hostId, projectId, workspaceId } = target.binding
  const result = await ask(orca.plugin.request('workspace.open', { hostId, projectId, workspaceId }))
  if (!result.ok) showToast('danger', '{error}', undefined, { error: result.error })
}


let latestReminders = 0
async function loadReminders(): Promise<void> {
  if (closed) return
  const revision = ++latestReminders
  try {
    const entries = parseReminders(await orca.storage.get(REMINDED_KEY))
    if (latestReminders !== revision) return
    state.reminders = entries
    publish()
  } catch (error) {
    if (latestReminders === revision) showToast('danger', 'Could not load reminders: {error}', undefined, { error: report(error) })
  }
}

async function actOnReminder(target: HTMLElement, action: ReminderAction['action']): Promise<void> {
  const { id, version, at, value } = target.dataset
  if (id === undefined || !version || !at) return
  const ref = { id, version, at: Number(at) }
  const input: ReminderAction | undefined = action === 'dismiss' ? { ...ref, action }
    : isSnoozeDelay(value) ? { ...ref, action, delay: value } : undefined
  if (!input) return
  const result = await ask(orca.plugin.request('reminder.act', input))
  if (!result.ok) showToast('danger', 'Could not update reminder: {error}', undefined, { error: result.error })
  await loadReminders()
}

async function openBoundWorkspace(todo: Todo): Promise<void> {
  const binding = todo.binding
  if (binding?.kind !== 'workspace') return
  closeTransientRow()
  publish()
  const { hostId, projectId, workspaceId } = binding
  const outcome = await ask(orca.plugin.request('workspace.open', { hostId, projectId, workspaceId }))
  if (!outcome.ok) {
    showToast('danger', 'Could not open {name}: {error}', undefined, { name: binding.workspaceName, error: outcome.error })
    void loadProjects()
  }
}

// --- re-ordering ---------------------------------------------------------------------------

/** Stores a new order and lists by it: a hand-made order means nothing under another sort. */
function reorder(next: Todo[], restoreFocusId?: string): void {
  closeTransientRow()
  if (next.some((todo, index) => todo.id !== state.todos[index]?.id)) {
    void saveChanges([{ kind: 'reorder', ids: next.map(task => task.id), expectedIds: state.todos.map(task => task.id) }])
      .then(saved => {
        if (saved && !closed) {
          setPrefs({ sort: 'manual' })
          publish()
        }
      })
      .catch(error => showToast('danger', 'Could not save to-dos: {error}', undefined, { error: report(error) }))
      .finally(() => {
        if (restoreFocusId && !closed) requestAnimationFrame(() => {
          const grip = gripOf(restoreFocusId)
          grip?.focus()
          grip?.closest('.row')?.scrollIntoView({ block: 'nearest' })
        })
      })
  }
  publish()
}

function gripOf(id: string): HTMLElement | undefined {
  return [...host.querySelectorAll<HTMLElement>('[data-drag]')].find((grip) => grip.dataset.drag === id)
}

/** Moves a to-do one place from its handle with the arrow keys, keeping the handle focused. */
function nudgeFromGrip(id: string, direction: 'up' | 'down'): void {
  reorder(nudgeTodo(state.todos, shownTodos(), id, direction), id)
}

const stopDrag = installTaskDrag(host, { tasks: () => state.todos, visible: shownTodos, commit: reorder })

// --- renaming the list ---------------------------------------------------------------------

function startRename(): void {
  session.startRename()
  publish()
}

/** Ends renaming, keeping what was typed unless it was cancelled. */
function endRename(keep: boolean): void {
  if (!state.renaming) return
  const target = session.finishRename(keep)
  if (target) {
    const current = state.prefs.lists.find(list => list.id === target.id)
    if (current?.title !== target.before) showToast('danger', 'The list changed elsewhere. The name was not saved.')
    else setPrefs(renameList(state.prefs, target.id, target.value))
  }
  publish()
}

// --- lists, export and import --------------------------------------------------------------

function pickList(id: string): void {
  if (!state.prefs.lists.some(list => list.id === id)) return
  setPrefs({ list: id })
  state.popover = null
  closeTransientRow()
  state.confirmClear = false
  publish()
}

let deletingList = false
async function deleteCurrentList(): Promise<void> {
  if (deletingList) return
  deletingList = true
  const confirmed = state.confirmList
  if (!confirmed) { deletingList = false; return }
  state.confirmList = null
  state.popover = null
  publish()
  try {
    await prefsQueue
    if (closed) return
    const result = await ask(orca.plugin.request('todo.deleteList', confirmed))
    await refreshTodos()
    await refreshPrefs()
    if (!result.ok) {
      showToast('danger', 'Could not delete the list: {error}', undefined, { error: result.error })
      return
    }
    publish()
    showToast('neutral', 'Deleted "{title}" and {count} to-do(s).', result.undo, { title: confirmed.title, count: result.count })
  } finally {
    deletingList = false
  }
}

let resolveRescue: ((confirm: boolean) => void) | undefined

function settleRescue(confirm: boolean): void {
  resolveRescue?.(confirm && state.rescuePreview?.canRestore === true)
  resolveRescue = undefined
}

async function previewAndImport(input: { source: string } | { transferId: string }, onPreview: () => void): Promise<Outcome<ImportResult> | undefined> {
  const preview = await snapshotRequest<RescuePreview | null>(async () => unwrap(await ask(orca.plugin.request('import.preview', input))))
  if (closed) return
  if (!preview) return ask(orca.plugin.request('todo.import', input))
  onPreview()
  state.rescuePreview = preview
  const confirmation = new Promise<boolean>(resolve => { resolveRescue = resolve })
  publish()
  const confirmed = await confirmation
  state.rescuePreview = undefined
  publish()
  if (!confirmed || closed) return
  return ask(orca.plugin.request('todo.import', { ...input, digest: preview.digest }))
}

async function importToWorker(source: string, onPreview: () => void): Promise<Outcome<ImportResult> | undefined> {
  return uploadImport({
    source,
    chunkSize: TRANSFER_CHUNK_UNITS,
    closed: () => closed,
    direct: source => previewAndImport({ source }, onPreview),
    begin: length => ask(orca.plugin.request('import.begin', { length })),
    append: (id, offset, chunk) => ask(orca.plugin.request('import.append', { id, offset, chunk })),
    submit: transferId => previewAndImport({ transferId }, onPreview),
    release: releaseTransfer,
    progress: (processed, total) => transferProgress('import', processed, total),
  })
}

async function importText(source: string): Promise<void> {
  if (state.transfer) return showToast('neutral', 'Wait for the current backup or import to finish.')
  if (new TextEncoder().encode(source).length > MAX_TRANSFER_BYTES) return showToast('danger', 'Import file exceeds the 16 MiB file limit.')
  state.transfer = { kind: 'import', processed: 0, total: source.length }
  publish()
  let previewed = false
  try {
    await prefsQueue
    if (closed) return
    const result = await importToWorker(source, () => { previewed = true })
    if (!result) return
    if (!result.ok) throw new Error(result.error)
    await refreshPrefs()
    await refreshTodos()
    if (result.rescued) {
      await loadLaunches()
      if (state.activityOpen) await loadActivity()
      return showToast('success', 'Rescue backup restored. Keep the file. This restore has no in-app undo.')
    }
    if (result.activityCount || result.launchCount) {
      if (state.activityOpen) await loadActivity()
      return showToast('neutral', 'Imported {count} to-do(s), {activityCount} activity record(s), and {launchCount} launch record(s). Undo affects only added to-dos.', result.undo, { count: result.count, activityCount: result.activityCount ?? 0, launchCount: result.launchCount ?? 0 })
    }
    if (!result.count) return showToast('neutral', result.lists.length ? 'Imported {count} list(s).' : 'Nothing new in that file.', undefined, { count: result.lists.length })
    const label = result.count === 1 ? 'Imported {count} to-do.' : 'Imported {count} to-dos.'
    showToast('neutral', label, result.undo, { count: result.count })
  } catch (error) {
    if (!closed) showToast('danger', 'Could not import to-dos: {error}', undefined, { error: translator(state.prefs.language)(report(error)) })
  } finally {
    state.transfer = undefined
    publish()
    if (previewed && !closed) focusAction({ act: 'import' })
  }
}

function importFile(file: File): void {
  if (file.size > MAX_TRANSFER_BYTES) return showToast('danger', 'Import file exceeds the 16 MiB file limit.')
  void file.text().then(source => { if (!closed) return importText(source) })
    .catch(error => showToast('danger', 'Could not read the file: {error}', undefined, { error: report(error) }))
}

async function copyText(text: string): Promise<boolean> {
  return copyPanelText({
    direct: () => navigator.clipboard.writeText(text),
    closed: () => closed,
    fallback: () => {
      // The frame may not be allowed the clipboard API; the older way works from a click.
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      const focused = document.activeElement
      host.append(area)
      try {
        area.select()
        return document.execCommand('copy')
      } finally {
        area.remove()
        if (!closed && focused instanceof HTMLElement && host.contains(focused)) focused.focus()
      }
    },
  })
}

async function copyInboxInstructions(): Promise<void> {
  state.popover = null
  publish()
  try {
    const { path } = await orca.plugin.request('inbox.path')
    if (closed) return
    const copied = await copyText(inboxInstructions(path))
    showToast(copied ? 'success' : 'danger', copied ? 'Copied. Paste it to an agent.' : 'Could not copy to the clipboard.')
  } catch (error) {
    showToast('danger', 'Could not copy: {error}', undefined, { error: report(error) })
  }
}

/** Opens the form for a new to-do, ready to type in. */
function openComposer(): void {
  if (!session.openAdd()) return
  void loadProjects()
  publish()
  focusField(state.quick ? 'quick-source' : 'task-title', 'add')
}

function selectCalendarDay(day: string, focus = false): void {
  state.calendar = { day, undated: false }
  state.confirmClear = false
  publish()
  if (focus) host.querySelector<HTMLElement>(`[data-calendar-day="${day}"]`)?.focus()
}

// --- search --------------------------------------------------------------------------------

/** Shows or hides the search box. Closing it also clears the search: a hidden box must not keep narrowing the list. */
function setSearching(on: boolean): void {
  session.search(on)
  publish()
  if (on) host.querySelector<HTMLElement>('#search')?.focus()
}

// --- clicks --------------------------------------------------------------------------------

type CommandContext = { control: HTMLElement; task: Todo | undefined; value: string; scope: string }
type Command = (context: CommandContext) => void

function editTask(task: Todo | undefined, deadline = false): void {
  if (!task || !session.openEdit(task)) return
  publish()
  focusField(!deadline ? 'task-title' : task.due ? 'due' : 'deadline-local', 'edit')
}

function toggleMenu(kind: UiState['popover'], control: HTMLElement): void {
  session.menu(kind)
  renderMenu(control)
}

function togglePicker(kind: UiState['popover'], control: HTMLElement): void {
  toggleMenu(kind, control)
  host.querySelector<HTMLElement>('.picker-popover [role="menuitemradio"][aria-checked="true"]:not(:disabled)')?.focus()
}

function navigateScreen(value: UiState['screen']): void {
  session.screen(value)
  publish()
  const action = { act: 'screen', value: value === 'calendar' ? 'tasks' : value }
  if (dialogKey) dialogOrigin = action
  else focusAction(action)
  if (value === 'review') void loadReview()
}

const navigationCommands: Record<string, Command> = {
  screen: ({ value }) => {
    if (value !== 'tasks' && value !== 'calendar' && value !== 'review' && value !== 'review-queue') return
    navigateScreen(value)
  },
  'calendar-toggle': () => {
    session.screen(state.calendarOpen ? 'tasks' : 'calendar')
    publish()
    if (state.calendarOpen) focusAction({ act: 'calendar-panel-toggle' })
  },
  'calendar-panel-toggle': () => { session.screen('tasks'); publish(); focusAction({ act: 'calendar-toggle' }) },
  'search-toggle': () => setSearching(!state.searching),
  'search-clear': () => { state.search = ''; state.confirmClear = false; publish(); host.querySelector<HTMLElement>('#search')?.focus() },
  'settings-toggle': ({ control }) => {
    toggleMenu('settings', control)
    host.querySelector<HTMLElement>('[data-act="settings-language"][aria-checked="true"]')?.focus()
  },
  'settings-language': ({ value }) => {
    if (value !== 'auto' && value !== 'en' && value !== 'zh-CN') return
    setPrefs({ language: value }); state.popover = null; publish(); focusAction({ act: 'settings-toggle' })
  },
  'lists-toggle': ({ control }) => { state.confirmList = null; toggleMenu('lists', control) },
  'lists-manage': ({ control }) => { state.confirmList = null; toggleMenu('lists-manage', control) },
  'filter-toggle': ({ control }) => toggleMenu('filter', control),
  'clear-filters': () => { setPrefs({ scope: 'all', hiddenProjects: [], hiddenPriorities: [], tags: [], due: 'any' }); state.confirmClear = false; setSearching(false) },
  'group-due': ({ scope, value }) => {
    if (!validScope(scope) || value !== 'overdue' && value !== 'today') return
    setPrefs({ scope, due: value, view: 'open' }); closeTransientRow(); state.confirmClear = false; state.popover = null; publish()
  },
  'pick-scope-toggle': ({ control }) => togglePicker('pick-scope', control),
  'pick-scope': ({ value }) => {
    if (!validScope(value)) return
    setPrefs({ scope: value }); closeTransientRow(); state.confirmClear = false; state.popover = null; publish(); focusAction({ act: 'pick-scope-toggle' })
  },
  'pick-sort-toggle': ({ control }) => togglePicker('pick-sort', control),
  'title-edit': startRename,
  'list-pick': ({ value }) => { pickList(value); focusAction(menuOrigin) },
  'list-new': () => { setPrefs(addList(state.prefs, `l${newId()}`, 'New list')); closeTransientRow(); session.startRename(); publish() },
  'list-delete': () => { state.confirmList = { ...currentList(state.prefs), todos: structuredClone(listTodos(state)) }; publish() },
  'list-delete-no': () => { state.confirmList = null; publish() },
  'list-delete-yes': () => { void deleteCurrentList() },
}

const formCommands: Record<string, Command> = {
  'add-toggle': () => { if (state.adding) closeForm('add'); else openComposer() },
  'calendar-add': openComposer,
  'form-submit': ({ scope }) => submitForm(scope),
  'form-cancel': ({ scope }) => closeForm(scope),
  'quick-toggle': () => {
    if (!session.toggleQuick(Date.now())) return
    publish()
    focusField(state.quick ? 'quick-source' : 'task-title', 'add')
  },
  'quick-choice': ({ control }) => {
    if (!(control instanceof HTMLSelectElement)) return
    session.quickChoice(Number(control.dataset.quickReference), control.value)
    publish()
    const next = host.querySelector<HTMLElement>('select[data-quick-reference]:not(:disabled)')
    if (next) next.focus()
    else focusField('task-title', 'add')
  },
  'quick-list': ({ control }) => {
    if (!(control instanceof HTMLSelectElement)) return
    session.quickList(control.value)
    publish()
  },
  'dialog-close': ({ scope }) => { if (scope) closeForm(scope); else dismissRow() },
  'row-close': dismissRow,
  'edit': ({ task }) => editTask(task),
  'edit-deadline': ({ task }) => editTask(task, true),
  'refresh-directory': () => { void loadProjects() },
}
for (const field of PICKER_FIELDS) {
  const picker = `pick-${field}` as const
  formCommands[`${picker}-toggle`] = ({ control }) => togglePicker(picker, control)
  formCommands[picker] = ({ scope, value, control }) => {
    if (state.popover !== picker) return
    state.popover = null
    if (control.getAttribute('aria-checked') === 'true') publish()
    else handlePickerSelection(field, value, scope, control.dataset.id, inputContext)
    focusAction(menuOrigin)
  }
}
for (const kind of ['project', 'workspace'] as const) {
  formCommands[`pick-${kind}-toggle`] = ({ scope, control }) => {
    if (scope !== 'add' && scope !== 'edit') return
    state.pickScope = scope
    toggleMenu(`pick-${kind}`, control)
    if (state.popover) host.querySelector<HTMLElement>('.picker-popover [role="menuitemradio"]:not(:disabled)')?.focus()
  }
  formCommands[`pick-${kind}`] = ({ scope, value }) => {
    const form = formIn(scope)
    if (!form || scope !== 'add' && scope !== 'edit') return
    const next = kind === 'project' ? selectProject(form, state.projects, value) : selectWorkspace(form, state.projects, value)
    changeForm(scope, next); state.popover = null; state.pickScope = undefined; publish()
    if (kind === 'project' && next.custom) focusField('customProject', scope)
    else host.querySelector<HTMLElement>(`[data-act="pick-${kind}-toggle"][data-scope="${scope}"]`)?.focus()
  }
}

const taskCommands: Record<string, Command> = {
  menu: ({ task, control }) => {
    if (!task) return
    const open = state.row?.kind !== 'menu' || state.row.id !== task.id
    state.row = open ? { kind: 'menu', id: task.id } : null
    state.popover = null; state.activityOpen = false; state.remindersOpen = false
    renderMenu(control)
  },
  fold: ({ task }) => { if (task) { state.expanded = toggled(state.expanded, task.id); publish() } },
  done: ({ task }) => { if (task) { void completeTodo(task, !task.done); closeTransientRow(); publish() } },
  archive: ({ task }) => { if (task) { closeTransientRow(); void saveChanges(taskIntent(task, { kind: 'archive', at: Date.now() }), 'Archived "{title}".', { title: titleOf(task) }); publish() } },
  restore: ({ task }) => { if (task) { closeTransientRow(); void saveChanges(taskIntent(task, { kind: 'restore' })); publish() } },
  'move-list': ({ task }) => { if (task) { state.row = { kind: 'move', id: task.id, destination: '' }; publish() } },
  'move-to': ({ task, value }) => {
    const list = state.prefs.lists.find(item => item.id === value)
    if (!task || task.archivedAt !== undefined || !list) return
    closeTransientRow(); void saveChanges(taskIntent(task, { kind: 'move', list: list.id }), 'Moved "{title}" to {name}.', { title: titleOf(task), name: list.title }); publish(); focusAction({ act: 'add-toggle' })
  },
  delete: ({ task }) => { if (task) { state.row = { kind: 'delete', id: task.id, before: task }; publish() } },
  'delete-yes': ({ control }) => {
    const confirmation = state.row
    if (confirmation?.kind !== 'delete' || confirmation.id !== control.dataset.id) return
    state.row = null; void saveChanges(taskIntent(confirmation.before, { kind: 'delete' }), 'Deleted "{title}".', { title: titleOf(confirmation.before) }); publish(); focusAction({ act: 'add-toggle' })
  },
  'clear-ask': () => { state.confirmClear = true; publish(); focusAction({ act: 'clear-no' }) },
  'clear-no': () => { state.confirmClear = false; publish(); focusAction({ act: 'clear-ask' }) },
  'clear-yes': () => {
    const tasks = shownTodos().filter(task => task.done)
    state.confirmClear = false
    void saveChanges(tasks.flatMap(task => taskIntent(task, { kind: 'delete' })), tasks.length === 1 ? 'Deleted {count} done to-do.' : 'Deleted {count} done to-dos.', { count: tasks.length })
    publish()
  },
  'archive-done': () => {
    const tasks = shownTodos().filter(task => task.done)
    const at = Date.now()
    void saveChanges(tasks.flatMap(task => taskIntent(task, { kind: 'archive', at })), tasks.length === 1 ? 'Archived {count} done to-do.' : 'Archived {count} done to-dos.', { count: tasks.length })
  },
  'move-up': ({ task }) => { if (task) nudgeFromGrip(task.id, 'up') },
  'move-down': ({ task }) => { if (task) nudgeFromGrip(task.id, 'down') },
  'review-accept': ({ control }) => { void reviewTodo(control, 'accept'); closeTransientRow(); publish() },
  'review-changes': ({ control }) => { void reviewTodo(control, 'changes_requested'); closeTransientRow(); publish() },
  jump: ({ task }) => { if (task) void openBoundWorkspace(task) },
  box: ({ task, control }) => { if (task) void saveChanges(taskIntent(task, { kind: 'check', index: Number(control.dataset.box) })) },
  link: ({ control }) => {
    const href = control.dataset.href
    if (href && orca.shell) void orca.shell.openExternal(href).catch(error => showToast('danger', 'Could not open the link: {error}', undefined, { error: report(error) }))
  },
}

const launchCommands: Record<string, Command> = {
  launch: ({ task }) => { if (task) void openLaunch(task) },
  'launch-preview': () => { void previewLaunch() },
  'launch-confirm': () => { void confirmLaunch() },
  'launch-recover': () => { void confirmLaunch(true) },
  'launch-location': ({ task }) => { if (task) void openLaunchLocation(task) },
}

const informationCommands: Record<string, Command> = {
  'retry-load': () => { void Promise.all([refreshTodos(), refreshPrefs()]) },
  'activity-toggle': () => { const open = session.center('activity'); publish(); focusAction({ act: 'activity-toggle' }); if (open) void loadActivity() },
  'activity-refresh': () => { void loadActivity() },
  'activity-more': () => { void loadActivity(true) },
  'reminders-toggle': () => { session.center('reminders'); publish(); focusAction({ act: 'reminders-toggle' }) },
  'reminder-snooze': ({ control }) => { void actOnReminder(control, 'snooze') },
  'reminder-dismiss': ({ control }) => { void actOnReminder(control, 'dismiss') },
  'reminder-view': ({ task }) => {
    if (!task || task.done || task.archivedAt !== undefined) return
    if (state.row?.kind === 'edit') return showToast('neutral', 'Save or cancel your edit first.')
    state.remindersOpen = false; session.screen('tasks'); state.row = null
    setPrefs({ list: task.list ?? DEFAULT_LIST, view: 'open', scope: 'all', hiddenProjects: [], hiddenPriorities: [], tags: [], due: 'any' }); setSearching(false)
    focusAction({ act: 'menu', id: task.id })
  },
  'targets-toggle': () => { state.targetsOpen = !state.targetsOpen; publish() },
  'targets-delete-ask': () => { state.confirmRemoved = state.todos.filter(task => !task.binding && task.removedTarget?.status === 'pending'); publish(); focusAction({ act: 'targets-delete-no' }) },
  'targets-delete-no': () => { state.confirmRemoved = null; publish(); focusAction({ act: 'targets-toggle' }) },
  'targets-delete-yes': () => { const confirmed = state.confirmRemoved; state.confirmRemoved = null; publish(); if (confirmed?.length) void deleteRemoved(confirmed) },
  'target-keep': ({ task }) => { if (task) void keepRemoved(task) },
  'target-delete': ({ task }) => { if (task && !task.binding && task.removedTarget?.status === 'pending') { state.confirmRemoved = [task]; publish() } },
  'target-edit': ({ task }) => {
    if (!task) return
    if (state.row?.kind === 'edit') return showToast('neutral', 'Save or cancel your edit first.')
    state.targetsOpen = false
    setPrefs({ list: task.list ?? DEFAULT_LIST, view: task.archivedAt === undefined ? 'all' : 'archived', scope: 'all', hiddenProjects: [], hiddenPriorities: [], tags: [], due: 'any' })
    if (!session.openEdit(task, 'repair-target')) return
    setSearching(false); focusField('project', 'edit')
  },
  'calendar-day': ({ value }) => { if (validDay(value)) selectCalendarDay(value, true) },
  'calendar-month': ({ value }) => {
    if (value !== '-1' && value !== '1') return
    selectCalendarDay(shiftMonth(state.calendar.day, Number(value)))
    focusAction({ act: 'calendar-month', value })
  },
  'calendar-today': () => { selectCalendarDay(today()); focusAction({ act: 'calendar-today' }) },
  'calendar-undated': () => { session.calendarDay(state.calendar.day, true); publish(); focusAction({ act: 'calendar-undated' }) },
  'review-refresh': () => { void loadReview() },
  'review-more': () => { state.review.limit += 50; publish() },
  'review-metric': ({ value }) => {
    const metric = value === 'overdue' ? value : REVIEW_METRICS.find(metric => metric === value)
    if (!metric) return
    state.review = { ...state.review, metric, limit: 50 }; publish(); focusAction({ act: 'review-metric', value: metric })
  },
  'review-export': ({ value }) => {
    const report = currentReview(state)
    if (!report || value !== 'md' && value !== 'json') return
    saveFile(`taskharbor-${report.period.mode}-${report.period.start}.${value}`, value === 'md' ? 'text/markdown' : 'application/json', value === 'md' ? reviewMarkdown(report, state.prefs.language) : JSON.stringify(report, null, 2))
  },
}

function saveFile(name: string, mimeType: string, data: string): void {
  savePanelFile({
    suggestedName: name,
    mimeType,
    data,
    files: orca.files,
    close: () => { state.popover = null; publish() },
    notify: (tone, text, values) => showToast(tone, text, undefined, values),
    formatError: report,
  })
}

const transferCommands: Record<string, Command> = {
  'export-markdown': () => saveFile(exportFileName(currentList(state.prefs).title), 'text/markdown', exportMarkdown(state.todos, currentList(state.prefs))),
  'export-json': () => { void prepareBackup() },
  'backup-rescue': () => { if (state.rescueBackup === 'available') void prepareBackup(true) },
  import: () => { state.popover = null; publish(); host.querySelector<HTMLInputElement>('#import-file')?.click() },
  'copy-inbox': () => { void copyInboxInstructions() },
  'backup-save': () => {
    if (!state.preparedBackup) return
    const name = state.rescueBackup === 'prepared' ? `taskharbor-rescue-${new Date().toISOString().slice(0, 10)}.json` : 'taskharbor-backup.json'
    saveFile(name, 'application/json', state.preparedBackup)
  },
  'backup-cancel': () => { state.preparedBackup = state.rescueBackup = undefined; publish(); focusAction({ act: 'export-json' }) },
  'rescue-confirm': () => settleRescue(true),
  'rescue-cancel': () => settleRescue(false),
  undo: ({ control }) => {
    const receipt = state.undoReceipts.find(item => item.token === control.dataset.value)
    if (!receipt) return
    notices.dismiss(); void undoTodos(receipt)
  },
  'toast-close': ({ control }) => control.dataset.value ? notices.dismissUndo(control.dataset.value) : notices.dismiss(),
}

const commands: Partial<Record<string, Command>> = { ...navigationCommands, ...formCommands, ...taskCommands, ...launchCommands, ...informationCommands, ...transferCommands }

function dispatch(act: string, control: HTMLElement): void {
  if (closed || !host.contains(control) || control.matches(':disabled')) return
  const task = todoOf(control.dataset.id)
  if (!allowsTaskAction(state, task, act)) return
  if (state.row?.kind === 'edit' && ['menu', 'edit', 'edit-deadline', 'move-list', 'delete'].includes(act)) {
    return showToast('neutral', 'Save or cancel your edit first.')
  }
  const value = control.dataset.value ?? ''
  const preference = preferenceChange(state, act, value)
  if (preference) {
    setPrefs(preference)
    if (act === 'tab') { closeTransientRow(); state.confirmClear = false; state.popover = null }
    if (act === 'sort') state.popover = null
    publish()
    if (act === 'sort') focusAction({ act: 'pick-sort-toggle' })
    return
  }
  commands[act]?.({ control, task, value, scope: control.dataset.scope ?? '' })
}

function outside(target: Element): void {
  const inside = (kind: keyof typeof protectedNodes) => [...protectedNodes[kind]].some(node => node.contains(target))
  let changed = false
  if ((state.activityOpen || state.remindersOpen) && !inside('center')) {
    state.activityOpen = false
    state.remindersOpen = false
    changed = true
  }
  if (!inside('menu')) {
    if (state.popover || state.row?.kind === 'menu') {
      state.popover = null
      if (state.row?.kind === 'menu') state.row = null
      changed = true
    }
  }
  if (changed) publish()
}

const inputContext: PanelInputContext = {
  state,
  host,
  formIn,
  changeForm,
  setPrefs,
  publish,
  loadReview,
  syncText,
  inputText: field => textCommands.input(field),
  renameValue: value => session.renameValue(value),
  grow,
}

// --- start ---------------------------------------------------------------------------------

function dismissRemoved(): void {
  state.confirmRemoved = null
  publish()
  focusAction({ act: 'targets-toggle' })
}

function dismissMenus(): void {
  state.popover = null
  if (state.row?.kind === 'menu') state.row = null
  publish()
  focusAction(menuOrigin)
}

function keyboard(event: KeyboardEvent): void {
  handlePanelKeyboard(event, {
    state,
    textCommands,
    menuOrigin: () => menuOrigin,
    focusAction,
    publish,
    selectCalendarDay,
    nudgeFromGrip,
    endRename,
    setSearching,
    closeCenters,
    dismissRemoved,
    dismissMenus,
    dismissRow,
    closeAddForm: () => closeForm('add'),
    dismissClear: () => { state.confirmClear = false; publish(); focusAction({ act: 'clear-ask' }) },
    submitForm,
  })
}

const events: PanelEvents = {
  protect: (kind, node) => {
    protectedNodes[kind].add(node)
    return () => { protectedNodes[kind].delete(node) }
  },
  action: (name, control) => { if (!closed) dispatch(name, control) },
  input: field => {
    if (closed) return
    if (field.dataset.input === 'quick-source') {
      session.quickSource(field.value)
      publish()
    } else handlePanelInput(field, inputContext)
  },
  key: event => { if (!closed) keyboard(event) },
  backdrop: outside,
  rename: endRename,
  edit: id => {
    const control = host.querySelector<HTMLElement>('.row[data-id="' + CSS.escape(id) + '"]')
    if (control) dispatch('edit', control)
  },
}
track(orca.storage.onDidChange(({ key }) => {
  if (closed) return
  if (key === 'launches') void loadLaunches()
  if (key === 'activity' && state.activityOpen) void loadActivity()
  if (key === REMINDED_KEY) void loadReminders()
  if (key === PREFS_KEY) void refreshPrefs()
  if (key === TODOS_KEY) void refreshTodos()
}))
track(orca.plugin.on('compose', () => { if (!closed) openComposer() }))
for (const event of ['workspace.created', 'workspace.removed'] as const) {
  track(orca.on(event, () => { if (!closed) void loadProjects() }))
}
track(orca.on('workspace.changed', ({ context }) => {
  if (closed) return
  const id = context?.workspaceId ?? null
  if (state.focusedWorkspaceId === id) return
  state.focusedWorkspaceId = id
  if (state.prefs.scope === 'current') publish()
}))
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !state.row && !state.popover) publish()
}, { signal: lifetime.signal })
publish()
const initialDraft = session.draftVersion()
let navigationQueue = Promise.resolve()
function takeNavigation(): Promise<void> {
  navigationQueue = navigationQueue.then(async () => {
    if (closed) return
    const { intent, token } = await orca.plugin.request('navigation.take')
    if (closed || !intent) return
    if (intent.screen === 'tasks' && state.prefs.due !== intent.scope) setPrefs({ due: intent.scope })
    navigateScreen(intent.screen)
    await orca.plugin.request('navigation.ack', { token })
  }).catch(error => showToast('danger', 'Could not load: {error}', undefined, { error: report(error) }))
  return navigationQueue
}
const ready = (async () => {
  const draft = orca.storage.get(DRAFT_KEY).then(value => {
    if (session.restoreDraft(initialDraft, parseDraft(value))) publish()
  })
  await Promise.all([refreshTodos(), refreshPrefs(), draft, loadProjects(), loadLaunches(), loadReminders()])
  if (closed) return
  const { pending } = await orca.plugin.request('compose.take')
  if (closed) return
  if (pending) openComposer()
  track(orca.plugin.on('navigation', () => { void takeNavigation() }))
  await takeNavigation()
})().catch(error => showToast('danger', 'Could not load: {error}', undefined, { error: report(error) }))
function dispose(): void {
  if (closed) return
  draftPersistence.stop()
  closed = true
  settleRescue(false)
  session.stop()
  notices.stop()
  latestTodoRead++; prefsRead++; latestDirectory++; latestLaunchRead++; reviewRevision++; latestReminders++
  clearTimeout(clockTimer)
  lifetime.abort()
  stopDrag()
  textCommands.dispose()
  const errors: unknown[] = []
  for (const subscription of subscriptions) {
    try { subscription.dispose() } catch (error) { errors.push(error) }
  }
  dom.dispose()
  if (errors.length) throw new AggregateError(errors, 'Could not detach all panel subscriptions')
}
return { ready, dispose }
}
