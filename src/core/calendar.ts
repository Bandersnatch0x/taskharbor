import { addDays, dayOf, validDay } from './deadline.ts'
import type { Todo } from './types.ts'

export function calendarDate(todo: Pick<Todo, 'due' | 'deadlineAt'>): string | undefined {
  return todo.deadlineAt === undefined ? todo.due : dayOf(todo.deadlineAt)
}

export function monthDays(day: string): (string | null)[] {
  const first = `${day.slice(0, 7)}-01`
  const offset = (new Date(`${first}T00:00Z`).getUTCDay() + 6) % 7
  return Array.from({ length: 42 }, (_, index) => {
    const candidate = addDays(first, index - offset)
    return validDay(candidate) ? candidate : null
  })
}

export function shiftMonth(day: string, amount: number): string {
  const date = new Date(`${day.slice(0, 7)}-01T00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + amount)
  if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) return day
  const prefix = date.toISOString().slice(0, 7)
  date.setUTCMonth(date.getUTCMonth() + 1, 0)
  return `${prefix}-${String(Math.min(Number(day.slice(8)), date.getUTCDate())).padStart(2, '0')}`
}

export function calendarKey(day: string, key: string): string | undefined {
  if (key === 'PageUp' || key === 'PageDown') return shiftMonth(day, key === 'PageUp' ? -1 : 1)
  const weekday = (new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7
  const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday }
  if (!(key in offsets)) return undefined
  const candidate = addDays(day, offsets[key])
  return validDay(candidate) ? candidate : day
}
