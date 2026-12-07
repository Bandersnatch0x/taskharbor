import { assert, test } from 'orca/testing'
import { mock } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { startStatusBar } from './status-bar.ts'
import type { Todo } from '../core/types.ts'

const todo = (id: string): Todo => ({ id, text: id, done: false, createdAt: 1 })

test('status bar publishes a TaskHarbor summary and deduplicates unchanged reads', async () => {
  const calls: unknown[] = []
  let reads = 0
  const service = startStatusBar({
    load: async () => { reads++; return [todo('Write docs')] },
    update: async payload => { calls.push(payload) },
    log: () => undefined,
    now: () => 1_700_000_000_000,
    timers: false
  })
  await service.refresh()
  await service.refresh()
  assert.equal(reads, 2)
  assert.deepEqual(calls, [{
    id: 'open', visible: true, text: 'TaskHarbor · 1 open', tone: 'neutral', tooltip: 'Next: Write docs · Open TaskHarbor'
  }])
  await service.stop()
})

test('a read failure reports an unavailable status and a later read can recover', async () => {
  const calls: unknown[] = []
  const logs: string[] = []
  let fail = true
  const service = startStatusBar({
    load: async () => { if (fail) throw new Error('storage unavailable'); return [] },
    update: async payload => { calls.push(payload) },
    log: message => logs.push(message),
    now: () => 1_700_000_000_000,
    timers: false
  })
  await service.refresh()
  fail = false
  await service.refresh()
  assert.deepEqual(calls, [
    { id: 'open', visible: true, text: 'TaskHarbor · Unavailable', tone: 'danger', tooltip: 'Could not refresh tasks · Open TaskHarbor to retry' },
    { id: 'open', visible: true, text: 'TaskHarbor · Ready', tone: 'neutral', tooltip: 'No open tasks · Open TaskHarbor' }
  ])
  assert.deepEqual(logs, ['status bar read failed: storage unavailable'])
  await service.stop()
})

test('a host update failure does not report that task data is unavailable and retries', async () => {
  const calls: unknown[] = []
  const logs: string[] = []
  let fail = true
  const service = startStatusBar({
    load: async () => [],
    update: async payload => { if (fail) throw new Error('status bar offline'); calls.push(payload) },
    log: message => logs.push(message),
    now: () => 1_700_000_000_000,
    timers: false
  })
  await service.refresh()
  fail = false
  await service.refresh()
  assert.deepEqual(calls, [{ id: 'open', visible: true, text: 'TaskHarbor · Ready', tone: 'neutral', tooltip: 'No open tasks · Open TaskHarbor' }])
  assert.deepEqual(logs, ['status bar update failed: status bar offline'])
  await service.stop()
})

test('a failed unavailable notice is logged separately from the read failure', async () => {
  const logs: string[] = []
  const service = startStatusBar({
    load: async () => { throw new Error('storage unavailable') },
    update: async () => { throw new Error('status bar offline') },
    log: message => logs.push(message),
    now: () => 1_700_000_000_000,
    timers: false
  })
  await service.refresh()
  assert.deepEqual(logs, [
    'status bar read failed: storage unavailable',
    'status bar error notice failed: status bar offline'
  ])
  await service.stop()
})

test('the status timer refreshes at a deadline change and stops with the service', async () => {
  const deadlineAt = Date.UTC(2026, 10, 18, 15, 30, 0, 250)
  mock.timers.enable({ apis: ['Date', 'setTimeout'], now: deadlineAt - 5 * 60_000 - 1 })
  const calls: unknown[] = []
  let now = deadlineAt - 5 * 60_000 - 1
  const service = startStatusBar({
    load: async () => [{ ...todo('deadline'), deadlineAt, remindBeforeMinutes: 5 }],
    update: async payload => { calls.push(payload) },
    log: () => undefined,
    now: () => now,
    timers: true
  })
  try {
    await service.refresh()
    assert.equal((calls.at(-1) as { text: string }).text, 'TaskHarbor · 1 open')
    now++
    mock.timers.tick(1)
    await setImmediate()
    assert.equal((calls.at(-1) as { text: string }).text, 'TaskHarbor · 1 open, 1 due soon')
    await service.stop()
    const count = calls.length
    mock.timers.tick(60_000)
    await setImmediate()
    assert.equal(calls.length, count)
  } finally {
    await service.stop()
    mock.timers.reset()
  }
})

test('stopping during a read prevents a late update', async () => {
  let enter!: () => void
  const entered = new Promise<void>(resolve => { enter = resolve })
  let release!: () => void
  const loaded = new Promise<readonly Todo[]>(resolve => { release = () => resolve([todo('late')]) })
  const calls: unknown[] = []
  const service = startStatusBar({
    load: () => { enter(); return loaded },
    update: async payload => { calls.push(payload) },
    log: () => undefined,
    now: () => 1_700_000_000_000,
    timers: false
  })
  const reading = service.refresh()
  await entered
  const stopping = service.stop()
  release()
  await reading
  await stopping
  assert.deepEqual(calls, [])
})

test('stop waits for a host update already in flight', async () => {
  let entered!: () => void
  const started = new Promise<void>(resolve => { entered = resolve })
  let release!: () => void
  const released = new Promise<void>(resolve => { release = resolve })
  let stopped = false
  const service = startStatusBar({
    load: async () => [],
    update: async () => { entered(); await released },
    log: () => undefined,
    now: () => 1_700_000_000_000,
    timers: false
  })
  const refreshing = service.refresh()
  await started
  const stopping = service.stop().then(() => { stopped = true })
  await setImmediate()
  assert.equal(stopped, false)
  release()
  await refreshing
  await stopping
  assert.equal(stopped, true)
})
