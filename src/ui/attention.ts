import { escapeHtml as e } from '../core/task-text.ts'
import { listOf } from '../core/todos.ts'
import { titleOf } from '../core/task-presentation.ts'
import type { UiState } from './state.ts'
import { boundProject, boundWorkspace } from './target.ts'
import { translator } from '../core/i18n.ts'

export function targetAttention(state: UiState): string {
  const t = translator(state.prefs.language)
  const items = state.todos.filter(todo => todo.binding
    ? !boundProject(state.projects, todo.binding) || (todo.binding.kind === 'workspace' && !boundWorkspace(state.projects, todo.binding)?.uniqueId)
    : todo.removedTarget?.status === 'pending')
  if (!items.length && !state.confirmRemoved) return ''
  const pending = items.filter(todo => !todo.binding)
  const details = (todo: typeof items[number]) => `${state.prefs.lists.find(list => list.id === listOf(todo))?.title ?? listOf(todo)} · ${todo.archivedAt !== undefined ? t('Archived') : todo.done ? t('Done') : t('Open')}`
  const confirmation = state.confirmRemoved ? `<div class="target-confirm" role="group" aria-label="${t('Confirm removed target cleanup')}"><p>${t('Delete these {count} to-dos? Undo will be available.', { count: state.confirmRemoved.length })}</p><ul>${state.confirmRemoved.map(todo => `<li><strong>${e(titleOf(todo))}</strong><div>${e(details(todo))}</div><div>${e(todo.removedTarget!.binding.hostId)} · ${e(todo.removedTarget!.path)}</div></li>`).join('')}</ul><div class="form-actions"><button class="button ghost" type="button" data-act="targets-delete-no">${t('Cancel')}</button><button class="button danger" type="button" data-act="targets-delete-yes">${t('Delete confirmed to-dos')}</button></div></div>` : ''
  const rows = state.targetsOpen ? items.map(todo => {
    const removed = !todo.binding ? todo.removedTarget : undefined
    const target = todo.binding ?? removed!.binding
    const location = `${target.projectName}${target.kind === 'workspace' ? ` › ${target.workspaceName}` : ''} · ${target.hostId}`
    const button = (action: string, label: string) => `<button class="text-button${action === 'delete' ? ' danger' : ''}" type="button" data-act="target-${action}" data-id="${e(todo.id)}">${t(label)}</button>`
    return `<li><strong>${e(titleOf(todo))}</strong><div>${e(details(todo))}</div><div>${e(location)}</div>${removed ? `<div>${e(removed.path)}</div>` : ''}<p class="target-explanation">${removed ? t('Workspace removal confirmed. Text kept; binding detached.') : t('Target needs verification. It may be hidden, offline or absent from this listing. Binding kept.')}</p><div class="reminder-actions">${button('edit', 'Review binding')}${removed ? button('keep', 'Keep unbound') + button('delete', 'Delete…') : ''}</div></li>`
  }).join('') : ''
  return `<section class="reminder-center target-center" aria-label="${t('Targets needing attention')}"><button class="text-button" type="button" data-act="targets-toggle" aria-expanded="${state.targetsOpen}">${t('Targets need attention')} (${items.length})</button>${confirmation || (state.targetsOpen ? `<div class="target-tools"><button class="text-button" type="button" data-act="refresh-directory">${t('Refresh targets')}</button>${pending.length ? `<button class="text-button danger" type="button" data-act="targets-delete-ask">${t('Delete confirmed removals…')}</button>` : ''}</div><ul>${rows}</ul>` : '')}</section>`
}
