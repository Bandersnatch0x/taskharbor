import { atom, Button, h, update } from 'orca'
import { assert, hostError, mockHost, mount, mountWorker, test } from 'orca/testing'
import { parseReminders, reminderItems, type ReminderAction, type ReminderRef } from '../core/reminders.ts'
import { parseTodos } from '../core/todo-decoder.ts'
import { createWorker } from '../worker.ts'
import { noticeOf, planReminders } from './reminders.ts'

const AT = Date.UTC(2026, 10, 18, 15, 30)
const MIN = 60_000
const task = { id: 'refund', text: '核对退款', done: false, createdAt: 1, deadlineAt: AT, remindBeforeMinutes: 0 }
type Host = ReturnType<typeof mockHost>
const entries = (host: Host) => parseReminders(host.data().storage.reminded)

async function start(host: Host, now: () => number) {
  const handle = createWorker(async () => { throw new Error('提醒不应调用 CLI') }, {
    timers: false, now, inbox: { path: '/fixture/inbox', take: async () => undefined, ack: async () => undefined }
  })
  const worker = await mountWorker(handle, { host })
  return { look: handle.look, stop: () => worker.deactivate(), get refusals() { return worker.refusals },
    act: ({ id, version, at }: ReminderRef, action: ReminderAction['action'], delay: '5' | '30' | 'tomorrow' = '5') =>
      worker.request('reminder.act', action === 'snooze' ? { id, version, at, action, delay } : { id, version, at, action }) }
}

test('旧日期提醒按当地日历规划，保留通知分类、改期重投和完成后不重放', () => {
  const at = Date.parse('2026-11-30T12:00')
  const rows = parseTodos([
    { id: 'today', text: '今天核对', done: false, createdAt: 1, due: '2026-11-30' },
    { id: 'late', text: '昨天核对', done: false, createdAt: 2, due: '2026-11-29' },
    { id: 'future', text: '明天核对', done: false, createdAt: 3, due: '2026-12-01' },
    { id: 'done', text: '已完成', done: true, createdAt: 4, due: '2026-11-30' },
    { id: 'archived', text: '已归档', done: false, createdAt: 5, due: '2026-11-30', archivedAt: 1 }
  ])
  const before = JSON.stringify(rows)
  for (const [selection, expected] of [
    [[rows[0]], { title: 'TaskHarbor · Reminder', body: 'Today — 今天核对' }],
    [[rows[1]], { title: 'TaskHarbor · Reminder', body: 'Overdue — 昨天核对' }],
    [rows, { title: 'TaskHarbor · 2 reminders', body: 'Today — 今天核对\nOverdue — 昨天核对' }]
  ] as const) {
    const planned = planReminders(selection, [], at, true)
    assert.deepEqual(noticeOf(planned.fresh, at), expected)
    assert.deepEqual(planReminders(selection, planned.entries, at, true).fresh, [])
  }
  const initial = planReminders(rows, [], at, true)
  assert.deepEqual(initial.entries.map(({ id, version, state }) => ({ id, version, state })), [
    { id: 'today', version: '2026-11-30', state: 'unknown' },
    { id: 'late', version: '2026-11-29', state: 'unknown' },
    { id: 'done', version: '2026-11-30', state: 'paused' },
    { id: 'archived', version: '2026-11-30', state: 'paused' }
  ])
  assert.equal(initial.nextAt, Date.parse('2026-12-01T00:00'))
  const changed = { ...rows[0], due: '2026-11-28' }
  assert.deepEqual(planReminders([changed], initial.entries, at, true).fresh.map(({ entry }) => entry.version), ['2026-11-28'])
  const completed = planReminders([{ ...rows[0], done: true }], initial.entries, at, true)
  assert.deepEqual(completed.entries.map(entry => entry.state), ['dismissed'])
  assert.deepEqual(planReminders([rows[0]], completed.entries, at, true).fresh, [])
  assert.equal(JSON.stringify(rows), before)
})

