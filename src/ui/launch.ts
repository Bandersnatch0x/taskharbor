import { escapeHtml as e } from '../core/task-text.ts'
import type { Todo } from '../core/types.ts'
import type { UiState } from './state.ts'
import { effectiveLanguage, translator } from '../core/i18n.ts'

export function ambiguousLaunchHistory(state: UiState, id: string): boolean {
  const first = state.todos.findIndex(todo => todo.id === id)
  return state.todos.some((todo, index) => index > first && todo.id === id)
}

export function launchLine(state: UiState, todo: Todo): string {
  const t = translator(state.prefs.language)
  const attempts = state.launches.filter(result => result.todoId === todo.id)
  const unknown = attempts.find(result => result.state === 'unknown')
  const latest = attempts.reduce<typeof todo.launch>((latest, entry) => entry.receipt && (!latest || entry.receipt.at > latest.at) ? entry.receipt : latest, undefined)
  const receipt = todo.launch ?? latest
  if (!attempts.length && !receipt) return ''
  if (ambiguousLaunchHistory(state, todo.id)) return ''
  const locale = effectiveLanguage(state.prefs.language, typeof navigator === 'undefined' ? 'en' : navigator.language)
  const count = attempts.length ? `<div class="binding-line launch-history">${t(attempts.length === 1 ? 'Started once' : 'Started {count} times', { count: attempts.length })}${latest ? ` · ${e(t('Latest {time}', { time: new Date(latest.at).toLocaleString(locale) }))}` : ''}</div>` : ''
  const failed = !unknown && attempts.at(-1)?.state === 'failed' ? attempts.at(-1) : undefined
  const warning = failed ? `<div class="binding-line">${e(failed.message)}</div>` : ''
  if (!unknown && !receipt) return count + warning
  return count + warning + `<div class="binding-line">${unknown ? t('Launch outcome unknown — inspect the target before another launch.') : receipt!.outcome.kind === 'structured' ? `${t('Chat session')}: ${e(receipt!.outcome.sessionId)} · ${t('Prompt')}: ${e(receipt!.promptOutcome)}` : `${t('Terminal handle')}: ${e(receipt!.outcome.handle)} · ${t('Prompt')}: ${e(receipt!.promptOutcome)}`}<button class="text-button" type="button" data-act="launch-location" data-id="${e(todo.id)}">${t('Open launch workspace')}</button></div>`
}
