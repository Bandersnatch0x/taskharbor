import type { OrcaWorkerApi } from 'orca/worker'
import { assert, hostError, mockHost, mountWorker, test } from 'orca/testing'
import { setImmediate } from 'node:timers/promises'
import { mock } from 'node:test'
import { startSkillMaintenance } from './skill-maintenance.ts'
import { syncSkill, type SkillSync } from './skill.ts'
import { lstat, mkdir, mkdtemp, readFile, readlink, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function deferred<T>() {
  let resolve: (value: T) => void = () => { throw new Error('Deferred not initialized') }
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

async function fixture(
  host: ReturnType<typeof mockHost>,
  synchronize: (enabled: boolean, receipt: string | null) => Promise<SkillSync>,
  automatic = false
) {
  let service: ReturnType<typeof startSkillMaintenance> | undefined
  const worker = await mountWorker({
    default(orca: OrcaWorkerApi) {
      service = startSkillMaintenance(orca, synchronize, automatic)
      orca.commands.register('taskharbor.summary', () => orca.settings.set('agentSkill', false))
    },
    deactivate: () => service?.stop()
  }, { host })
  if (!service) throw new Error('Worker did not activate maintenance')
  return { service, worker }
}

test('skill maintenance writes only after explicit opt-in and removes only receipt-owned files', async () => {
  for (const initial of [undefined, false, 'true', 1, null, true]) {
    const home = await mkdtemp(join(tmpdir(), 'taskharbor-optin-'))
    const file = join(home, '.agents', 'skills', 'taskharbor', 'SKILL.md')
    const bridge = join(home, '.claude', 'skills', 'taskharbor')
    const host = mockHost({ settings: initial === undefined ? {} : { agentSkill: initial } })
    await mkdir(join(home, '.claude', 'skills'), { recursive: true })
    const { service, worker } = await fixture(host, (enabled, receipt) => syncSkill(home, 'fixture managed skill', enabled, receipt), true)
    try {
      await service.refresh()
      if (initial === true) {
        assert.equal(await readFile(file, 'utf8'), 'fixture managed skill')
        assert.equal((await lstat(bridge)).isSymbolicLink(), true)
        assert.equal(await readlink(bridge), join('..', '..', '.agents', 'skills', 'taskharbor'))
        assert.equal(host.data().storage.skill, 'fixture managed skill')
      } else {
        await assert.rejects(lstat(join(home, '.agents')), /ENOENT/)
        assert.deepEqual(await readdir(join(home, '.claude', 'skills')), [])
        assert.equal(host.data().storage.skill, undefined)
      }
      await worker.command('taskharbor.summary')
      await service.refresh()
      await assert.rejects(lstat(file), /ENOENT/)
      await assert.rejects(lstat(bridge), /ENOENT/)
      assert.equal(host.data().storage.skill, undefined)
      assert.deepEqual(worker.refusals, [])
    } finally { await worker.deactivate(); await rm(home, { recursive: true, force: true }) }
  }
})

test('opting out preserves a user-installed or user-modified same-name skill and bridge', async () => {
  for (const modified of [false, true]) {
    const home = await mkdtemp(join(tmpdir(), 'taskharbor-user-skill-'))
    const file = join(home, '.agents', 'skills', 'taskharbor', 'SKILL.md')
    const bridge = join(home, '.claude', 'skills', 'taskharbor')
    await mkdir(join(home, '.claude', 'skills'), { recursive: true })
    if (!modified) {
      await mkdir(join(home, '.agents', 'skills', 'taskharbor'), { recursive: true })
      await mkdir(bridge)
      await writeFile(file, 'user skill')
      await writeFile(join(bridge, 'SKILL.md'), 'user bridge')
    }
    const host = mockHost({ settings: { agentSkill: true } })
    const { service, worker } = await fixture(host, (enabled, receipt) => syncSkill(home, 'fixture managed skill', enabled, receipt))
    try {
      await service.refresh()
      if (modified) await writeFile(file, 'user skill')
      await worker.command('taskharbor.summary')
      await service.refresh()
      assert.equal(await readFile(file, 'utf8'), 'user skill')
      assert.equal(await readFile(join(bridge, 'SKILL.md'), 'utf8'), modified ? 'user skill' : 'user bridge')
      assert.equal((await lstat(bridge)).isSymbolicLink(), modified)
      assert.equal(host.data().storage.skill, undefined)
      assert.deepEqual(worker.refusals, [])
    } finally { await worker.deactivate(); await rm(home, { recursive: true, force: true }) }
  }
})

test('skill refresh coalesces changes, serializes ownership and suppresses only adjacent notes', async () => {
  const first = deferred<SkillSync>()
  const host = mockHost({ settings: { agentSkill: true } })
  const calls: [boolean, string | null][] = []
  let notes = ['fixture warning']
  const { service, worker } = await fixture(host, async (enabled, receipt) => {
    calls.push([enabled, receipt])
    return calls.length === 1 ? first.promise : { written: 'installed', notes }
  })
  try {
    const active = service.refresh()
    await setImmediate()
    const queued = [service.refresh(), service.refresh(), service.refresh()]
    assert.deepEqual(calls, [[true, null]])
    await worker.command('taskharbor.summary')
    first.resolve({ written: 'installed', notes })
    await Promise.all([active, ...queued])
    assert.deepEqual(calls, [[true, null], [false, 'installed']])
    assert.equal(host.data().storage.skill, 'installed')
    assert.equal(worker.logs.filter(line => line === 'fixture warning').length, 1)
    notes = []
    await service.refresh()
    notes = ['fixture warning']
    await service.refresh()
    assert.equal(worker.logs.filter(line => line === 'fixture warning').length, 2)
  } finally { first.resolve({ written: 'installed', notes }); await worker.deactivate() }
})

test('stop before settings or receipt completes never begins filesystem synchronization', async () => {
  for (const blocked of ['settings.get', 'storage.get']) {
    const gate = deferred<{}>()
    let waiting = false
    let syncs = 0
    const host = mockHost({ results: { [blocked]: async () => {
      waiting = true
      await gate.promise
      return blocked === 'settings.get' ? { settings: { agentSkill: true } } : { value: null }
    } } })
    const { service, worker } = await fixture(host, async () => { syncs++; return { written: 'new', notes: [] } })
    const active = service.refresh()
    await setImmediate()
    assert.ok(waiting)
    const stopped = service.stop()
    gate.resolve({})
    await Promise.all([active, stopped])
    await service.refresh()
    assert.equal(syncs, 0)
    assert.equal(host.data().storage.skill, undefined)
    await worker.deactivate()
  }
})

test('stop drains an already-started skill change and its receipt, dropping queued refreshes', async () => {
  const operation = deferred<SkillSync>()
  const save = deferred<{ ok: true }>()
  let writing = false
  let count = 0
  const host = mockHost({ results: { 'storage.set': async () => { writing = true; await save.promise; return { ok: true } } } })
  const { service, worker } = await fixture(host, async () => { count++; return operation.promise })
  const active = service.refresh()
  await setImmediate()
  const queued = service.refresh()
  let stopped = false
  const closing = service.stop().then(() => { stopped = true })
  operation.resolve({ written: 'installed-before-stop', notes: [] })
  await setImmediate()
  assert.ok(writing)
  assert.equal(stopped, false)
  save.resolve({ ok: true })
  await Promise.all([active, queued, closing])
  assert.equal(count, 1)
  assert.equal(stopped, true)
  assert.ok(worker.logs.includes('installed the agent skill'))
  await service.refresh()
  assert.equal(count, 1)
  await worker.deactivate()
})

test('failed receipt writes retry the pending result before any new synchronization', async () => {
  let fail = true
  let saves = 0
  let syncs = 0
  let persisted: string | null = null
  const receipts: (string | null)[] = []
  const host = mockHost({ results: { 'storage.get': () => ({ value: persisted }), 'storage.set': (input: { value: string }) => {
    saves++
    if (fail) throw hostError('unavailable', 'receipt unavailable')
    persisted = input.value
    return { ok: true }
  } } })
  const { service, worker } = await fixture(host, async (_enabled, receipt) => { syncs++; receipts.push(receipt); return { written: 'owned', notes: [] } })
  try {
    await service.refresh()
    assert.equal(syncs, 1)
    assert.equal(saves, 1)
    assert.ok(worker.logs.some(line => line.includes('receipt unavailable')))
    assert.ok(!worker.logs.includes('installed the agent skill'))
    await service.refresh()
    assert.equal(syncs, 1)
    assert.equal(saves, 2)
    fail = false
    await service.refresh()
    assert.equal(syncs, 2)
    assert.equal(saves, 3)
    assert.deepEqual(receipts, [null, 'owned'])
  } finally { fail = false; await service.refresh(); await worker.deactivate() }
})

test('stop reports an unpersisted receipt instead of declaring a successful shutdown', async () => {
  const host = mockHost({ results: { 'storage.delete': () => { throw hostError('unavailable', 'receipt delete failed') } }, storage: { skill: 'owned' } })
  const { service, worker } = await fixture(host, async () => ({ written: null, notes: [] }))
  await service.refresh()
  const closing = service.stop()
  assert.equal(service.stop(), closing)
  await assert.rejects(closing, /receipt delete failed/)
  await assert.rejects(worker.deactivate(), /receipt delete failed/)
})

test('automatic repair owns startup and interval, while manual mode keeps settings events', async () => {
  mock.timers.enable({ apis: ['setInterval'], now: 0 })
  try {
    for (const automatic of [false, true]) {
      let calls = 0
      const settings: boolean[] = []
      const host = mockHost()
      const { service, worker } = await fixture(host, async enabled => { calls++; settings.push(enabled); return { written: null, notes: [] } }, automatic)
      await setImmediate()
      assert.equal(calls, automatic ? 1 : 0)
      mock.timers.tick(60_000)
      await setImmediate()
      assert.equal(calls, automatic ? 2 : 0)
      await worker.command('taskharbor.summary')
      await setImmediate()
      assert.equal(calls, automatic ? 3 : 1)
      assert.equal(settings.at(-1), false)
      await service.refresh()
      const beforeStop = calls
      await worker.deactivate()
      mock.timers.tick(60_000)
      await service.refresh()
      await setImmediate()
      assert.equal(calls, beforeStop)
    }
  } finally { mock.timers.reset() }
})

test('a failed file operation releases the flight for a later explicit refresh', async () => {
  let fail = true
  let calls = 0
  const host = mockHost()
  const { service, worker } = await fixture(host, async () => {
    calls++
    if (fail) throw new Error('filesystem unavailable')
    return { written: 'recovered', notes: [] }
  })
  try {
    await service.refresh()
    assert.equal(calls, 1)
    assert.deepEqual(host.callsOf('storage.set'), [])
    assert.ok(worker.logs.some(line => line.includes('filesystem unavailable')))
    fail = false
    await service.refresh()
    assert.equal(calls, 2)
    assert.equal(host.data().storage.skill, 'recovered')
  } finally { await worker.deactivate() }
})

test('failed settings and receipt reads never manufacture filesystem ownership', async () => {
  for (const blocked of ['settings.get', 'storage.get']) {
    let syncs = 0
    const host = mockHost({ results: { [blocked]: () => { throw hostError('unavailable', blocked + ' offline') } } })
    const { service, worker } = await fixture(host, async () => { syncs++; return { written: null, notes: [] } })
    try {
      await service.refresh()
      assert.equal(syncs, 0)
      if (blocked === 'settings.get') assert.deepEqual(host.callsOf('storage.get'), [])
      assert.ok(worker.logs.some(line => line.includes(blocked + ' offline')))
    } finally { await worker.deactivate() }
  }
})

test('unsubscribe failure cannot abandon a running filesystem operation or its durable receipt', async () => {
  const pending = deferred<SkillSync>()
  const entered = deferred<void>()
  const host = mockHost()
  let service: ReturnType<typeof startSkillMaintenance> | undefined
  const worker = await mountWorker({
    default(orca: OrcaWorkerApi) {
      service = startSkillMaintenance({ ...orca, settings: { ...orca.settings, onDidChange(listener) {
        const watch = orca.settings.onDidChange(listener)
        return { dispose() { watch.dispose(); throw new Error('fixture unsubscribe failed') } }
      } } }, async () => { entered.resolve(); return pending.promise }, false)
    }
  }, { host })
  if (!service) throw new Error('Worker did not activate maintenance')
  const maintenance = service
  const active = maintenance.refresh()
  try {
    await entered.promise
    let finished = false
    const closing = Promise.resolve().then(() => maintenance.stop()).then(
      () => { finished = true; return undefined },
      (error: unknown) => { finished = true; return error }
    )
    await setImmediate()
    assert.equal(finished, false)
    pending.resolve({ written: 'committed-after-unsubscribe-error', notes: [] })
    const [error] = await Promise.all([closing, active])
    assert.ok(error instanceof Error && error.message.includes('fixture unsubscribe failed'))
    assert.equal(host.data().storage.skill, 'committed-after-unsubscribe-error')
    await assert.rejects(() => maintenance.stop(), /fixture unsubscribe failed/)
  } finally {
    pending.resolve({ written: 'committed-after-unsubscribe-error', notes: [] })
    await active
    await worker.deactivate()
  }
})