test('worker 固定时钟串接旧日期提醒与归档阈值，重启不重投且只改符合条件的任务', async () => {
  const at = Date.parse('2026-11-30T12:00')
  const cutoff = at - 14 * 86_400_000
  const rows: Record<string, string | number | boolean>[] = [
    { id: 'today', text: '今天核对', done: false, createdAt: 1, due: '2026-11-30' },
    { id: 'late', text: '昨天核对', done: false, createdAt: 2, due: '2026-11-29' },
    { id: 'eligible', text: '恰好十四天', done: true, createdAt: 3, doneAt: cutoff, due: '2026-11-30' },
    { id: 'recent', text: '尚差一毫秒', done: true, createdAt: 4, doneAt: cutoff + 1 },
    { id: 'archived', text: '已归档', done: false, createdAt: 5, archivedAt: 1, due: '2026-11-30' }
  ]
  const host = mockHost({ storage: { todos: rows }, settings: { archiveAfterDays: 14 }, results: {
    'notifications.show': { delivered: true }
  } })
  const expected = rows.map(row => row.id === 'eligible' ? { ...row, archivedAt: at } : row)
  for (let activation = 0; activation < 2; activation++) {
    const worker = await start(host, () => at)
    try {
      await Promise.all([worker.look(), worker.look()])
      assert.deepEqual(host.callsOf('notifications.show'), [{ title: 'TaskHarbor · 2 reminders', body: 'Today — 今天核对\nOverdue — 昨天核对' }])
      assert.deepEqual(host.data().storage.todos, expected)
      assert.deepEqual(entries(host).map(({ id, state }) => ({ id, state })), [
        { id: 'today', state: 'delivered' }, { id: 'late', state: 'delivered' },
        { id: 'eligible', state: 'dismissed' }, { id: 'archived', state: 'dismissed' }
      ])
      assert.deepEqual(worker.refusals, [])
    } finally {
      await worker.stop()
    }
  }
})

test('worker 提醒与归档设置独立生效，禁用任一项不会阻止另一项', async () => {
  const at = Date.parse('2026-11-30T12:00')
  const rows: Record<string, string | number | boolean>[] = [
    { id: 'pending', text: '到期核对', done: false, createdAt: 1, due: '2026-11-30' },
    { id: 'finished', text: '已核对', done: true, createdAt: 2, doneAt: at - 14 * 86_400_000 }
  ]
  for (const dueReminders of [false, true]) {
    for (const archiveAfterDays of [0, 14]) {
      const host = mockHost({ storage: { todos: rows }, settings: { dueReminders, archiveAfterDays }, results: {
        'notifications.show': { delivered: true }
      } })
      const worker = await start(host, () => at)
      try {
        await worker.look()
        assert.deepEqual(host.callsOf('notifications.show'), dueReminders ? [{ title: 'TaskHarbor · Reminder', body: 'Today — 到期核对' }] : [])
        assert.deepEqual(host.data().storage.todos, archiveAfterDays === 0 ? rows : [rows[0], { ...rows[1], archivedAt: at }])
        assert.deepEqual(entries(host).map(({ id, state }) => ({ id, state })), [
          { id: 'pending', state: dueReminders ? 'delivered' : 'paused' }
        ])
        assert.deepEqual(worker.refusals, [])
      } finally {
        await worker.stop()
      }
    }
  }
})

test('停机期间到期的只合并发一次，不给无提醒、已完成、归档或尚未到点的待办补发', async () => {
  const rows = [task, { ...task, id: 'b', text: '第二条', deadlineAt: AT + MIN },
    { id: 'none', text: '未订提醒', done: false, createdAt: 0, deadlineAt: AT },
    { ...task, id: 'finished', done: true }, { ...task, id: 'archive', archivedAt: AT - 1 },
    { ...task, id: 'later', deadlineAt: AT + 5 * MIN }]
  const host = mockHost({ storage: { todos: rows }, results: { 'notifications.show': { delivered: true } } })
  let now = AT - 1
  const before = await start(host, () => now)
  await before.look()
  await before.stop()
  now = AT + 2 * MIN
  const after = await start(host, () => now)
  await after.look()
  await after.look()
  assert.deepEqual(host.callsOf('notifications.show'), [{ title: 'TaskHarbor · 2 reminders', body: 'Scheduled — 核对退款\nScheduled — 第二条' }])
  assert.deepEqual(reminderItems(parseTodos(rows), entries(host)).map(i => [i.todo.id, i.entry.state]), [['refund', 'delivered'], ['b', 'delivered']])
  await after.stop()
})

