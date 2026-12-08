// TaskHarbor's workspace scope view, shared by the task and review screens.
import { escapeHtml as e } from '../core/task-text.ts'
import { projectKey, targetKey } from '../core/binding.ts'
import { translator } from '../core/i18n.ts'
import { scopeOptions } from './scope.ts'
import { icon } from './icons.ts'
import type { UiState } from './state.ts'
import { listTodos, taskQuery } from './task-query.ts'

export function scopeCascade(state: UiState, scopeChoices?: Map<string, string>): string {
  const t = translator(state.prefs.language)
  const scope = state.prefs.scope
  const choices = scopeChoices ?? scopeOptions(state.projects, listTodos(state), state.prefs.language)
  const open = state.popover === 'pick-scope'
  if (!choices.has(scope)) choices.set(scope, `${t('Not listed')} · ${scope}`)
  const label = choices.get(scope) ?? ''
  const item = (key: string, text: string) =>
    `<button class="menu-item check-item" type="button" role="menuitemradio" tabindex="-1" aria-checked="${key === scope}" data-act="pick-scope" data-value="${e(key)}"><span class="tick">${key === scope ? icon('check') : ''}</span><span class="grow truncate">${e(text)}</span></button>`
  const menu: string[] = []
  for (const key of ['all', 'current', 'unbound']) {
    if (choices.has(key)) menu.push(item(key, choices.get(key) ?? ''))
  }
  // Group project workspaces under their project: project row first, then its workspaces.
  const projects = state.projects.filter(p => choices.has(projectKey(p.hostId, p.id)))
  if (projects.length > 0) {
    menu.push('<div class="menu-rule"></div>')
    for (const p of projects) {
      const pKey = projectKey(p.hostId, p.id)
      if (choices.has(pKey)) menu.push(item(pKey, choices.get(pKey) ?? ''))
      for (const w of p.workspaces) {
        const wKey = targetKey(p.hostId, p.id, w.id)
        if (choices.has(wKey)) menu.push(item(wKey, choices.get(wKey) ?? ''))
      }
    }
  }
  // Bindings whose project is gone (or text labels) keep their own group.
  const known = new Set([...projects.flatMap(p => [projectKey(p.hostId, p.id), ...p.workspaces.map(w => targetKey(p.hostId, p.id, w.id))]), 'all', 'current', 'unbound'])
  const extra = [...choices.keys()].filter(key => !known.has(key))
  if (extra.length > 0) {
    menu.push('<div class="menu-rule"></div>')
    for (const key of extra) menu.push(item(key, choices.get(key) ?? ''))
  }
  return `<div class="scope-bar anchor picker-anchor">
    <label class="form-field"><span class="field-label">${t('Scope')}</span>
      <button class="field picker-trigger" type="button" data-act="pick-scope-toggle" aria-haspopup="menu" aria-expanded="${open}" aria-label="${e(`${t('Workspace scope')}: ${label}`)}"><span class="grow scope-value">${e(label)}</span>${icon('chevron')}</button>
    </label>
    ${taskQuery(state).filtered || state.search ? `<button class="text-button" type="button" data-act="clear-filters">${t('Clear filters')}</button>` : ''}
    ${open ? `<div class="popover picker-popover" role="menu" aria-label="${e(t('Workspace scope'))}">${menu.join('')}</div>` : ''}
  </div>`
}
