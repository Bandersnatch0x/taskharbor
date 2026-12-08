/** @jsxImportSource react */
import type { ReactNode } from 'react'
import { Action, usePanelEvents } from './panel-events.tsx'
import { Glyph, Menu, Rule } from './panel-primitives.tsx'
import type { IconName } from './icons.ts'
import { PRIORITY_LABELS } from '../core/todos.ts'
import { DEFAULT_LIST, PRIORITIES } from '../core/types.ts'
import { translator } from '../core/i18n.ts'
import { currentList, DUE_FILTERS, DUE_FILTER_LABELS, NO_PROJECT, taskDataReady, type UiState } from './state.ts'
import { taskQuery } from './task-query.ts'

export function Choice({ act, value, text, checked, radio = false, lead, count, scope, task, disabled, tabIndex }: {
  act: string; value: string; text: string; checked: boolean; radio?: boolean; lead?: ReactNode; count?: number
  scope?: string; task?: string; disabled?: boolean; tabIndex?: number
}) {
  return <Action className="menu-item check-item" role={radio ? 'menuitemradio' : 'menuitemcheckbox'}
    aria-checked={checked} act={act} value={value} scope={scope} task={task} disabled={disabled} tabIndex={tabIndex}><span className="tick">{checked && <Glyph name="check" />}</span>
    {lead}<span className="grow truncate">{text}</span>{count !== undefined && <span className="count">{count}</span>}</Action>
}
export function FilterMenu({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  const events = usePanelEvents()
  const query = taskQuery(state)
  const groups = [
    { id: 'projects', action: 'filter-project', title: 'Projects', items: query.projects.map(value => ({ value, label: value === NO_PROJECT ? t('No project') : value, checked: !state.prefs.hiddenProjects.includes(value) })) },
    { id: 'priorities', action: 'filter-priority', title: 'Priority', items: PRIORITIES.map(value => ({ value, label: t(PRIORITY_LABELS[value]), checked: !state.prefs.hiddenPriorities.includes(value) })) },
    { id: 'tags', action: 'filter-tag', title: 'Tags', items: query.tags.map(value => ({ value, label: '#' + value, checked: state.prefs.tags.some(tag => tag.toLowerCase() === value.toLowerCase()) })) }
  ]
  return <Menu className="filter-popover" role="dialog" label={t('Filter')}>
    <div className="facet-overview" role="status">{t(query.filtered ? 'Filter (active)' : 'All')}</div>
    <div className="facet-workbench">{groups.filter(group => group.items.length).map(group => <fieldset key={group.id}>
      <legend>{t(group.title)}</legend><div className="facet-choices">{group.items.map(item => <label key={item.value}>
        <input type="checkbox" data-act={group.action} data-value={item.value} checked={item.checked}
          onChange={event => events?.action(group.action, event.currentTarget)} /><span>{item.label}</span></label>)}</div>
      <div className="facet-tools">{group.id !== 'tags' && <Action className="text-button" act="filter-all" value={group.id} disabled={group.items.every(item => item.checked)}>{t('Select all')}</Action>}
        <Action className="text-button" act={group.id === 'tags' ? 'filter-tags-clear' : 'filter-none'} value={group.id}
          disabled={group.id === 'tags' ? !state.prefs.tags.length : group.items.every(item => !item.checked)}>{t('Clear')}</Action></div>
    </fieldset>)}<fieldset><legend>{t('Due')}</legend><div className="facet-choices">{DUE_FILTERS.map(value => <label key={value}>
      <input type="radio" name="due-filter" data-act="filter-due" data-value={value} checked={value === state.prefs.due}
        onChange={event => events?.action('filter-due', event.currentTarget)} /><span>{t(DUE_FILTER_LABELS[value])}</span></label>)}</div></fieldset></div>
  </Menu>
}

export function SettingsMenu({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  return <Menu className="settings-popover"><div className="menu-head"><span className="menu-title">{t('Language')}</span></div>
    {[['auto', t('System')], ['zh-CN', '中文'], ['en', 'English']].map(([value, label]) => <Choice key={value} act="settings-language" value={value} text={label} checked={state.prefs.language === value} radio />)}
  </Menu>
}

export function ListsMenu({ state }: { state: UiState }) {
  const t = translator(state.prefs.language)
  const selected = currentList(state.prefs)
  const counts = new Map<string, number>()
  for (const task of state.todos) {
    if (!task.done && task.archivedAt === undefined) {
      const id = task.list ?? DEFAULT_LIST
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
  }
  const entries: { action: string; name: IconName; label: string }[] = [
    { action: 'list-new', name: 'plus', label: 'New list' },
    { action: 'title-edit', name: 'edit', label: 'Rename this list' },
  ]
  return <Menu className="lists-popover"><div className="menu-head"><span className="menu-title">{t('Lists')}</span></div>
    {state.prefs.lists.map(item => <Choice key={item.id} act="list-pick" value={item.id} text={item.title} checked={selected.id === item.id} radio count={taskDataReady(state) ? counts.get(item.id) ?? 0 : undefined} />)}
    <Rule />{entries.map(item => <Action key={item.action} className="menu-item" role="menuitem" act={item.action}><Glyph name={item.name} className="lead" /><span className="grow">{t(item.label)}</span></Action>)}
    {selected.id !== DEFAULT_LIST && <><Rule />{state.confirmList ? <div className="menu-confirm"><span className="grow">{t('Delete "{title}" and its {count} to-do(s), including completed and archived?', { title: state.confirmList.title, count: state.confirmList.todos.length })}</span>
      <Action className="text-button" act="list-delete-no">{t('Keep')}</Action><Action className="text-button danger" act="list-delete-yes">{t('Delete')}</Action></div>
      : <Action className="menu-item danger" role="menuitem" act="list-delete"><Glyph name="trash" className="lead" /><span className="grow">{t('Delete this list')}</span></Action>}</>}
  </Menu>
}