test('未送达和结果未知保留处理入口；稍后只改下次提醒，过期点击不能改动新回执', async () => {
  for (const [outcome, delay] of [['undelivered', '5'], ['unknown', '30']] as const) {
    const host = mockHost({ storage: { todos: [task] }, results: { 'notifications.show': () => {
      if (outcome === 'unknown') throw hostError('timeout', 'no acknowledgement')
      return { delivered: false }
    } } })
    let now = AT
    const before = await start(host, () => now)
    await before.look()
    const [original] = entries(host)
    assert.equal(original.state, outcome)
    assert.deepEqual(reminderItems([task], [original]).map(i => i.todo.text), [task.text])
    await before.look()
    await before.stop()
    const after = await start(host, () => now)
    await after.look()
    assert.equal(host.callsOf('notifications.show').length, 1)
    assert.deepEqual(await after.act(original, 'snooze', delay), { ok: true })
    const [snoozed] = entries(host)
    assert.deepEqual([snoozed.state, snoozed.at], ['snoozed', AT + Number(delay) * MIN])
    assert.equal((await after.act(original, 'snooze', delay)).ok, false)
    assert.equal((await after.act(original, 'dismiss')).ok, false)
    now = snoozed.at - 1
    await after.look()
    assert.equal(host.callsOf('notifications.show').length, 1)
    now++
    host.respond('notifications.show', { delivered: true })
    await Promise.all([after.look(), after.look()])
    assert.equal(host.callsOf('notifications.show').length, 2)
    assert.equal(entries(host)[0].state, 'delivered')
    assert.deepEqual(await after.act(entries(host)[0], 'dismiss'), { ok: true })
    await after.look()
    assert.deepEqual(reminderItems([task], entries(host)), [])
    assert.deepEqual(host.data().storage.todos, [task])
    assert.equal(host.callsOf('notifications.show').length, 2)
    await after.stop()
  }
})

test('五分钟稍后可跨本地午夜，未知选项不写回执', async () => {
  const at = Date.parse('2026-11-18T23:58:41.123')
  const todo = { ...task, deadlineAt: at }
  const host = mockHost({ storage: { todos: [todo] } })
  const worker = await start(host, () => at)
  try {
    await worker.look()
    const [ref] = entries(host)
    assert.equal((await worker.act(ref, 'snooze', '90' as '5')).ok, false)
    assert.deepEqual(entries(host), [ref])
    assert.deepEqual(await worker.act(ref, 'snooze'), { ok: true })
    assert.equal(entries(host)[0].at, Date.parse('2026-11-19T00:03:41.123'))
    assert.deepEqual(host.data().storage.todos, [todo])
  } finally {
    await worker.stop()
  }
})

test('明天保持当地时分秒，夏令时跳过的时刻拒绝，重复时刻使用第一次', async () => {
  const zone = process.env.TZ
  process.env.TZ = 'America/New_York'
  try {
    assert.equal(new Date('2026-03-08T06:30Z').getHours(), 1)
    const cases = [
      ['2026-03-08T06:30:41.123Z', '2026-03-09T05:30:41.123Z'],
      ['2026-10-31T05:30:41.123Z', '2026-11-01T05:30:41.123Z'],
      ['2026-03-07T07:30:41.123Z', null]
    ] as const
    for (const [from, to] of cases) {
      const at = Date.parse(from)
      const todo = { ...task, deadlineAt: at }
      const host = mockHost({ storage: { todos: [todo] } })
      const worker = await start(host, () => at)
      try {
        await worker.look()
        const [ref] = entries(host)
        const result = await worker.act(ref, 'snooze', 'tomorrow')
        if (to === null) {
          assert.equal(result.ok, false)
          assert.ok(!result.ok && result.error.includes('does not exist'))
          assert.deepEqual(entries(host), [ref])
        } else {
          assert.deepEqual(result, { ok: true })
          assert.deepEqual([entries(host)[0].state, entries(host)[0].at], ['snoozed', Date.parse(to)])
        }
        assert.deepEqual(host.data().storage.todos, [todo])
      } finally {
        await worker.stop()
      }
    }
  } finally {
    if (zone === undefined) delete process.env.TZ
    else process.env.TZ = zone
  }
})

test('跨午夜免打扰含起点不含终点，面板可稍后，重启和退出时段均不补弹', async () => {
  const startAt = Date.parse('2026-11-18T22:00')
  const endAt = Date.parse('2026-11-19T08:00')
  const rows = [
    { ...task, id: 'before', deadlineAt: startAt - 1 }, { ...task, id: 'start', deadlineAt: startAt },
    { ...task, id: 'night', deadlineAt: endAt - 5 * MIN }, { ...task, id: 'end', deadlineAt: endAt }
  ]
  const host = mockHost({ storage: { todos: rows }, settings: { quietHours: '22:00-08:00' }, results: {
    'notifications.show': { delivered: true }
  } })
  let now = startAt - 1
  const evening = await start(host, () => now)
  try {
    await evening.look()
    now = startAt
    await evening.look()
    assert.equal(host.callsOf('notifications.show').length, 1)
    assert.deepEqual(reminderItems(rows, entries(host)).map(({ entry }) => [entry.id, entry.state]), [
      ['before', 'delivered'], ['start', 'quiet']
    ])
  } finally {
    await evening.stop()
  }
  now = endAt - 5 * MIN
  const morning = await start(host, () => now)
  try {
    await morning.look()
    assert.equal(host.callsOf('notifications.show').length, 1)
    assert.deepEqual(await morning.act(entries(host).find(row => row.id === 'night')!, 'snooze'), { ok: true })
    now = endAt
    await Promise.all([morning.look(), morning.look()])
    assert.equal(host.callsOf('notifications.show').length, 2)
    assert.deepEqual(reminderItems(rows, entries(host)).map(({ entry }) => [entry.id, entry.state]), [
      ['before', 'delivered'], ['start', 'quiet'], ['night', 'delivered'], ['end', 'delivered']
    ])
    assert.deepEqual(host.data().storage.todos, rows)
  } finally {
    await morning.stop()
  }
})

