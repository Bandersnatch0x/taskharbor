/** @jsxImportSource react */
import { Action, Markup } from './panel-events.tsx'
import { Glyph, Menu, Tool } from './panel-primitives.tsx'
import { Choice } from './panel-menus.tsx'
import { isDueSoon, localMinute, offsetLabel } from '../core/deadline.ts'
import { titleOf } from '../core/task-presentation.ts'
import { effectiveLanguage, translator } from '../core/i18n.ts'
import { reminderItems, SNOOZE_DELAYS, type ReminderEntry } from '../core/reminders.ts'
import { targetAttention } from './attention.ts'
import { scopeCascade } from './scope-markup.ts'
import { showsTaskFilters, SORT_LABELS, SORTS, taskDataReady, type UiState, type View } from './state.ts'
import { countsOf, scopedTodos, visibleTodos } from './task-query.ts'
import { duplicateTodoGroups } from '../core/rescue-backup.ts'


function ActivityCenter({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  const locale = effectiveLanguage(state.prefs.language, typeof navigator === 'undefined' ? 'en' : navigator.language)
  const groups = new Map(state.activityOpen ? duplicateTodoGroups(state.todos).map(({ id }) => [id, 0]) : [])
  for (const result of state.launches) {
    const count = groups.get(result.todoId)
    if (count !== undefined) groups.set(result.todoId, count + 1)
  }
  return <>{state.transfer ? <div role="status">{t(state.transfer.kind === 'backup' ? 'Preparing backup' : 'Importing')}… {state.transfer.total ? Math.floor(100 * state.transfer.processed / state.transfer.total) : 0}%</div>
    : state.rescueBackup === 'available' ? <div role="status">{t('Duplicate legacy IDs prevented a full backup.')}
      <p>{t('The rescue file contains full prompts and paths. Restore requires an empty ledger and has no in-app undo.')}</p>
      <Action className="text-button" act="backup-rescue">{t('Save rescue backup')}</Action><Action className="text-button" act="backup-cancel">{t('Cancel')}</Action></div>
    : state.preparedBackup && <div role="status">{t(state.rescueBackup === 'prepared' ? 'Rescue backup ready. Keep this file for recovery.' : 'Backup snapshot ready: to-dos, lists, activity and launch history.')}
      <Action className="text-button" act="backup-save">{t(state.rescueBackup === 'prepared' ? 'Save prepared rescue file' : 'Save prepared backup')}</Action><Action className="text-button" act="backup-cancel">{t('Cancel')}</Action></div>}
    <section className="activity-center" aria-label={t('Activity history')}>
      <Action className="text-button" act="activity-toggle" aria-controls="activity-popover" aria-haspopup="dialog" aria-expanded={state.activityOpen}>{t('Activity history')}</Action>
      {state.activityOpen && <div className="center-popover" id="activity-popover" popover="manual" role="dialog" aria-label={t('Activity history')}>
        <div className="center-heading"><strong>{t('Activity history')}</strong><span className="grow" /><Tool act="activity-refresh" name="refresh" label={t('Refresh')} disabled={state.activityBusy} /><Tool act="activity-toggle" name="close" label={t('Close')} /></div>
        {groups.size > 0 && <ul aria-label={t('Duplicate legacy IDs')}>{[...groups].map(([id, count]) =>
          <li key={id}>{t('Legacy ID {id} · {count} launch records', { id, count })}</li>)}</ul>}
        <ul>{state.activity.items.length ? state.activity.items.map(event => <li key={event.id}><strong>{event.title}</strong><div>{t(event.kind.replaceAll('_', ' '))} · {t(event.actor)} · {new Date(event.at).toLocaleString(locale)}</div>
          {groups.has(event.todoId) && <div>{t('Legacy ID group {id}', { id: event.todoId })}</div>}
          <div>{state.prefs.lists.find(list => list.id === event.list)?.title ?? event.list}{event.binding && ` · ${event.binding.projectName} · ${event.binding.hostId}`}</div>{event.detail && <div>{event.detail}</div>}</li>) : <li>{t('No activity recorded yet.')}</li>}</ul>
        {state.activity.next && <Action className="text-button" act="activity-more" disabled={state.activityBusy}>{t('Older activity')}</Action>}{state.activityBusy && <div role="status">{t('Loading activity…')}</div>}
      </div>}
    </section></>
}

function ReminderCenter({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  const ready = taskDataReady(state)
  const items = reminderItems(state.todos, state.reminders)
  const message = (entry: ReminderEntry) => {
    if (entry.state === 'snoozed') return t('Snoozed until {time}', { time: `${localMinute(entry.at).replace('T', ' ')} · ${offsetLabel(entry.at)}` })
    if (entry.state === 'quiet') return t('Desktop notification skipped during quiet hours')
    if (entry.state === 'undelivered') return t('Desktop notification not delivered')
    if (entry.state === 'unknown') return t('Desktop delivery not confirmed')
    return t('Desktop notification delivered')
  }
  return <section className="reminder-center" aria-label={t('Reminders')}>
    <Action className="text-button" act="reminders-toggle" aria-controls="reminders-popover" aria-haspopup="dialog" aria-expanded={state.remindersOpen} disabled={!ready}>{t('Reminders')}{ready && ` (${items.length})`}</Action>
    {ready && state.remindersOpen && <div className="center-popover" id="reminders-popover" popover="manual" role="dialog" aria-label={t('Reminders')}>
      <div className="center-heading"><strong>{t('Reminders')}</strong><span className="grow" /><Tool act="reminders-toggle" name="close" label={t('Close')} /></div>
      <ul>{items.length ? items.map(({ entry, todo }) => {
        const attrs = { task: entry.id, 'data-version': entry.version, 'data-at': entry.at }
        return <li key={`${entry.id}:${entry.version}`}><strong>{titleOf(todo)}</strong><div>{message(entry)}</div><div className="reminder-actions">
          <Action className="text-button" act="reminder-view" {...attrs}>{t('View to-do')}</Action>
          {entry.state !== 'snoozed' && SNOOZE_DELAYS.map(delay => <Action key={delay} className="text-button" act="reminder-snooze" {...attrs} value={String(delay)} title={delay === 'tomorrow' ? t('At the same local time') : undefined}>{delay === 'tomorrow' ? t('Snooze until tomorrow') : t('Snooze {count} min', { count: delay })}</Action>)}
          <Action className="text-button" act="reminder-dismiss" {...attrs}>{t('Dismiss')}</Action>
        </div></li>
      }) : <li>{t('No reminders to handle.')}</li>}</ul>
    </div>}
  </section>
}

function CompletedActions({ state, tasks }: { state: UiState; tasks: ReturnType<typeof visibleTodos> }) {
  const t = translator(state.prefs.language)
  if (state.prefs.view === 'archived' || !tasks.length) return null
  return <section className="completed-operations" aria-label={t('Done')}>
    <details className="bulk-preview"><summary>{t('Done')} · {tasks.length}</summary><ol>{tasks.map((task, index) => <li key={task.id + ':' + index}>{titleOf(task)}</li>)}</ol></details>
    <div className="bulk-tools"><Action className="text-button" act="archive-done" disabled={state.confirmClear} title={t('Put the done to-dos listed here away')}>{t('Archive done')}</Action>
      <Action className="text-button" act="clear-ask" disabled={state.confirmClear}>{t('Clear done')}</Action></div>
    {state.confirmClear && <div className="bulk-decision" role="group" aria-label={t('Delete {count} done?', { count: tasks.length })}>
      <p>{t('Delete {count} done?', { count: tasks.length })}</p><Action className="button danger" act="clear-yes">{t('Delete')}</Action><Action className="button ghost" act="clear-no">{t('Keep')}</Action></div>}
  </section>
}

export function Summary({ state, now }: { state: UiState; now: number }) {
  const t = translator(state.prefs.language)
  const ready = taskDataReady(state)
  const taskFilters = showsTaskFilters(state.screen)
  const shown = taskFilters ? visibleTodos(state, now) : []
  const scoped = taskFilters ? scopedTodos(state) : []
  const counts = countsOf(scoped, now)
  const due = scoped.filter(todo => !todo.done && todo.archivedAt === undefined && isDueSoon(todo, now))
  const views: { value: View; label: string; count: number }[] = [
    { value: 'open', label: 'Open', count: counts.open }, { value: 'done', label: 'Done', count: counts.done },
    { value: 'all', label: 'All', count: counts.open + counts.done }, { value: 'archived', label: 'Archived', count: counts.archived }
  ]
  const attention = !ready || state.screen === 'review' ? '' : targetAttention(state)
  return <><div className="ledger-centers"><ActivityCenter state={state} />{attention && <Markup html={attention} />}{state.screen !== 'review' && <ReminderCenter state={state} />}</div>
    {taskFilters && <>{ready && due.length > 0 && <div className="due-soon-notice" role="status">{effectiveLanguage(state.prefs.language, typeof document === 'undefined' ? 'en' : navigator.language) === 'en' ? due.length + (due.length === 1 ? ' to-do due soon' : ' to-dos due soon') : t('{count} to-do(s) due soon', { count: due.length })} · {titleOf(due[0])}</div>}
      <section className="task-filters"><Markup html={scopeCascade(state)} /><div className="projection-controls"><div className="status-tabs" role="group" aria-label={t('Task status')}>
        {views.map(view => <Action key={view.value} className="text-button status-tab" act="tab" value={view.value} aria-pressed={view.value === state.prefs.view}>{t(view.label)}{ready && <span className="count">{view.value === state.prefs.view ? shown.length : view.count}</span>}</Action>)}
      </div><div className="order-picker anchor picker-anchor"><span className="field-label">{t('Sort')}</span>
        <Action className="field picker-trigger" act="pick-sort-toggle" popup="menu" aria-label={`${t('Sort')}: ${t(SORT_LABELS[state.prefs.sort])}`} aria-haspopup="menu" aria-expanded={state.popover === 'pick-sort'}>
          <span className="grow scope-value">{t(SORT_LABELS[state.prefs.sort])}</span><Glyph name="chevron" /></Action>
        {state.popover === 'pick-sort' && <Menu className="picker-popover" label={t('Sort')}>
          {SORTS.map(sort => <Choice key={sort} act="sort" value={sort} text={t(SORT_LABELS[sort])} checked={sort === state.prefs.sort} tabIndex={-1} radio />)}</Menu>}
      </div></div>
      {ready && <CompletedActions state={state} tasks={shown.filter(task => task.done)} />}</section></>}
  </>
}
