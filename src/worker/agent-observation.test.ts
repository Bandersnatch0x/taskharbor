import { assert, test } from 'orca/testing'
import { mock } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import type { Todo } from '../core/types.ts'
import { startAgentObservation } from './agent-observation.ts'
import { DEFAULT_SETTINGS } from './settings.ts'
import type { OrcaCli } from './cli.ts'
import type { TaskLedger } from './ledger.ts'

function deferred() {
  let resolve = () => {}
  const promise = new Promise<void>(done => { resolve = done })
  return { promise, resolve }
}

function fixture(automatic = false) {
  const tasks: Todo[] = [{ id: 'observe', text: 'Keep review ownership', done: false, createdAt: 1,
    agent: { terminalId: 'term', title: 'Observe', sentAt: 10 } }]
  const calls: string[][] = []
  const notes: string[] = []
  const state = {
    tasks, calls, notes, reads: 0, settings: 0, writes: 0
  }
  const ledger: Pick<TaskLedger, 'tasks' | 'update'> = {
    tasks: async () => { state.reads++; return state.tasks },
    update: async (change, actor) => {
      assert.equal(actor, 'agent')
      const after = change(state.tasks)
      if (after !== state.tasks) { state.writes++; state.tasks = [...after] }
    }
  }
  const cli: OrcaCli = async args => {
    state.calls.push([...args])
    return args[0] === 'worktree'
      ? { worktrees: [{ agents: [{ paneKey: 'tab:leaf', state: 'working', stateStartedAt: 20 }] }] }
      : { terminals: [{ handle: 'term', tabId: 'tab', leafId: 'leaf' }] }
  }
  const inputs = { cli, settings: async () => { state.settings++; return DEFAULT_SETTINGS },
    now: () => 100, log: (message: string) => { state.notes.push(message) } }
  const service = startAgentObservation(ledger, inputs, automatic)
  return { state, ledger, inputs, service }
}

test('manual observation is idle until requested and empty snapshots avoid CLI, settings and writes', async () => {
  mock.timers.enable({ apis: ['setInterval'], now: 0 })
  const { state, service } = fixture()
  try {
    mock.timers.tick(60_000)
    await setImmediate()
    assert.equal(state.reads, 0)
    state.tasks = []
    await service.refresh()
    assert.equal(state.reads, 1)
    assert.deepEqual([state.calls.length, state.settings, state.writes], [0, 0, 0])
  } finally { await service.stop(); mock.timers.reset() }
})

test('the observation timer starts at twenty seconds, shares the active cycle and is removed by stop', async () => {
  mock.timers.enable({ apis: ['setInterval'], now: 0 })
  const { state, ledger, service } = fixture(true)
  const blocked = deferred()
  const read = ledger.tasks
  let started = 0
  ledger.tasks = async () => { started++; await blocked.promise; return read() }
  try {
    mock.timers.tick(19_999)
    await setImmediate()
    assert.equal(started, 0)
    mock.timers.tick(1)
    await setImmediate()
    assert.equal(started, 1, 'the timer itself starts the first observation')
    const active = service.refresh()
    mock.timers.tick(40_000)
    await setImmediate()
    blocked.resolve()
    await active
    assert.deepEqual([state.reads, state.calls.length], [1, 2])
    mock.timers.tick(20_000)
    await setImmediate()
    assert.equal(started, 2)
    assert.equal(state.reads, 2)
    await service.stop()
    mock.timers.tick(60_000)
    await service.refresh()
    assert.equal(state.reads, 2)
  } finally { blocked.resolve(); await service.stop(); mock.timers.reset() }
})

test('stop during the task read prevents queries and overlapping callers retain that read', async () => {
  const { state, ledger, service } = fixture()
  const blocked = deferred()
  const entered = deferred()
  let reads = 0
  ledger.tasks = async () => { reads++; entered.resolve(); await blocked.promise; return state.tasks }
  const active = service.refresh()
  try {
    await entered.promise
    assert.equal(service.refresh(), active)
    assert.equal(reads, 1)
    let finished = false
    const closing = service.stop().then(() => { finished = true })
    await setImmediate()
    assert.equal(finished, false)
    blocked.resolve()
    await Promise.all([active, closing])
    assert.deepEqual([state.calls.length, state.settings, state.writes], [0, 0, 0])
    await service.refresh()
    assert.equal(reads, 1)
  } finally { blocked.resolve(); await service.stop() }
})