test('投递前重新读取当天免打扰设置，关闭全部提醒仍不显示回执', async () => {
  for (const dueReminders of [true, false]) {
    const at = Date.parse('2026-11-18T14:00')
    const todo = { ...task, deadlineAt: at }
    const host = mockHost({ storage: { todos: [todo] }, results: {
      'settings.get': () => ({ settings: entries(host).length ? { dueReminders, quietHours: '14:00-15:00' } : {} }),
      'notifications.show': { delivered: true }
    } })
    const worker = await start(host, () => at)
    try {
      await worker.look()
      assert.deepEqual(host.callsOf('notifications.show'), [])
      assert.equal(entries(host)[0].state, dueReminders ? 'quiet' : 'paused')
      assert.equal(reminderItems([todo], entries(host)).length, dueReminders ? 1 : 0)
    } finally {
      await worker.stop()
    }
  }
})

test('已投递的旧版与占位不重放，未核实的旧日期回执不能算作已送达', async () => {
  const day = '2026-11-17'
  const daily = { id: 'refund', text: '旧待办', done: false, createdAt: 1, due: day }
  for (const storage of [{ todos: [daily], reminded: { refund: day } },
    { todos: [task], reminded: [{ id: task.id, version: `${AT}:0`, at: AT, state: 'unknown' }] }]) {
    const host = mockHost({ storage })
    const worker = await start(host, () => AT)
    await worker.look()
    assert.deepEqual(host.callsOf('notifications.show'), [])
    assert.equal(entries(host)[0].state, 'unknown')
    assert.equal(reminderItems(parseTodos(storage.todos), entries(host)).length, 1)
    await worker.stop()
  }
})

test('关闭提醒的到点不弹，重新启用不补弹关闭时已跳过的提醒', async () => {
  let on = false
  const host = mockHost({ storage: { todos: [task, { ...task, id: 'later', deadlineAt: AT + MIN }] }, results: {
    'settings.get': () => ({ settings: { dueReminders: on } }), 'notifications.show': { delivered: true }
  } })
  let now = AT
  const worker = await start(host, () => now)
  await worker.look()
  on = true
  await worker.look()
  assert.deepEqual(host.callsOf('notifications.show'), [])
  now += MIN
  await worker.look()
  assert.equal(host.callsOf('notifications.show').length, 1)
  assert.deepEqual(reminderItems(parseTodos(host.data().storage.todos), entries(host)).map(i => i.todo.id), ['later'])
  await worker.stop()
})

test('已稍后的待办在完成、归档、删除或改期后不触发旧提醒；旧面板请求不能回写待办', async () => {
  const store = atom<unknown>('todos', [], { persist: 'storage' })
  for (const change of ['done', 'archive', 'delete', 'deadline'] as const) {
    const host = mockHost({ storage: { todos: [task] }, results: { 'notifications.show': { delivered: true } } })
    let now = AT
    const worker = await start(host, () => now)
    await worker.look()
    assert.deepEqual(await worker.act(entries(host)[0], 'snooze'), { ok: true })
    const [old] = entries(host)
    const newer = { ...task, text: '人刚改的正文', ...(change === 'done' ? { done: true } : change === 'archive'
      ? { archivedAt: AT } : { deadlineAt: AT + 20 * MIN }) }
    let rows = change === 'delete' ? [] : [newer]
    const panel = await mount(() => h(Button, { onPress: () => update(store, () => rows) }, 'Edit'), { host })
    await panel.press({ text: 'Edit' })
    assert.equal((await worker.act(old, 'dismiss')).ok, false)
    now += 5 * MIN
    await worker.look()
    assert.equal(host.callsOf('notifications.show').length, 1)
    assert.deepEqual(host.data().storage.todos, rows)
    if (change === 'deadline') {
      now += 15 * MIN
      await worker.look()
      assert.deepEqual(host.callsOf('notifications.show').at(-1), { title: 'TaskHarbor · Reminder', body: 'Scheduled — ' + newer.text })
    } else if (change !== 'delete') {
      rows = [{ ...task, text: newer.text }]
      await panel.press({ text: 'Edit' })
      await worker.look()
      assert.equal(host.callsOf('notifications.show').length, 1)
    }
    await panel.unmount()
    await worker.stop()
  }
})
