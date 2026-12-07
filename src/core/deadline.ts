import type { Todo } from './types.ts'
import { translator } from './i18n.ts'

const MINUTE = 60_000
const DAY_MS = 24 * 60 * MINUTE
const pad = (n: number) => String(n).padStart(2, '0')

export function validDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const at = Date.parse(`${value}T00:00Z`)
  return Number.isFinite(at) && new Date(at).toISOString().startsWith(`${value}T`)
}

export function validInstant(at: unknown): at is number {
  if (typeof at !== 'number' || !Number.isSafeInteger(at)) return false
  const year = new Date(at).getFullYear()
  return year >= 1 && year <= 9999
}

export function dayOf(at: number): string {
  const d = new Date(at)
  return `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00Z`) + days * DAY_MS).toISOString().split('T', 1)[0]
}

export function localMinute(at: number): string {
  const d = new Date(at)
  return `${dayOf(at)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function offsetLabel(at: number): string {
  const minutes = -new Date(at).getTimezoneOffset()
  return `UTC${minutes < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(minutes) / 60))}:${pad(Math.abs(minutes) % 60)}`
}

/** Date 会自动修正空缺时刻，并为重复时刻挑第一项；只接受与输入完全吻合的候选。 */
export function localInstants(local: string): number[] {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) || !validDay(local.slice(0, 10))) return []
  const first = Date.parse(local)
  if (!validInstant(first) || localMinute(first) !== local) return []
  const offset = (at: number) => new Date(at).getTimezoneOffset()
  const later = first + (offset(first + DAY_MS) - offset(first)) * MINUTE
  return later > first && localMinute(later) === local ? [first, later] : [first]
}

export type DeadlineDraft = { kind: 'none' } | { kind: 'day'; day: string } |
  { kind: 'time'; local: string } | { kind: 'instant'; at: number }

export function chooseTime(local: string): DeadlineDraft {
  const candidates = localInstants(local)
  return candidates.length === 1 ? { kind: 'instant', at: candidates[0] } : { kind: 'time', local }
}

export function parseDeadlineDraft(value: unknown, oldDay: unknown): DeadlineDraft {
  if (value && typeof value === 'object') {
    const raw = value as Record<string, unknown>
    if (raw.kind === 'day') return { kind: 'day', day: validDay(raw.day) ? raw.day : '' }
    if (raw.kind === 'time') return { kind: 'time', local: typeof raw.local === 'string' ? raw.local.slice(0, 16) : '' }
    if (raw.kind === 'instant') return validInstant(raw.at) ? { kind: 'instant', at: raw.at } : { kind: 'time', local: '' }
    if (raw.kind === 'none') return { kind: 'none' }
  }
  return validDay(oldDay) ? { kind: 'day', day: oldDay } : { kind: 'none' }
}

export function deadlineReady(draft: DeadlineDraft): boolean {
  return draft.kind === 'none' || (draft.kind === 'day' && validDay(draft.day)) || (draft.kind === 'instant' && validInstant(draft.at))
}

export const REMINDER_MINUTES = [0, 5, 15, 30, 60, 1440] as const

export function validReminderMinutes(value: unknown): value is number {
  return typeof value === 'number' && REMINDER_MINUTES.some(minutes => minutes === value)
}

export function reminderTime(at: number, minutes: number): number {
  return at - minutes * MINUTE
}

export function isDueSoon(todo: Todo, now: number): boolean {
  const { deadlineAt: at, remindBeforeMinutes: minutes } = todo
  return at !== undefined && validInstant(at) && validReminderMinutes(minutes) && minutes > 0 &&
    now >= reminderTime(at, minutes) && now < at
}

/** 精确期限下一次改变显示状态的时刻；调用方排除已完成和已归档项。 */
export function nextDeadlineBoundary(todo: Todo, now: number): number | undefined {
  const { deadlineAt: at, remindBeforeMinutes: minutes } = todo
  if (at === undefined || !validInstant(at) || at <= now) return undefined
  const startsAt = validReminderMinutes(minutes) && minutes > 0 ? reminderTime(at, minutes) : at
  return startsAt > now ? startsAt : at
}

export function storedDeadline(at: unknown, day: unknown, minutes?: unknown): Pick<Todo, 'due' | 'deadlineAt' | 'remindBeforeMinutes'> {
  if (!validInstant(at)) return validDay(day) ? { due: day } : {}
  return validReminderMinutes(minutes) && validInstant(reminderTime(at, minutes))
    ? { deadlineAt: at, remindBeforeMinutes: minutes } : { deadlineAt: at }
}

export function daysBetween(from: string, to: string): number {
  return (Date.parse(`${to}T00:00Z`) - Date.parse(`${from}T00:00Z`)) / DAY_MS
}

export type DueStatus = 'overdue' | 'today' | 'soon' | 'later'

export function deadlineStatus(todo: Todo, now: number): DueStatus | undefined {
  const due = todo.deadlineAt === undefined ? todo.due : dayOf(todo.deadlineAt)
  if (!due) return undefined
  const distance = daysBetween(dayOf(now), due)
  if (distance < 0 || (todo.deadlineAt !== undefined && todo.deadlineAt <= now)) return 'overdue'
  if (distance === 0) return 'today'
  return distance > 7 ? 'later' : 'soon'
}

export function deadlineOrder(todo: Todo): number {
  return todo.deadlineAt ?? (todo.due ? Date.parse(`${todo.due}T24:00`) - 1 : Infinity)
}

export function dueLabel(due: string, today: string, locale: 'en' | 'zh-CN' = 'en'): string {
  const distance = daysBetween(today, due)
  const t = translator(locale)
  if (distance <= 1) {
    return distance < 0 ? t('{count}d overdue', { count: -distance }) : t(distance === 0 ? 'Today' : 'Tomorrow')
  }
  const format: Intl.DateTimeFormatOptions = distance < 7
    ? { weekday: 'short' }
    : { month: 'short', day: 'numeric', ...(due.slice(0, 4) !== today.slice(0, 4) ? { year: 'numeric' } : {}) }
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : locale, { ...format, timeZone: 'UTC' })
    .format(new Date(`${due}T00:00Z`))
}
