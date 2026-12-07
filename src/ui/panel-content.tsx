/** @jsxImportSource react */
import { Action, Markup, usePanelEvents } from './panel-events.tsx'
import { Tool } from './panel-primitives.tsx'
import { deadlineStatus } from '../core/deadline.ts'
import { translator } from '../core/i18n.ts'
import { groupLabel, groupTodos } from './scope.ts'
import { calendarParts } from './calendar.ts'
import { reportScopes, reviewParts } from './review.ts'
import { scopeCascade } from './scope-markup.ts'
import { taskDataReady, UNDO_NOTICE_MS, type UiState } from './state.ts'
import type { Todo } from '../core/types.ts'
import { emptyTaskReason, visibleTodos, type EmptyTaskReason } from './task-query.ts'
import { TaskCard } from './task-card.tsx'

function EmptyTasks({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  const reason = emptyTaskReason(state)
  const messages: Record<EmptyTaskReason, { title: string; detail: string }> = {
    'workspace-unverified': { title: 'Workspace unavailable', detail: 'Orca cannot verify the current workspace. Choose a workspace or clear the scope.' },
    'scope-empty': { title: 'No tasks in this workspace', detail: 'Choose another workspace or show all tasks.' },
    'date-empty': { title: 'No scheduled work', detail: 'No tasks on this date match the current filters.' },
    'undated-empty': { title: 'No unscheduled work', detail: 'No undated tasks match the current filters.' },
    'list-empty': { title: 'Start your task ledger', detail: 'Capture a task here, then choose where and when to work on it.' },
    'open-empty': { title: 'Your queue is clear', detail: 'Completed work remains available in Done.' },
    'done-empty': { title: 'Completed work will appear here', detail: 'Finish a task from Open to record the result.' },
    'archive-empty': { title: 'No records in the archive', detail: 'Archived tasks stay here until you restore or delete them.' },
    filtered: { title: 'Nothing in this selection', detail: 'Change the filters or search to see more tasks.' },
  }
  const message = messages[reason]
  return <section className="empty" data-empty-reason={reason}><h3 className="empty-title">{t(message.title)}</h3><p className="empty-detail">{t(message.detail)}</p>
    {reason === 'list-empty' && <Action className="button" act="add-toggle">{t('Add task')}</Action>}</section>
}

export function TaskList({ state, now }: { state: UiState; now: number }) {
  const t = translator(state.prefs.language)
  const tasks = visibleTodos(state, now)
  const rows = (items: Todo[]) => {
    const occurrences = new Map<string, number>()
    return <ul className="rows">{items.map(task => {
      const occurrence = occurrences.get(task.id) ?? 0
      occurrences.set(task.id, occurrence + 1)
      return <TaskCard key={`${task.id}:${occurrence}`} state={state} task={task} now={now} />
    })}</ul>
  }
  if (!tasks.length) return <EmptyTasks state={state} />
  if (state.prefs.sort === 'manual' || state.screen === 'calendar') return rows(tasks)
  return <>{[...groupTodos(tasks)].map(([scope, items]) => <section key={scope} className="workspace-group"><div className="group-heading"><h3>{groupLabel(state.projects, items[0].binding, state.prefs.language)}</h3>{(['overdue', 'today'] as const).map(status => {
    const count = items.filter(task => !task.done && task.archivedAt === undefined && deadlineStatus(task, now) === status).length
    return <Action key={status} className="text-button" act="group-due" scope={scope} value={status} disabled={!count}>{t(status === 'today' ? '{count} due today' : '{count} overdue', { count })}</Action>
  })}</div>{rows(items)}</section>)}</>
}

// Calendar content stays behind a bounded markup boundary; React owns the shared task list.
export function Content({ state, now }: { state: UiState; now: number }) {
  if (state.screen === 'review') return <ReviewContent state={state} />
  if (state.screen !== 'calendar') return <TaskList state={state} now={now} />
  return <CalendarContent state={state} now={now} />
}

export function LoadState({ state }: { state: UiState }) {
  if (taskDataReady(state)) return null
  const t = translator(state.prefs.language)
  const errors: { label: string; message: string }[] = []
  if (state.todoLoad.status === 'error') errors.push({ label: t('Task ledger'), message: state.todoLoad.message })
  if (state.prefsLoad.status === 'error') errors.push({ label: t('Preferences'), message: state.prefsLoad.message })
  if (errors.length) return <section className="empty load-state" role="alert"><h3 className="empty-title">{errors.length === 2 ? t('Could not load task data') : t(errors[0].label === t('Task ledger') ? 'Could not load task ledger' : 'Could not load preferences')}</h3>
    {errors.map(error => <p className="empty-detail" key={error.label}><strong>{error.label}: </strong>{error.message}</p>)}
    <Action className="button" act="retry-load">{t('Retry')}</Action></section>
  return <section className="empty load-state" role="status"><h3 className="empty-title">{t('Loading your task ledger…')}</h3></section>
}

function ReviewContent({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  const events = usePanelEvents()
  const parts = reviewParts(state)
  return <section className="review-panel" aria-label={t('Review')}><div className="review-toolbar"><label>{t('Review period')}
    <select className="field" data-input="review-mode" aria-label={t('Review period')} value={state.review.mode} onChange={event => events?.input(event.currentTarget)}>
      <option value="day">{t('Daily review')}</option><option value="week">{t('Weekly review')}</option></select></label>
    <label>{t('Reference date')}<input className="field" type="date" data-input="review-day" aria-label={t('Reference date')} value={state.review.day} onChange={event => events?.input(event.currentTarget)} /></label>
    <Markup className="review-scope" html={scopeCascade(state, reportScopes(state))} /></div><Markup className="review-body" html={parts.content} /></section>
}

function CalendarContent({ state, now }: { state: UiState; now: number }) {
  const parts = calendarParts(state, now)
  return <section className="calendar-screen calendar-drawer"><div className="calendar-layout"><Markup html={parts.panel} />
    <section className="calendar-agenda" aria-label={translator(state.prefs.language)('Date tasks')}><Markup html={parts.agendaHeader} /><TaskList state={state} now={now} /></section></div></section>
}

export function Notice({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  const undos = state.undoReceipts
  if (!state.toast && !undos.length) return null
  const tone = state.toast?.tone ?? 'neutral'
  const descriptions = undos.map(undo => t(undo.text, undo.values))
  return <div className={`toast ${tone}`} role="status">{state.toast && <span className="grow">{t(state.toast.text, state.toast.values)}</span>}{undos.map((undo, index) => {
    const description = descriptions[index]
    const repeated = descriptions.some((other, position) => position !== index && other === description)
    const action = repeated ? t('{action} (operation {position})', { action: description, position: index + 1 }) : description
    return <span className="toast-actions" key={undo.token}><span>{action}</span><Action className="text-button toast-undo" act="undo" value={undo.token} aria-label={t('Undo: {action}', { action })} disabled={state.undoPending.includes(undo.token)}>{t('Undo')}</Action><small className="toast-duration">{t('Undo window: {seconds}s', { seconds: UNDO_NOTICE_MS / 1000 })}</small></span>
  })}{state.toast && <Tool act="toast-close" name="close" label={t('Dismiss')} />}</div>
}
