import { calendarDate, monthDays, shiftMonth } from '../core/calendar.ts'
import { addDays, dayOf } from '../core/deadline.ts'
import { effectiveLanguage, translator } from '../core/i18n.ts'
import { escapeHtml as escape } from '../core/task-text.ts'
import type { UiState } from './state.ts'
import { filteredTodos } from './task-query.ts'
import { icon } from './icons.ts'

export function calendarParts(state: UiState, now: number) {
  const translate = translator(state.prefs.language)
  const locale = effectiveLanguage(state.prefs.language, typeof document === 'undefined' ? 'en' : navigator.language)
  const { day, undated } = state.calendar
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' })
  const weekdays = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const month = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00Z`))
  const counts = new Map<string | undefined, number>()
  for (const todo of filteredTodos(state, now)) {
    const date = calendarDate(todo)
    counts.set(date, (counts.get(date) ?? 0) + 1)
  }
  const today = dayOf(now)
  const headings = Array.from({ length: 7 }, (_, index) => `<span class="calendar-weekday" aria-hidden="true">${escape(weekdays.format(new Date(`${addDays('2026-11-16', index)}T00:00Z`)))}</span>`).join('')
  const days = monthDays(day).map(date => {
    if (!date) return '<span class="calendar-day" aria-hidden="true"></span>'
    const count = counts.get(date) ?? 0
    const label = `${dates.format(new Date(`${date}T00:00Z`))} · ${translate('{count} tasks', { count })}`
    return `<button class="calendar-day${date.slice(0, 7) !== day.slice(0, 7) ? ' adjacent-month' : ''}" type="button" data-act="calendar-day" data-value="${date}" aria-label="${escape(label)}" aria-pressed="${!undated && date === day}" data-calendar-day="${date}" ${date === today ? 'aria-current="date"' : ''} tabindex="${date === day ? 0 : -1}"><span>${Number(date.slice(8))}</span><span class="calendar-count" aria-hidden="true">${count || ''}</span></button>`
  }).join('')
  const selectedCount = counts.get(undated ? undefined : day) ?? 0
  const title = undated ? translate('No deadline') : day
  const addLabel = state.draft.text.trim() || state.draft.deadline.kind !== 'none' ? 'Continue draft' : undated ? 'Add without a deadline' : 'Add on this date'
  return { panel: `<section class="calendar-panel" aria-label="${translate('Calendar')}"><div class="calendar-toolbar"><h2 aria-live="polite">${escape(month)}</h2><button class="text-button" type="button" data-act="calendar-today">${translate('Today')}</button><button class="icon-button" type="button" data-act="calendar-month" data-value="-1" aria-label="${translate('Previous month')}" ${shiftMonth(day, -1) === day ? 'disabled' : ''}>‹</button><button class="icon-button" type="button" data-act="calendar-month" data-value="1" aria-label="${translate('Next month')}" ${shiftMonth(day, 1) === day ? 'disabled' : ''}>›</button><button class="icon-button" type="button" data-act="calendar-panel-toggle" aria-label="${translate('Collapse calendar')}">${icon('chevron')}</button></div><p class="calendar-hint">${translate('Deadlines · current filters')}</p><div class="calendar-grid" role="group" aria-label="${escape(month)}">${headings}${days}</div><button class="button calendar-undated" type="button" data-act="calendar-undated" aria-pressed="${undated}">${translate('No deadline')} · ${counts.get(undefined) ?? 0}</button></section>`, agendaHeader: `<div class="calendar-agenda-header"><h2 aria-live="polite">${escape(title)} · ${translate('{count} tasks', { count: selectedCount })}</h2><button class="button" type="button" data-act="calendar-add">${translate(addLabel)}</button></div>` }
}

export function calendarView(state: UiState, now: number, content: string): string {
  const parts = calendarParts(state, now)
  return `<div class="calendar-layout">${parts.panel}<section class="calendar-agenda" aria-label="${translator(state.prefs.language)('Date tasks')}">${parts.agendaHeader}${content}</section></div>`
}
