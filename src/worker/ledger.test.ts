import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { setImmediate } from 'node:timers/promises'
import { taskLedger, type TaskLedger } from './ledger.ts'

test('ledger shutdown drains accepted work even when its event subscription cannot be disposed', async () => {
  let held = false
  let release = () => {}
  let entered = () => {}
  const blocked = new Promise<void>(resolve => { release = resolve })
  const reading = new Promise<void>(resolve => { entered = resolve })
  let ledger: TaskLedger | undefined
  const worker = await mountWorker({
    default(orca) {
      ledger = taskLedger({ ...orca, storage: { ...orca.storage, async get(key) {
        if (held && key === 'todos') { entered(); await blocked }
        return orca.storage.get(key)
      } }, events: { ...orca.events, on(name, listener) {
        const watch = orca.events.on(name, listener)
        return { dispose() { watch.dispose(); throw new Error('fixture ledger unsubscribe unavailable') } }
      } } }, () => 1, () => 'fixture-id')
    }
  }, { host: mockHost() })
  if (!ledger) throw new Error('Worker did not activate the ledger')
  const service = ledger
  let active: Promise<unknown> | undefined
  try {
    await service.tasks()
    held = true
    active = service.tasks()
    await reading
    let finished = false
    const closing = service.stop().then(
      () => { finished = true; return undefined },
      (error: unknown) => { finished = true; return error }
    )
    await setImmediate()
    assert.equal(finished, false)
    release()
    const [error] = await Promise.all([closing, active])
    assert.ok(error instanceof Error && error.message === 'fixture ledger unsubscribe unavailable')
  } finally {
    release()
    await active
    await worker.deactivate()
  }
})

test('a failed unsubscribe cannot admit removal events after ledger shutdown', async () => {
  for (const unsubscribe of [false, true]) {
    let reads = 0
    let ledger: TaskLedger | undefined
    const host = mockHost()
    const worker = await mountWorker({
      default(orca) {
        ledger = taskLedger({ ...orca, storage: { ...orca.storage, async get(key) {
          reads++
          return orca.storage.get(key)
        } }, events: { ...orca.events, on(name, listener) {
          const watch = orca.events.on(name, listener)
          return { dispose() {
            if (unsubscribe) watch.dispose()
            throw new Error('fixture event unsubscribe unavailable')
          } }
        } } }, () => 1, () => 'fixture-id')
      }
    }, { host })
    if (!ledger) throw new Error('Worker did not activate the ledger')
    const service = ledger
    try {
      await service.tasks()
      await assert.rejects(() => service.stop(), /fixture event unsubscribe unavailable/)
      const before = { reads, storage: structuredClone(host.data().storage), directories: host.callsOf('workspace.list').length }
      await worker.emit('workspace.removed', { workspaceId: 'stale', kind: 'folder', path: '/fixture/stale' })
      assert.deepEqual({ reads, storage: host.data().storage, directories: host.callsOf('workspace.list').length }, before)
    } finally { await worker.deactivate() }
  }
})
