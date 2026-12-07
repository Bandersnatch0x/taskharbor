import { addDays, dayOf, localInstants, localMinute, reminderTime, validDay, validInstant } from './deadline.ts'
import type { Todo } from './types.ts'

export const REMINDED_KEY = 'reminded'
export const SNOOZE_DELAYS = ['5', '30', 'tomorrow'] as const
export type SnoozeDelay = (typeof SNOOZE_DELAYS)[number]
const STATES = ['paused', 'quiet', 'snoozed', 'delivered', 'undelivered', 'unknown', 'dismissed'] as const
export type ReminderState = (typeof STATES)[number]
export type ReminderRef = { id: string; version: string; at: number }
export type ReminderEntry = ReminderRef & { state: ReminderState }
export type ReminderAction = ReminderRef & ({ action: 'snooze'; delay: SnoozeDelay } | { action: 'dismiss' })
export type ReminderItem = { entry: ReminderEntry; todo: Todo }

export function isSnoozeDelay(value: unknown): value is SnoozeDelay {
  return SNOOZE_DELAYS.some(delay => value === delay)
}

export function snoozedAt(delay: SnoozeDelay, now: number): number | undefined {
  if (delay !== 'tomorrow') return now + Number(delay) * 60_000
  const local = localMinute(now)
  const [day, time] = local.split('T')
  const [first] = localInstants(`${addDays(day, 1)}T${time}`)
  const current = new Date(now)
  return first === undefined ? undefined : first + current.getSeconds() * 1000 + current.getMilliseconds()
}

export function quietAt(value: unknown, at: number): boolean {
  if (typeof value !== 'string') return false
  const range = /^([01]\d|2[0-3]):([0-5]\d)\s*-\s*([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim())
  if (!range) return false
  const start = Number(range[1]) * 60 + Number(range[2])
  const end = Number(range[3]) * 60 + Number(range[4])
  const local = new Date(at)
  const minute = local.getHours() * 60 + local.getMinutes()
  return start > end ? minute >= start || minute < end : minute >= start && minute < end
}

export function reminderPlan(todo: Todo): ReminderRef | undefined {
  const { id, deadlineAt, remindBeforeMinutes, due } = todo
  if (deadlineAt !== undefined && remindBeforeMinutes !== undefined) {
    return { id, version: `${deadlineAt}:${remindBeforeMinutes}`, at: reminderTime(deadlineAt, remindBeforeMinutes) }
  }
  if (due) return { id, version: due, at: Date.parse(`${due}T00:00`) }
  return undefined
}

export function parseReminders(raw: unknown): ReminderEntry[] {
  if (!raw || typeof raw !== 'object') return []
  if (!Array.isArray(raw)) {
    // 旧版先记日期再调通知。不能断言已送达，也不能因升级再弹一次。
    return Object.entries(raw).flatMap(([id, day]) => validDay(day)
      ? [{ id, version: day, at: Date.parse(`${day}T00:00`), state: 'unknown' as const }] : [])
  }
  return raw.flatMap((item: unknown) => {
    if (!item || typeof item !== 'object') return []
    const { id, version, at, state } = item as Record<string, unknown>
    return typeof id === 'string' && typeof version === 'string' && validInstant(at) && STATES.some(s => s === state)
      ? [{ id, version, at, state: state as ReminderState }] : []
  })
}

export function sameReminder(a: ReminderRef, b: ReminderRef): boolean {
  return a.id === b.id && a.version === b.version && a.at === b.at
}

export function reminderItems(todos: readonly Todo[], entries: readonly ReminderEntry[]): ReminderItem[] {
  const byId = new Map(todos.map(todo => [todo.id, todo]))
  return entries.flatMap(entry => {
    const todo = byId.get(entry.id)
    return todo && !todo.done && todo.archivedAt === undefined && entry.state !== 'dismissed' && entry.state !== 'paused' && reminderPlan(todo)?.version === entry.version
      ? [{ entry, todo }] : []
  })
}

/** 日期期限按当地日历判定，不因切换时区或午夜偏移重放已处理的提醒。 */
export function reminderDue(todo: Todo, ref: ReminderRef, snoozed: boolean, now: number): boolean {
  return !snoozed && todo.due !== undefined ? todo.due <= dayOf(now) : ref.at <= now
}
