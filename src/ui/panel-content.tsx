/** @jsxImportSource react */
import { useEffect, useState } from 'react'
import { Action, Markup, usePanelEvents } from './panel-events.tsx'
import { Glyph, Tool } from './panel-primitives.tsx'
import { Picker } from './panel-picker.tsx'
import { deadlineStatus } from '../core/deadline.ts'
import { translator } from '../core/i18n.ts'
import { groupLabel, groupTodos } from './scope.ts'
import { calendarParts } from './calendar.ts'
import { reportScopes, reviewContent } from './review.ts'
import { scopeCascade } from './scope-markup.ts'
import { taskDataReady, type UiState } from './state.ts'
import type { Todo } from '../core/types.ts'
import { emptyTaskReason, visibleTodos, type EmptyTaskReason } from './task-query.ts'
import { TaskCard } from './task-card.tsx'

function EmptyTasks({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  const reason = emptyTaskReason(state)
  const messages: Record<EmptyTaskReason, { title: string; detail: string }> = {
    'review-queue-empty': { title: 'No tasks pending review', detail: '' },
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
  return <section className="empty" data-empty-reason={reason}><h3 className="empty-title">{t(message.title)}</h3>{message.detail && <p className="empty-detail">{t(message.detail)}</p>}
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
  if (state.prefs.sort === 'manual' || state.screen === 'calendar' || state.screen === 'review-queue') return rows(tasks)
  return <>{[...groupTodos(tasks)].map(([scope, items]) => {
    const counts = { overdue: 0, today: 0 }
    for (const task of items) {
      if (task.done || task.archivedAt !== undefined) continue
      const status = deadlineStatus(task, now)
      if (status === 'overdue' || status === 'today') counts[status]++
    }
    return <section key={scope} className="workspace-group"><div className="group-heading"><h3>{groupLabel(state.projects, items[0].binding, state.prefs.language)}</h3>{(['overdue', 'today'] as const).map(status => {
      const count = counts[status]
      return count ? <Action key={status} className="text-button" act="group-due" scope={scope} value={status}>{t(status === 'today' ? '{count} due today' : '{count} overdue', { count })}</Action> : null
    })}</div>{rows(items)}</section>
  })}</>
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
  return <section className="review-panel" aria-label={t('Review')}><div className="review-toolbar">
    <Picker state={state} field="review-mode" label={t('Review period')} value={state.review.mode}
      options={[{ value: 'day', label: t('Daily review') }, { value: 'week', label: t('Weekly review') }]} />
    <label className="form-field"><span className="field-label">{t('Reference date')}</span><input className="field" type="date" data-input="review-day" aria-label={t('Reference date')} value={state.review.day} onChange={event => events?.input(event.currentTarget)} /></label>
    <Markup className="review-scope" html={scopeCascade(state, reportScopes(state))} /></div><Markup className="review-body" html={reviewContent(state)} /></section>
}

function CalendarContent({ state, now }: { state: UiState; now: number }) {
  const parts = calendarParts(state, now)
  return <section className="calendar-screen calendar-drawer"><div className="calendar-layout"><Markup html={parts.panel} />
    <section className="calendar-agenda" aria-label={translator(state.prefs.language)('Date tasks')}><Markup html={parts.agendaHeader} /><TaskList state={state} now={now} /></section></div></section>
}

function UndoCountdown({ expiresAt, language }: { expiresAt: number; language: UiState['prefs']['language'] }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [expiresAt])
  const seconds = Math.max(0, Math.ceil((expiresAt - now) / 1000))
  return <small className="toast-duration" aria-live="off" title={translator(language)('Undo window: {seconds}s', { seconds })}>{seconds}s</small>
}

export function Notice({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  const undos = state.undoReceipts
  const toast = state.toast
  const plainToast = toast && (!toast.undoToken || (toast.tone === 'danger' && !undos.some(undo => undo.token === toast.undoToken)))
  const descriptions = undos.map(undo => t(undo.text, undo.values))
  return <>{plainToast && <div className={`toast ${toast.tone}`} role="status"><span className="grow">{t(toast.text, toast.values)}</span><Tool act="toast-close" name="close" label={t('Dismiss')} /></div>}{undos.map((undo, index) => {
    const description = descriptions[index]
    const repeated = descriptions.some((other, position) => position !== index && other === description)
    const action = repeated ? t('{action} (operation {position})', { action: description, position: index + 1 }) : description
    return <div className={`toast ${undo.tone}`} role="status" key={undo.token}>
      <span className="grow">{description}</span><Action className="text-button toast-undo" act="undo" value={undo.token} aria-label={t('Undo: {action}', { action })} disabled={state.undoPending.includes(undo.token)}>{t('Undo')}</Action>
      <UndoCountdown expiresAt={undo.expiresAt} language={state.prefs.language} /><Action className="icon-button" act="toast-close" value={undo.token} title={t('Dismiss')} aria-label={`${t('Dismiss')}: ${action}`}><Glyph name="close" /></Action>
    </div>
  })}</>
}
