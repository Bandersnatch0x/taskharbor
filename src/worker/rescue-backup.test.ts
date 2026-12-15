import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { createHash } from 'node:crypto'
import { createWorker } from '../worker.ts'
import { importFile } from '../core/transfer.ts'
import { DEFAULT_PREFS } from '../core/prefs.ts'
import { MAX_TRANSFER_BYTES, TRANSFER_CHUNK_UNITS } from '../core/backup.ts'
import { readTodos, snapshotValue } from './snapshot-fixture.ts'
import { collections } from './collections.ts'
import type { Outcome } from '../protocol.ts'

const task = { id: 'legacy', text: 'First\n😀', createdAt: 1, done: false, futureField: { keep: true } }
const todos = [task, { unreadable: true }, { ...task, text: 'Second', createdAt: 2 }, task]
const prefs = { ...DEFAULT_PREFS, sort: 'manual' as const, extra: ['keep'] }
const activity = [{ id: 'event', todoId: task.id, at: 3, kind: 'updated', actor: 'user', title: 'First', list: 'default', extra: 'keep' }]
const target = {
  binding: { kind: 'workspace', projectId: 'proj', hostId: 'local', projectName: 'Project', workspaceId: 'id:work', workspaceName: 'Work' },
  path: '/project', environment: 'local', worktree: 'id:work'
}
const launches = [{
  preview: { id: 'launch', todoId: task.id, agent: 'claude', text: task.text, target, prompt: '😀'.repeat(40_000) },
  before: { text: task.text }, result: { id: 'launch', todoId: task.id, target, message: 'Unknown', state: 'unknown', canRecover: true }, extra: 'keep'
}]
const rescue = { format: 'taskharbor-rescue', version: 1, todos, prefs, activity, launches }
const source = JSON.stringify(rescue)

async function fixture(state: Record<string, unknown> = {}, beforeSet?: (key: string) => void | Promise<void>) {
  const host = mockHost({ storage: state as never })
  const mutations: string[] = []
  let read!: ReturnType<typeof collections>['read']
  const handle = createWorker(async () => ({ environments: [] }), { timers: false, inbox: { path: '/fixture', take: async () => undefined, ack: async () => undefined } })
  const worker = await mountWorker({ ...handle, default(orca) {
    read = collections(orca.storage).read
    handle.default({ ...orca, storage: { ...orca.storage,
      set: async (key, value) => {
        mutations.push(key)
        await beforeSet?.(key)
        await orca.storage.set(key, value)
      },
      delete: async key => { mutations.push(key); await orca.storage.delete(key) }
    } })
  } }, { host })
  await readTodos(worker)
  mutations.length = 0
  return { read, worker, mutations }
}

type Worker = Awaited<ReturnType<typeof fixture>>['worker']
async function upload(worker: Worker, data: string): Promise<string> {
  const started = await worker.request('import.begin', { length: data.length })
  assert.ok(started.ok)
  for (let offset = 0; offset < data.length; offset += TRANSFER_CHUNK_UNITS) {
    const chunk = data.slice(offset, offset + TRANSFER_CHUNK_UNITS)
    assert.deepEqual(await worker.request('import.append', { id: started.id, offset, chunk }), { ok: true, received: offset + chunk.length })
  }
  return started.id
}

test('rescue export is explicitly offered for duplicate IDs and preserves raw logical collections', async () => {
  const { read, worker, mutations } = await fixture({ todos, prefs, activity, launches })
  try {
    assert.deepEqual(await worker.request('backup.prepare'), { ok: false, error: 'Invalid backup to-dos.', rescueAvailable: true })
    const prepared = await worker.request('backup.prepare', { rescue: true })
    assert.ok(prepared.ok)
    let data = ''
    while (data.length < prepared.length) {
      const part: Outcome<{ chunk: string; next: number }> = await worker.request('backup.read', { id: prepared.id, offset: data.length })
      assert.ok(part.ok)
      assert.ok(part.chunk.length)
      assert.equal(part.next, data.length + part.chunk.length)
      data += part.chunk
    }
    assert.deepEqual(JSON.parse(data), rescue)
    assert.deepEqual(await read('todos'), todos)
    assert.deepEqual(mutations, [])
  } finally { await worker.deactivate() }
})

