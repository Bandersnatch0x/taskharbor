import { buildReview, HISTORY_NOTICE, REVIEW_LABELS, REVIEW_METRICS, reviewEvents, type ReviewReport } from '../core/review.ts'
import { effectiveLanguage, translator } from '../core/i18n.ts'
import { escapeHtml as escape } from '../core/task-text.ts'
import { currentList, type UiState } from './state.ts'
import { focusedScope, scopeOptions } from './scope.ts'
import { scopeCascade } from './scope-markup.ts'

export function reportScopes(state: UiState) {
  const data = state.review.data
  return scopeOptions(state.projects, data.status === 'ready' ? [...data.snapshot.todos, ...data.snapshot.activity] : state.todos, state.prefs.language)
}

export function currentReview(state: UiState): ReviewReport | undefined {
  const data = state.review.data
  if (data.status !== 'ready') return undefined
  const scope = state.prefs.scope === 'current' ? focusedScope(state.projects, state.focusedWorkspaceId) : state.prefs.scope
  if (!scope) return undefined
  const translate = translator(state.prefs.language)
  const label = reportScopes(state).get(scope) ?? `${translate('Not listed')} · ${scope}`
  return buildReview(data.snapshot, data.period, { list: currentList(state.prefs), scope: { id: scope, label } }, data.timezone)
}

export function reviewParts(state: UiState) {
  const translate = translator(state.prefs.language)
  const locale = effectiveLanguage(state.prefs.language, typeof navigator === 'undefined' ? 'en' : navigator.language)
  const { mode, day, data, metric, limit } = state.review
  const report = currentReview(state)
  const scopes = reportScopes(state)
  if (!scopes.has(state.prefs.scope)) scopes.set(state.prefs.scope, `${translate('Not listed')} · ${state.prefs.scope}`)
  const scopeField = scopeCascade(state, scopes)
  const toolbar = `<div class="review-toolbar"><label>${translate('Review period')}<select class="field" data-input="review-mode" aria-label="${translate('Review period')}"><option value="day" ${mode === 'day' ? 'selected' : ''}>${translate('Daily review')}</option><option value="week" ${mode === 'week' ? 'selected' : ''}>${translate('Weekly review')}</option></select></label><label>${translate('Reference date')}<input class="field" type="date" data-input="review-day" aria-label="${translate('Reference date')}" value="${escape(day)}"></label>${scopeField}</div>`
  const loading = data.status === 'loading' || data.status === 'idle'
  const message = data.status === 'error' ? `<div role="alert"><button class="text-button" type="button" data-act="review-refresh">${translate('Retry')}</button><p class="review-diagnostic" tabindex="0">${escape(translate('Could not load review: {error}', { error: data.message }))}</p></div>` : !report && !loading ? `<p role="alert">${translate('Orca cannot verify the current workspace. Choose a workspace or clear the scope.')}</p>` : ''
  const exportButtons = `<div class="review-export"><button class="button" data-act="review-export" data-value="md" type="button" ${report ? '' : 'disabled'}>${translate('Export as Markdown')}</button><button class="button" data-act="review-export" data-value="json" type="button" ${report ? '' : 'disabled'}>${translate('Export report JSON')}</button></div>`
  if (!report) return { toolbar, content: `${message}${loading ? `<p role="status">${translate('Loading review…')}</p>` : ''}${exportButtons}` }
  const time = (at: number) => new Date(at).toLocaleString(locale, { timeZone: report.timezone })
  const metrics = REVIEW_METRICS.map(key => `<button class="review-metric" data-act="review-metric" data-value="${key}" type="button" aria-pressed="${metric === key}"><span>${translate(REVIEW_LABELS[key])}</span><strong>${report.metrics[key].events}</strong><small>${translate('{count} distinct tasks', { count: report.metrics[key].tasks })}</small></button>`).join('')
  const synopsis = `<p class="review-summary">${translate('Created {created} · Completed {completed} · Human reviews {review} · Agent activity {agent} · Overdue now {overdue}', { created: report.metrics.created.events, completed: report.metrics.completed.events, review: report.metrics.review.events, agent: report.metrics.agent.events, overdue: report.overdue.length })}</p>`
  const overdue = `<button class="review-metric" data-act="review-metric" data-value="overdue" type="button" aria-pressed="${metric === 'overdue'}"><span>${translate('Overdue now')}</span><strong>${report.overdue.length}</strong><small>${translate('Current snapshot, not historical overdue')}</small></button>`
  const events = metric === 'overdue' ? [] : reviewEvents(report.activity, metric)
  const sources = metric === 'overdue' ? report.overdue.slice(0, limit).map(todo => `<li><strong>${escape(todo.text.split('\n')[0])}</strong><div>${escape(todo.deadlineAt === undefined ? todo.due ?? '' : time(todo.deadlineAt))}</div><small>${escape(todo.id)}</small></li>`).join('')
    : events.slice(0, limit).map(event => `<li><details><summary><strong>${escape(event.title)}</strong><span>${escape(translate(event.kind.replaceAll('_', ' ')))} · ${escape(time(event.at))}</span></summary><dl><dt>ID</dt><dd>${escape(event.id)}</dd><dt>${translate('Task')}</dt><dd>${escape(event.todoId)}</dd><dt>${translate('Actor')}</dt><dd>${translate(event.actor)}</dd><dt>${translate('Target')}</dt><dd>${escape(event.binding ? JSON.stringify(event.binding) : translate('Not bound'))}</dd>${event.detail ? `<dt>${translate('Details')}</dt><dd>${escape(event.detail)}</dd>` : ''}${event.agent ? `<dt>Agent</dt><dd>${escape(JSON.stringify(event.agent))}</dd>` : ''}${event.roundAt === undefined ? '' : `<dt>${translate('Agent round')}</dt><dd>${escape(time(event.roundAt))}</dd>`}</dl></details></li>`).join('')
  const total = metric === 'overdue' ? report.overdue.length : events.length
  return { toolbar, content: `<div class="review-heading"><h2>${translate(mode === 'day' ? 'Daily review' : 'Weekly review')} · ${report.period.start} — ${report.period.end}</h2>${synopsis}</div><p class="review-notice">${translate(HISTORY_NOTICE)}</p>${exportButtons}<div class="review-metrics">${metrics}${overdue}</div><h3>${translate(REVIEW_LABELS[metric])} · ${total}</h3><p class="review-hint">${translate('Select a metric, then expand an event to inspect its source.')}</p><ul class="review-sources">${sources || `<li>${translate('No recorded sources in this selection.')}</li>`}</ul>${total > limit ? `<button class="button" data-act="review-more" type="button">${translate('More sources')}</button>` : ''}` }
}

export function reviewView(state: UiState): string {
  const parts = reviewParts(state)
  return `<section class="review-panel" aria-label="${translator(state.prefs.language)('Review')}">${parts.toolbar}${parts.content}</section>`
}
