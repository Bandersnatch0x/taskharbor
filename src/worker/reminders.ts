import type { OrcaWorkerApi } from 'orca/worker'
import { dayOf, validInstant } from '../core/deadline.ts'
import { isSnoozeDelay, parseReminders, quietAt, reminderDue, reminderPlan, REMINDED_KEY, sameReminder, snoozedAt,
  type ReminderAction, type ReminderEntry, type ReminderItem, type ReminderState } from '../core/reminders.ts'
import { titleOf } from '../core/task-presentation.ts'
import type { Todo } from '../core/types.ts'

export function planReminders(todos: readonly Todo[], previous: readonly ReminderEntry[], now: number, enabled: boolean) {
  const byId = new Map(previous.map(entry => [entry.id, entry]))
  const entries: ReminderEntry[] = []
  const fresh: ReminderItem[] = []
  let nextAt = Infinity
  for (const todo of todos) {
    const plan = reminderPlan(todo)
    if (!plan) continue
    const last = byId.get(todo.id)
    const entry = last?.version === plan.version ? last : undefined
    const active = !todo.done && todo.archivedAt === undefined
    const token = entry?.state === 'snoozed' ? entry : plan
    const due = reminderDue(todo, token, entry?.state === 'snoozed', now)
    if (!active || !enabled) {
      if (!active && entry) entries.push({ ...entry, state: 'dismissed' })
      else if (entry && (entry.state !== 'snoozed' || !due)) entries.push(entry)
      else if (due) entries.push({ ...token, state: 'paused' })
    } else if (entry && entry.state !== 'snoozed') {
      entries.push(entry)
    } else if (due) {
      const claim: ReminderEntry = { ...token, state: 'unknown' }
      entries.push(claim)
      fresh.push({ todo, entry: claim })
    } else {
      if (entry) entries.push(entry)
      nextAt = Math.min(nextAt, token.at)
    }
  }
  return { entries, fresh, nextAt }
}

export function noticeOf(items: readonly ReminderItem[], now: number): { title: string; body: string } {
  const today = dayOf(now)
  const lines: string[] = []
  for (const { todo } of items.slice(0, 4)) {
    const reason = !todo.due ? 'Scheduled' : todo.due < today ? 'Overdue' : todo.due === today ? 'Today' : 'Due ' + todo.due
    lines.push(reason + ' — ' + titleOf(todo))
  }
  return { title: 'TaskHarbor · ' + (items.length === 1 ? 'Reminder' : items.length + ' reminders'), body: lines.join('\n') }
}

export function startReminders(orca: OrcaWorkerApi, loadTodos: () => Promise<Todo[]>, clock: () => number, timers: boolean) {
  let queue: Promise<unknown> = Promise.resolve()
  let wake: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  function serial<T>(work: () => Promise<T>): Promise<T> {
    const run = queue.then(work)
    queue = run.catch(() => undefined)
    return run
  }
  const settings = () => orca.settings.get()
  const read = () => orca.storage.get(REMINDED_KEY)
  const write = (entries: ReminderEntry[]) => orca.storage.set(REMINDED_KEY, entries)

  function arm(at: number): void {
    clearTimeout(wake)
    if (!timers || stopped || !Number.isFinite(at)) return
    // 分钟巡检会重新排远期时刻。这里只排一个不会发生 32 位延迟溢出的闹钟。
    if (at - clock() <= 60_000) wake = setTimeout(() => void check().catch(e => orca.log(`reminder: ${e}`)), Math.max(0, at - clock()))
  }

  async function deliver(items: ReminderItem[], now: number): Promise<ReminderState> {
    if (!orca.host.has('notifications.show')) return 'undelivered'
    try {
      const result = await orca.host.call('notifications.show', noticeOf(items, now))
      return result?.delivered === true ? 'delivered' : result?.delivered === false ? 'undelivered' : 'unknown'
    } catch (error) {
      orca.log(`notification result unknown: ${String(error)}`)
      return 'unknown'
    }
  }

  async function scan(): Promise<void> {
    if (stopped) return
    const [todos, raw, { dueReminders }] = await Promise.all([loadTodos(), read(), settings()])
    const { entries, fresh, nextAt } = planReminders(todos, parseReminders(raw), clock(), dueReminders !== false)
    if ((raw !== null || entries.length) && JSON.stringify(raw) !== JSON.stringify(entries)) await write(entries)
    arm(nextAt)
    if (!fresh.length || stopped) return
    // 占位落盘后再读一次；在等待存储期间完成、删掉、改期或关闭提醒的不发。
    const [current, policy] = await Promise.all([loadTodos(), settings()])
    const live = new Map(current.map(todo => [todo.id, todo]))
    const batch = fresh.flatMap(({ entry }) => {
      const todo = live.get(entry.id)
      return policy.dueReminders !== false && todo && !todo.done && todo.archivedAt === undefined && reminderPlan(todo)?.version === entry.version
        ? [{ todo, entry }] : []
    })
    if (stopped) return
    const now = clock()
    const state = !batch.length ? 'paused' : quietAt(policy.quietHours, now) ? 'quiet' : await deliver(batch, now)
    const claimed = new Set(fresh.map(item => item.entry))
    const sent = new Set(batch.map(item => item.entry))
    const after = entries.map(entry => claimed.has(entry) ? { ...entry, state: sent.has(entry) ? state : 'paused' as const } : entry)
    if (JSON.stringify(after) !== JSON.stringify(entries)) await write(after)
  }

  const check = () => serial(scan)
  const act = (input: ReminderAction) => serial(async () => {
    if (stopped || !input || !['snooze', 'dismiss'].includes(input.action) || !validInstant(input.at) ||
      (input.action === 'snooze' && !isSnoozeDelay(input.delay))) throw new Error('Invalid reminder action.')
    const [todos, raw] = await Promise.all([loadTodos(), read()])
    const entries = parseReminders(raw)
    const entry = entries.find(row => sameReminder(row, input))
    const todo = todos.find(t => t.id === input.id)
    if (!entry || !todo || todo.done || todo.archivedAt !== undefined || reminderPlan(todo)?.version !== entry.version || entry.state === 'dismissed' || entry.state === 'paused') {
      throw new Error('This reminder has changed. No action was taken.')
    }
    let next: ReminderEntry = { ...entry, state: 'dismissed' }
    if (input.action === 'snooze') {
      if (entry.state === 'snoozed' || (await settings()).dueReminders === false) throw new Error('This reminder cannot be snoozed now.')
      const now = clock()
      const at = snoozedAt(input.delay, now)
      if (at === undefined) throw new Error('That local time does not exist tomorrow. Choose another snooze option.')
      if (!validInstant(at) || at <= now) throw new Error('The next reminder time is out of range.')
      next = { ...entry, state: 'snoozed', at }
    }
    await write(entries.map(row => row === entry ? next : row))
    // 不能用这条稍后提醒的时间覆盖另一条更早的闹钟。
    if (timers) await scan()
  })
  return { check, act, stop() { stopped = true; clearTimeout(wake); return queue } }
}
