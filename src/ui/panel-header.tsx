/** @jsxImportSource react */
import { useLayoutEffect, useRef } from 'react'
import { Action, usePanelEvents } from './panel-events.tsx'
import { Glyph, Tool } from './panel-primitives.tsx'
import { FilterMenu, ListsMenu, SettingsMenu } from './panel-menus.tsx'
import { translator } from '../core/i18n.ts'
import { currentList, MAX_TITLE_LENGTH, taskDataReady, type UiState } from './state.ts'
import { countsOf, scopedTodos, taskQuery } from './task-query.ts'

function RenameField({ title, label }: { title: string; label: string }) {
  const events = usePanelEvents()
  const ref = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => { ref.current?.focus(); ref.current?.select() }, [])
  return <input ref={ref} className="title-input" data-input="title" maxLength={MAX_TITLE_LENGTH} aria-label={label}
    defaultValue={title} autoComplete="off" spellCheck={false} onInput={event => events?.input(event.currentTarget)} onBlur={() => events?.rename(true)} />
}

export function Navigation({ state, now }: { state: UiState; now: number }) {
  const t = translator(state.prefs.language)
  const ready = taskDataReady(state)
  const taskFilters = state.screen === 'tasks' || state.screen === 'calendar'
  const loadFailed = state.todoLoad.status === 'error' || state.prefsLoad.status === 'error'
  const counts = ready ? countsOf(scopedTodos(state), now) : { open: 0, done: 0, archived: 0, urgent: 0, overdue: 0, dueSoon: 0 }
  const title = currentList(state.prefs).title
  const badges = [<span key="open">{ready ? t('{count} open', { count: counts.open }) : t(loadFailed ? 'Task counts unavailable' : 'Loading…')}</span>]
  for (const [count, key, cls] of [[counts.urgent, '{count} urgent', ''], [counts.overdue, '{count} overdue', 'overdue'], [counts.dueSoon, '{count} due soon', '']] as const) {
    if (count) badges.push(<span key={key} className={cls || undefined}>{t(key, { count })}</span>)
  }
  return <><nav className="screen-nav" aria-label={t('Views')}>
    {([['tasks', 'Tasks'], ['review-queue', 'Pending review'], ['review', 'Review']] as const).map(([value, label]) => <Action key={value} className="text-button" act="screen" value={value} aria-pressed={value === 'tasks' ? taskFilters : state.screen === value}>{t(label)}</Action>)}
    <Action className="text-button screen-calendar" act="calendar-toggle" aria-pressed={state.calendarOpen || state.screen === 'calendar'}><Glyph name="calendar" />{t('Calendar')}</Action>
    <div className="anchor nav-anchor"><Tool act="settings-toggle" popup="menu" name="gear" label={t('Settings')} aria-haspopup="menu" aria-expanded={state.popover === 'settings'} />{state.popover === 'settings' && <SettingsMenu state={state} />}</div>
  </nav><div className="list-toolbar"><section className="list-workspace" aria-label={t('Tasks')}><header className="list-identity">
    <div className="anchor"><Action className="list-picker" act="lists-toggle" popup="menu" aria-expanded={state.popover === 'lists'} aria-haspopup="menu" title={t('Lists')}><strong>{title}</strong><Glyph name="list" /></Action>
      {state.popover === 'lists' && <ListsMenu state={state} />}</div>
    <Action className="text-button" act="title-edit" aria-label={t('Rename the list, now "{title}"', { title })}><Glyph name="edit" />{t('Rename')}</Action>
    </header>{state.renaming && <label className="rename-session">{t('List name')}<RenameField title={title} label={t('List name')} /></label>}
    <div className="ledger-metrics" role="group" aria-label={t('Task counts')}>{badges}</div><div className="task-entry-toolbar">
    <Action className="button primary add-task" act="add-toggle" aria-label={t(state.adding ? 'Close' : 'New to-do')}><Glyph name={state.adding ? 'close' : 'plus'} /><span>{t(state.adding ? 'Close' : 'Add task')}</span></Action><span className="grow" />
    {taskFilters && <><Tool act="search-toggle" name="search" label={t(state.searching ? 'Close search' : 'Search')} aria-expanded={state.searching} />
      <div className="anchor"><Tool act="filter-toggle" popup="menu" name="filter" label={t(taskQuery(state).filtered ? 'Filter (active)' : 'Filter')} aria-expanded={state.popover === 'filter'} aria-haspopup="dialog" data-on={taskQuery(state).filtered ? 'true' : undefined} />{state.popover === 'filter' && <FilterMenu state={state} />}</div></>}
    </div></section><nav className="utility-bar" aria-label={t('Lists, export and import')}><div className="anchor"><Action className="text-button" act="lists-manage" popup="menu" aria-haspopup="menu" aria-expanded={state.popover === 'lists-manage'}><Glyph name="list" />{t('Lists')}</Action>{state.popover === 'lists-manage' && <ListsMenu state={state} />}</div>
    <Action className="text-button" act="import" disabled={!!state.transfer}><Glyph name="upload" />{t('Import')}</Action>
    <Action className="text-button" act="export-json" disabled={!!state.transfer || !!state.preparedBackup}><Glyph name="download" />{t('Backup')}</Action>
    <Action className="text-button" act="export-markdown" title={t('Export as Markdown')}>{t('Markdown')}</Action>
    <Action className="text-button" act="copy-inbox" title={t('Copy instructions for agents')}>{t('Agent inbox')}</Action></nav></div></>
}