test('rescue preview retains its upload, cancel writes nothing, and confirmed retry restores exactly once', async () => {
  const { read, worker, mutations } = await fixture({ prefs: DEFAULT_PREFS, todos: [], activity: [], launches: [] })
  try {
    let transferId = await upload(worker, source)
    const prepared = await worker.request('import.preview', { transferId })
    assert.ok(prepared.ok)
    const preview = await snapshotValue(worker, prepared)
    assert.ok(preview)
    assert.deepEqual(preview.groups, [{ id: 'legacy', count: 3 }])
    assert.deepEqual([preview.todos, preview.prefs, preview.activity, preview.launches, preview.unresolved],
      [4, Object.keys(prefs).length, 1, 1, 2])
    assert.ok(preview.canRestore)
    await worker.request('transfer.release', { id: transferId })
    assert.deepEqual(mutations, [])

    transferId = await upload(worker, source)
    assert.ok(!(await worker.request('todo.import', { transferId, digest: 'wrong' })).ok)
    assert.deepEqual(mutations, [])
    const input = { transferId, digest: preview.digest }
    const [first, retry] = await Promise.all([worker.request('todo.import', input), worker.request('todo.import', input)])
    assert.ok(first.ok && first.rescued && !first.undo)
    assert.deepEqual(retry, first)
    const writeCount = mutations.length
    assert.deepEqual(await worker.request('todo.import', input), first)
    assert.equal(mutations.length, writeCount)
    assert.deepEqual(await read('todos'), todos)
    assert.deepEqual(await read('prefs'), prefs)
    assert.deepEqual(await read('activity'), activity)
    assert.deepEqual(await read('launches'), launches.map(entry => ({ ...entry, imported: true, result: { ...entry.result, canRecover: false } })))
    assert.ok(!(await worker.request('launch.recover', { id: 'launch' })).ok)

    transferId = await upload(worker, source)
    const reselected = await worker.request('import.preview', { transferId })
    assert.ok(reselected.ok && !(await snapshotValue(worker, reselected))?.canRestore)
    const refused = await worker.request('todo.import', { transferId, digest: preview.digest })
    assert.ok(!refused.ok && /empty ledger/.test(refused.error))
    assert.equal(mutations.length, writeCount)
  } finally { await worker.deactivate() }
})

test('rescue rejects invalid formats and collections, oversized UTF-8, and legacy readers reject the marker', async () => {
  const { worker, mutations } = await fixture()
  try {
    assert.throws(() => importFile(source, [], DEFAULT_PREFS.lists, 'default', () => 'new', 4, '2026-12-15'), /Unsupported JSON import format/)
    for (const invalid of [
      { ...rescue, format: 'other' }, { ...rescue, version: 2 }, { ...rescue, prefs: [] },
      { ...rescue, todos: {} }, { ...rescue, launches: [{}] }, { ...rescue, activity: ['bad'] }
    ]) assert.ok(!(await worker.request('todo.import', { source: JSON.stringify(invalid) })).ok)
    const oversized = source.replace('First', '😀'.repeat(MAX_TRANSFER_BYTES / 4))
    assert.ok(oversized.length < MAX_TRANSFER_BYTES)
    const transferId = await upload(worker, oversized)
    const result = await worker.request('import.preview', { transferId })
    assert.ok(!result.ok && /16 MiB/.test(result.error))
    const atLimit = source + ' '.repeat(MAX_TRANSFER_BYTES - new TextEncoder().encode(source).byteLength)
    const fits = await worker.request('import.preview', { source: atLimit })
    assert.ok(fits.ok && (await snapshotValue(worker, fits))?.canRestore)
    assert.deepEqual(mutations, [])
  } finally { await worker.deactivate() }
})

for (const format of ['taskharbor.collection', 'simple-todo.collection']) {
  test(`rescue rejects preferences marked ${format} before writing`, async () => {
    const { worker, mutations } = await fixture()
    try {
      const source = JSON.stringify({ ...rescue, prefs: { format, other: 'ordinary JSON value' } })
      const digest = createHash('sha256').update(source, 'utf16le').digest('hex')
      const refusal = { ok: false, error: 'Rescue backup preferences use a reserved storage format.' }
      assert.deepEqual(await worker.request('import.preview', { source }), refusal)
      assert.deepEqual(await worker.request('todo.import', { source, digest }), refusal)
      assert.deepEqual(mutations, [])
      assert.deepEqual(await snapshotValue(worker, await worker.request('prefs.snapshot')), DEFAULT_PREFS)
    } finally { await worker.deactivate() }
  })
}

test('duplicate IDs with malformed preferences do not offer rescue export', async () => {
  const { worker, mutations } = await fixture({ todos, prefs: [] })
  try {
    const refusal = { ok: false, error: 'Invalid rescue backup collections.' }
    assert.deepEqual(await worker.request('backup.prepare'), refusal)
    assert.deepEqual(await worker.request('backup.prepare', { rescue: true }), refusal)
    assert.deepEqual(mutations, [])
  } finally { await worker.deactivate() }
})