test('a settings failure retains CLI siblings and the next explicit cycle can recover', async () => {
  const { state, inputs, service } = fixture()
  const blocked = deferred()
  const originalCli = inputs.cli
  const settings = inputs.settings
  inputs.cli = async args => { await blocked.promise; return originalCli(args) }
  inputs.settings = () => { throw new Error('settings failed') }
  const active = service.refresh()
  try {
    await setImmediate()
    assert.equal(service.refresh(), active)
    assert.equal(state.reads, 1)
    assert.equal(state.notes.length, 0, 'a failed branch does not release ownership early')
    blocked.resolve()
    await active
    assert.equal(state.writes, 0)
    assert.deepEqual(state.notes, ['agents failed: settings failed'])
    inputs.settings = settings
    await service.refresh()
    assert.equal(state.reads, 2)
    assert.equal(state.writes, 1)
  } finally { blocked.resolve(); await service.stop() }
})

test('stop waits for a failed environment sibling and does not commit its incomplete result', async () => {
  const { state, inputs, service } = fixture()
  const blocked = deferred()
  inputs.cli = args => {
    if (args[0] === 'terminal') throw new Error('terminal failed')
    return blocked.promise.then(() => ({ worktrees: [] }))
  }
  const active = service.refresh()
  try {
    await setImmediate()
    let finished = false
    const closing = service.stop().then(() => { finished = true })
    await setImmediate()
    assert.equal(finished, false)
    blocked.resolve()
    await Promise.all([active, closing])
    assert.equal(state.writes, 0)
    assert.equal(state.notes.length, 1)
    assert.ok(state.notes[0].includes('terminal failed'))
  } finally { blocked.resolve(); await service.stop() }
})

test('a failed settings branch cannot let stop finish while CLI reads are unresolved', async () => {
  const { state, inputs, service } = fixture()
  const blocked = deferred()
  const cli = inputs.cli
  inputs.cli = async args => { await blocked.promise; return cli(args) }
  inputs.settings = () => { throw new Error('settings failed') }
  const active = service.refresh()
  try {
    await setImmediate()
    let finished = false
    const closing = service.stop().then(() => { finished = true })
    await setImmediate()
    assert.equal(finished, false)
    blocked.resolve()
    await Promise.all([active, closing])
    assert.equal(state.writes, 0)
    assert.deepEqual(state.notes, ['agents failed: settings failed'])
  } finally { blocked.resolve(); await service.stop() }
})

test('stop cancels an unaccepted queued change but waits for an accepted commit', async () => {
  for (const accepted of [false, true]) {
    const { state, ledger, service } = fixture()
    const entered = deferred()
    const blocked = deferred()
    const commit = ledger.update
    ledger.update = async (change, actor) => {
      if (accepted) {
        await commit(change, actor)
        entered.resolve()
        await blocked.promise
      } else {
        entered.resolve()
        await blocked.promise
        await commit(change, actor)
      }
    }
    const active = service.refresh()
    try {
      await entered.promise
      assert.equal(service.refresh(), active)
      let finished = false
      const closing = service.stop().then(() => { finished = true })
      await setImmediate()
      assert.equal(finished, false)
      blocked.resolve()
      await Promise.all([active, closing])
      assert.equal(state.writes, accepted ? 1 : 0)
    } finally { blocked.resolve(); await service.stop() }
  }
})

test('failed ledger reads and writes are visible and release ownership for retry', async () => {
  for (const phase of ['read', 'write']) {
    const { state, ledger, service } = fixture()
    const read = ledger.tasks
    const write = ledger.update
    if (phase === 'read') ledger.tasks = async () => { throw new Error('read failed') }
    else ledger.update = async () => { throw new Error('write failed') }
    try {
      await service.refresh()
      assert.deepEqual(state.notes, [`agents failed: ${phase} failed`])
      ledger.tasks = read
      ledger.update = write
      await service.refresh()
      assert.equal(state.writes, 1)
    } finally { await service.stop() }
  }
})