test('duplicate IDs do not offer a rescue file that exceeds the download limit', async () => {
  const { worker, mutations } = await fixture({ todos, prefs: { extra: '😀'.repeat(MAX_TRANSFER_BYTES / 4) } })
  try {
    const refusal = { ok: false, error: 'Backup exceeds the 16 MiB file limit.' }
    assert.deepEqual(await worker.request('backup.prepare'), refusal)
    assert.deepEqual(await worker.request('backup.prepare', { rescue: true }), refusal)
    assert.deepEqual(mutations, [])
  } finally { await worker.deactivate() }
})

test('rescue rejects a target changed after preview and rolls back a quota failure mid-transaction', async () => {
  const initial = { prefs: DEFAULT_PREFS, todos: [], activity: [], launches: [] }
  const { read, worker, mutations } = await fixture(initial, key => {
    if (key === 'launches') throw new Error('Storage quota exceeded')
  })
  try {
    const prepared = await worker.request('import.preview', { source })
    assert.ok(prepared.ok)
    const preview = await snapshotValue(worker, prepared)
    assert.ok(preview?.canRestore)
    const input = { source, digest: preview.digest }
    const failure = await worker.request('todo.import', input)
    assert.ok(!failure.ok && /quota/i.test(failure.error))
    for (const [key, value] of Object.entries(initial)) assert.deepEqual(await read(key), value)

    assert.ok((await worker.request('todo.import', { source: 'Concurrent task' })).ok)
    const before = mutations.length
    const refused = await worker.request('todo.import', input)
    assert.ok(!refused.ok && /empty ledger/.test(refused.error))
    assert.equal(mutations.length, before)
    assert.equal((await readTodos(worker)).length, 1)
  } finally { await worker.deactivate() }
})

test('rescue rechecks the target after a competing write ahead of it in the ledger queue', async () => {
  let writing!: () => void
  let resume!: () => void
  const entered = new Promise<void>(resolve => { writing = resolve })
  const gate = new Promise<void>(resolve => { resume = resolve })
  const { read, worker } = await fixture({}, async key => {
    if (key === 'prefs') { writing(); await gate }
  })
  try {
    const prepared = await worker.request('import.preview', { source })
    assert.ok(prepared.ok)
    const preview = await snapshotValue(worker, prepared)
    assert.ok(preview?.canRestore)
    const prefs = { ...DEFAULT_PREFS, sort: 'oldest' as const }
    const competing = worker.request('prefs.change', { before: DEFAULT_PREFS, after: prefs })
    await entered
    const restore = worker.request('todo.import', { source, digest: preview.digest })
    resume()
    assert.ok((await competing).ok)
    const refused = await restore
    assert.ok(!refused.ok && /empty ledger/.test(refused.error))
    assert.deepEqual(await read('prefs'), prefs)
    for (const key of ['todos', 'activity', 'launches']) assert.equal(await read(key), null)
  } finally { resume(); await worker.deactivate() }
})

test('only a duplicate-ID failure can offer rescue export', async () => {
  for (const state of [
    { todos: [task] },
    { todos, launches: [{}] },
    { todos: [...todos, { ...task, id: '' }] },
    { todos: [task, { ...task, text: '😀'.repeat(MAX_TRANSFER_BYTES / 4) }] }
  ]) {
    const { worker, mutations } = await fixture(state)
    try {
      const normal = await worker.request('backup.prepare')
      assert.ok(!('rescueAvailable' in normal))
      assert.ok(!(await worker.request('backup.prepare', { rescue: true })).ok)
      assert.deepEqual(mutations, [])
    } finally { await worker.deactivate() }
  }
})

test('unreadable tasks, historical records and custom raw preferences each make a target nonempty', async () => {
  const clean = await fixture()
  let digest: string
  try {
    const preview = await clean.worker.request('import.preview', { source })
    assert.ok(preview.ok)
    const summary = await snapshotValue(clean.worker, preview)
    assert.ok(summary?.canRestore)
    digest = summary.digest
  } finally { await clean.worker.deactivate() }
  for (const state of [{ todos: [null] }, { activity }, { launches }, { prefs: { unknown: 'keep' } }]) {
    const { worker, mutations } = await fixture(state)
    try {
      const prepared = await worker.request('import.preview', { source })
      assert.ok(prepared.ok && !(await snapshotValue(worker, prepared))?.canRestore)
      const refused = await worker.request('todo.import', { source, digest })
      assert.ok(!refused.ok && /empty ledger/.test(refused.error))
      assert.deepEqual(mutations, [])
    } finally { await worker.deactivate() }
  }
})
