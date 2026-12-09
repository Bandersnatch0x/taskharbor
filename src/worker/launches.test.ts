import { readTodos, snapshotValue } from './snapshot-fixture.ts'
import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { createWorker } from '../worker.ts'
import { patchBetween } from '../core/todo-changes.ts'
import { exportJson, importFile } from '../core/transfer.ts'
import type { Todo } from '../core/types.ts'
import { OrcaCliError, type OrcaCli } from './cli.ts'
import { fullBackup, TRANSFER_CHUNK_UNITS } from '../core/backup.ts'
import type { StoredLaunch } from '../core/launch-journal.ts'

const binding = { kind: 'workspace' as const, hostId: 'ssh:build', projectId: 'p', projectName: 'Web', workspaceId: 'identity:wt2:test:11111111-2222-3333-4444-555555555555', workspaceName: 'Fix' }
const target = { hostId: binding.hostId, projectId: binding.projectId, workspaceId: binding.workspaceId }
const original: Todo = { id: 'task', text: 'Review `$(secret)`\n--agent=other', done: false, createdAt: 1, binding }
const project = { id: 'p', name: 'Web', hostId: binding.hostId, kind: 'git', path: '/repo' }
const workspace = { id: binding.workspaceId, name: 'Fix', hostId: binding.hostId, projectId: 'p', kind: 'worktree', path: '/repo/fix', branch: 'fix', project: 'Web' }
const address = { environment: 'local', worktree: binding.workspaceId }
const shown = { worktree: { id: 'resolved-worktree', hostId: binding.hostId, path: workspace.path, address, environment: { id: 'local', name: 'local' } } }
const chat = { worktreeId: binding.workspaceId, operationId: 'native-operation', outcome: { kind: 'structured', handle: 'agent_real', sessionId: 'real-chat' }, receipt: { mode: 'structured', detail: 'Started a chat.' }, prompt: { delivery: 'submit', outcome: 'journaled', messageId: 'real-message' } }
const quiet = { timers: false, now: () => 100, inbox: { path: '/fixture/inbox', take: async () => undefined, ack: async () => undefined } }
function fixture(todo: Todo = original) {
  return mockHost({ storage: { todos: [todo] as never }, settings: { promptPrefix: 'Task brief' }, results: {
    'project.list': { projects: [project], truncated: false }, 'workspace.list': { workspaces: [workspace], truncated: false }
  } })
}
function commandFixture(answer: () => unknown | Promise<unknown> = () => chat) {
  const calls: string[][] = []
  const cli: OrcaCli = async args => {
    calls.push([...args])
    if (args[0] === 'worktree' && args[1] === 'show') return shown
    if (args[0] === 'agent' && args[1] === 'launch') return answer()
    throw new Error(`Unexpected CLI command: ${args[0]} ${args[1]}`)
  }
  return { cli, calls, launches: () => calls.filter(args => args[0] === 'agent' && args[1] === 'launch') }
}

for (const large of [false, true]) test(`launch.list returns ${large ? 'chunked' : 'inline'} results without exposing launch previews`, async () => {
  const host = fixture()
  const commands = commandFixture()
  const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
  const oldTarget = { binding, path: workspace.path, environment: 'local', worktree: binding.workspaceId }
  const entry: StoredLaunch = { preview: { id: 'historical', todoId: 'old-task', agent: 'codex', text: 'Old task', prompt: 'Private launch prompt', target: oldTarget },
    before: { text: 'Old task' }, result: { id: 'historical', todoId: 'old-task', target: oldTarget, state: 'unknown', message: large ? '启动结果😀'.repeat(40_000) : 'Unresolved result' } }
  try {
    assert.deepEqual(await worker.request('launch.list'), { ok: true, value: [] })
    const source = fullBackup([], [], { activity: [], launches: [entry] }, 10)
    const upload = await worker.request('import.begin', { length: source.length })
    assert.ok(upload.ok)
    for (let offset = 0; offset < source.length; offset += TRANSFER_CHUNK_UNITS) assert.ok((await worker.request('import.append', { id: upload.id, offset, chunk: source.slice(offset, offset + TRANSFER_CHUNK_UNITS) })).ok)
    assert.ok((await worker.request('todo.import', { transferId: upload.id })).ok)
    assert.ok((await worker.request('transfer.release', { id: upload.id })).ok)
    const listed = await worker.request('launch.list')
    assert.ok(listed.ok)
    assert.equal('transfer' in listed, large)
    assert.deepEqual(await snapshotValue(worker, listed), [{ ...entry.result, canRecover: false }])
    if ('transfer' in listed) assert.equal((await worker.request('backup.read', { id: listed.transfer.id, offset: 0 })).ok, false)
    assert.equal(commands.calls.length, 0)
  } finally { await worker.deactivate() }
})

test('launch.list preserves the to-do read error before inspecting a malformed launch journal', async () => {
  const brokenTodos = { format: 'taskharbor.collection', revision: '11111111-2222-4333-8444-555555555555', chunks: 1, units: 1 }
  const host = mockHost({ storage: { todos: brokenTodos, launches: [{ invalid: true }] } })
  const commands = commandFixture()
  const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
  try {
    assert.deepEqual(await worker.request('launch.list'), { ok: false, error: 'Collection todos has a missing or invalid chunk. No empty replacement was created.' })
    assert.deepEqual(host.data().storage.todos, brokenTodos)
    assert.deepEqual(host.data().storage.launches, [{ invalid: true }])
    assert.equal(commands.calls.length, 0)
  } finally { await worker.deactivate() }
})

test('new launches append to a sharded journal without dropping unknown history or duplicating execution', async () => {
  const host = fixture()
  const commands = commandFixture()
  const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
  const oldTarget = { binding, path: workspace.path, environment: 'local', worktree: binding.workspaceId }
  const old: StoredLaunch = { preview: { id: 'historical', todoId: 'old-task', agent: 'codex', text: 'Old task', prompt: 'Old prompt '.repeat(40_000), target: oldTarget },
    before: { text: 'Old task' }, result: { id: 'historical', todoId: 'old-task', target: oldTarget, state: 'unknown', message: 'Unresolved historical result' } }
  const source = fullBackup([], [], { activity: [], launches: [old] }, 10)
  try {
    const upload = await worker.request('import.begin', { length: source.length })
    assert.ok(upload.ok)
    for (let offset = 0; offset < source.length; offset += TRANSFER_CHUNK_UNITS) assert.ok((await worker.request('import.append', { id: upload.id, offset, chunk: source.slice(offset, offset + TRANSFER_CHUNK_UNITS) })).ok)
    assert.ok((await worker.request('todo.import', { transferId: upload.id })).ok)
    await worker.request('transfer.release', { id: upload.id })
    const preview = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
    assert.ok(preview.ok)
    const result = await worker.request('launch.submit', { id: preview.preview.id })
    assert.ok(result.ok && result.result.state === 'launched')
    assert.deepEqual(await worker.request('launch.submit', { id: preview.preview.id }), result)
    assert.equal(commands.launches().length, 1)
    const saved = await worker.request('backup.prepare')
    assert.ok(saved.ok)
    const backup: { launches: StoredLaunch[] } = await snapshotValue(worker, { transfer: saved })
    assert.equal(backup.launches.length, 2)
    assert.equal(backup.launches[0].preview.prompt, old.preview.prompt)
    assert.equal(backup.launches[0].result.state, 'unknown')
    assert.equal(backup.launches[1].result.state, 'launched')
    assert.ok(!Array.isArray(host.data().storage.launches))
  } finally { await worker.deactivate() }
})

test('preview shows the actual prompt and route; duplicate confirmations start one new chat and survive restart', async () => {
  const host = fixture()
  const commands = commandFixture()
  const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
  let id = ''
  try {
    const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
    assert.ok(prepared.ok)
    id = prepared.preview.id
    assert.equal(prepared.preview.prompt, `Task brief\n\n${original.text}`)
    assert.deepEqual(prepared.preview.target, { binding, path: workspace.path, environment: 'local', worktree: binding.workspaceId, resolvedId: 'resolved-worktree' })
    assert.equal(commands.launches().length, 0)
    const again = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
    assert.ok(again.ok && again.preview.id === id)
    const [first, second] = await Promise.all([worker.request('launch.submit', { id }), worker.request('launch.submit', { id })])
    assert.deepEqual(first, second)
    assert.ok(first.ok && first.result.state === 'launched')
    assert.equal(first.result.receipt?.outcome.kind, 'structured')
    assert.deepEqual(commands.launches(), [['agent', 'launch', '--environment=local', `--worktree=${binding.workspaceId}`, '--agent=codex', `--prompt=Task brief\n\n${original.text}`, '--focus']])
    const [todo] = await readTodos(worker)
    assert.deepEqual(todo.agent, { sessionId: 'real-chat', hostId: binding.hostId, workspaceId: binding.workspaceId, title: 'codex', sentAt: 100 })
    assert.equal(todo.launch?.outcome.kind, 'structured')
    assert.equal(todo.done, false)
    assert.deepEqual(importFile(exportJson([todo], [], 100), [], [], 'default', () => 'unused', 101, '2026-11-19').todos, [todo])
  } finally { await worker.deactivate() }
  const restarted = await mountWorker(createWorker(commands.cli, quiet), { host })
  try {
    const result = await restarted.request('launch.submit', { id })
    assert.ok(result.ok && result.result.state === 'launched')
    assert.equal(commands.launches().length, 1)
    assert.equal(host.callsOf('agent.launch').length, 0)
    assert.equal(host.callsOf('terminal.sendText').length, 0)
  } finally { await restarted.deactivate() }
})

test('launch preparation rejects a duplicate legacy task ID before resolving or launching a target', async () => {
  const duplicate = { ...original, text: 'Second record with the same ID' }
  const host = mockHost({ storage: { todos: [original, duplicate] as never }, results: {
    'project.list': { projects: [project], truncated: false }, 'workspace.list': { workspaces: [workspace], truncated: false }
  } })
  const commands = commandFixture()
  const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
  try {
    assert.equal((await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })).ok, false)
    assert.deepEqual(commands.calls, [])
    assert.deepEqual(host.data().storage.todos, [original, duplicate])
  } finally { await worker.deactivate() }
})

test('验收条件进入实际Prompt，修改后拒绝旧预览，备份保留确认时标准', async () => {
  const todo = { ...original, acceptance: '- [ ] 保存不丢失' }
  const host = fixture(todo)
  const commands = commandFixture()
  const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
  try {
    const first = await worker.request('launch.prepare', { todoId: todo.id, target, agent: 'codex' })
    assert.ok(first.ok)
    assert.equal(first.preview.prompt, `Task brief\n\n${todo.text}\n\n## 验收条件\n${todo.acceptance}`)
    const changed = { ...todo, acceptance: '- [ ] 新验收标准' }
    const patch = patchBetween(todo, changed)!
    assert.ok((await worker.request('todo.change', { changes: [patch] })).ok)
    const rejected = await worker.request('launch.submit', { id: first.preview.id })
    assert.equal(rejected.ok, false)
    assert.equal(commands.launches().length, 0)
    const next = await worker.request('launch.prepare', { todoId: todo.id, target, agent: 'codex' })
    assert.ok(next.ok)
    assert.ok((await worker.request('launch.submit', { id: next.preview.id })).ok)
    assert.equal(commands.launches()[0].find(arg => arg.startsWith('--prompt=')), `--prompt=${next.preview.prompt}`)
    const saved = await worker.request('backup.prepare')
    assert.ok(saved.ok)
    const backup: { todos: Todo[]; launches: StoredLaunch[] } = await snapshotValue(worker, { transfer: saved })
    assert.equal(backup.todos[0].acceptance, changed.acceptance)
    assert.equal(backup.launches[0].before.acceptance, changed.acceptance)
  } finally { await worker.deactivate() }
})

test('the canonical worktree id the host echoes back still records the launch receipt', async () => {
  const host = fixture()
  const commands = commandFixture(() => ({ ...chat, worktreeId: 'resolved-worktree' }))
  const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
  try {
    const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
    assert.ok(prepared.ok)
    const result = await worker.request('launch.submit', { id: prepared.preview.id })
    assert.ok(result.ok && result.result.state === 'launched')
    assert.equal(result.result.receipt?.outcome.kind, 'structured')
    const [todo] = await readTodos(worker)
    assert.equal(todo.agent?.sessionId, 'real-chat')
  } finally { await worker.deactivate() }
})

test('unknown outcomes, mismatched worktrees and absent receipts never trigger a fresh launch after restart', async () => {
  for (const answer of [undefined, { ...chat, worktreeId: 'other' }, new Error('reply lost')]) {
    const host = fixture()
    const commands = commandFixture(() => { if (answer instanceof Error) throw answer; return answer })
    const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
    const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
    assert.ok(prepared.ok)
    try {
      const result = await worker.request('launch.submit', { id: prepared.preview.id })
      assert.ok(result.ok && result.result.state === 'unknown')
      assert.deepEqual((await readTodos(worker))[0], original)
    } finally { await worker.deactivate() }
    const restarted = await mountWorker(createWorker(commands.cli, quiet), { host })
    try {
      const result = await restarted.request('launch.submit', { id: prepared.preview.id })
      assert.ok(result.ok && result.result.state === 'unknown')
      assert.equal((await restarted.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })).ok, false)
      assert.equal(commands.launches().length, 1)
    } finally { await restarted.deactivate() }
  }
})

test('missing, ambiguous, hidden, offline and folder targets fail before launch', async () => {
  for (const situation of ['missing', 'ambiguous', 'hidden', 'offline', 'folder', 'wrong-host', 'wrong-path', 'no-address']) {
    const host = fixture()
    const commands = commandFixture()
    if (situation === 'missing') host.respond('workspace.list', { workspaces: [], truncated: false })
    if (situation === 'ambiguous') host.respond('workspace.list', { workspaces: [workspace, { ...workspace, hostId: 'local' }], truncated: false })
    if (situation === 'hidden') host.respond('project.list', { projects: [{ ...project, hidden: true }], truncated: false })
    if (situation === 'offline') host.respond('workspace.list', { workspaces: [workspace], truncated: true })
    if (situation === 'folder') host.respond('workspace.list', { workspaces: [{ ...workspace, kind: 'folder' }], truncated: false })
    const cli: OrcaCli = args => args[0] === 'worktree' && ['wrong-host', 'wrong-path', 'no-address'].includes(situation)
      ? Promise.resolve({ worktree: { ...shown.worktree, ...(situation === 'wrong-host' ? { hostId: 'local' } : situation === 'wrong-path' ? { path: '/other' } : { address: null }) } }) : commands.cli(args)
    const worker = await mountWorker(createWorker(cli, quiet), { host })
    try {
      assert.equal((await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })).ok, false, situation)
      assert.equal(commands.launches().length, 0)
      assert.deepEqual((await readTodos(worker))[0], original)
    } finally { await worker.deactivate() }
  }
})

test('changes after preview refuse submission before any effect; expired and forged tokens cannot launch', async () => {
  for (const situation of ['text', 'binding', 'done', 'target', 'expired']) {
    const host = fixture()
    const commands = commandFixture()
    let clock = 100
    const worker = await mountWorker(createWorker(commands.cli, { ...quiet, now: () => clock }), { host })
    try {
      const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
      assert.ok(prepared.ok)
      if (situation === 'text' || situation === 'binding') {
        const changed = situation === 'text' ? { ...original, text: 'Changed' } : { ...original, binding: { ...binding, workspaceId: 'other' } }
        await worker.request('todo.change', { changes: [patchBetween(original, changed)!] })
      }
      if (situation === 'done') await worker.request('todo.complete', { id: original.id, done: true })
      if (situation === 'target') host.respond('workspace.list', { workspaces: [], truncated: false })
      if (situation === 'expired') clock += 10 * 60_000
      assert.equal((await worker.request('launch.submit', { id: prepared.preview.id })).ok, false)
      assert.equal((await worker.request('launch.submit', { id: 'forged' })).ok, false)
      assert.equal(commands.launches().length, 0)
    } finally { await worker.deactivate() }
  }
})

test('late launch receipts preserve text edits and never overwrite a new binding', async () => {
  for (const rebind of [false, true]) {
    const host = fixture()
    let release = () => {}
    let started = () => {}
    const began = new Promise<void>(resolve => { started = resolve })
    const waiting = new Promise<void>(resolve => { release = resolve })
    const commands = commandFixture(async () => { started(); await waiting; return chat })
    const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
    try {
      const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
      assert.ok(prepared.ok)
      const running = worker.request('launch.submit', { id: prepared.preview.id })
      await began
      const changed = { ...original, text: 'Human edit while launching', ...(rebind ? { binding: { ...binding, workspaceId: 'new' } } : {}) }
      await worker.request('todo.change', { changes: [patchBetween(original, changed)!] })
      release()
      assert.ok((await running).ok)
      const [todo] = await readTodos(worker)
      assert.equal(todo.text, changed.text)
      assert.equal(!!todo.launch, !rebind)
      assert.deepEqual(todo.binding, changed.binding)
    } finally { release(); await worker.deactivate() }
  }
})

test('claim failure starts nothing; receipt save failure retries persistence without launching again', async () => {
  for (const failAt of ['claim', 'receipt', 'association']) {
    const host = fixture()
    const commands = commandFixture()
    const handle = createWorker(commands.cli, quiet)
    let fail = true
    let journalWrites = 0
    const worker = await mountWorker({ default(orca) {
      handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
        if (key === 'launches') journalWrites++
        if (fail && (failAt === 'claim' && key === 'launches' && journalWrites === 1 || failAt === 'receipt' && key === 'launches' && journalWrites === 2 || failAt === 'association' && key === 'todos')) throw new Error('Storage unavailable')
        await orca.storage.set(key, value)
      } } })
    } }, { host })
    try {
      const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
      assert.ok(prepared.ok)
      assert.equal((await worker.request('launch.submit', { id: prepared.preview.id })).ok, false)
      assert.equal(commands.launches().length, failAt === 'claim' ? 0 : 1)
      fail = false
      const result = await worker.request('launch.submit', { id: prepared.preview.id })
      assert.ok(result.ok && result.result.state === 'launched')
      assert.equal(commands.launches().length, 1)
      assert.ok((await readTodos(worker))[0].launch)
    } finally { await handle.deactivate(); await worker.deactivate() }
  }
})

test('restart repairs a durable receipt association without invoking the Agent again', async () => {
  const host = fixture()
  const commands = commandFixture()
  const handle = createWorker(commands.cli, quiet)
  let fail = true
  let id = ''
  const worker = await mountWorker({ default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
      if (fail && key === 'todos') throw new Error('Association unavailable')
      await orca.storage.set(key, value)
    } } })
  } }, { host })
  try {
    const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
    assert.ok(prepared.ok)
    id = prepared.preview.id
    assert.equal((await worker.request('launch.submit', { id })).ok, false)
    assert.equal(commands.launches().length, 1)
    assert.equal((host.data().storage.launches as unknown as StoredLaunch[])[0].result.state, 'launched')
    assert.equal((await readTodos(worker))[0].launch, undefined)
  } finally { fail = false; await handle.deactivate(); await worker.deactivate() }
  const restarted = await mountWorker(createWorker(commands.cli, quiet), { host })
  try {
    const recovered = await restarted.request('launch.recover', { id })
    assert.ok(recovered.ok && recovered.result.state === 'launched')
    assert.equal((await readTodos(restarted))[0].launch?.id, id)
    assert.equal(commands.launches().length, 1)
  } finally { await restarted.deactivate() }
})

test('a malformed launch journal is surfaced instead of being cleared and permitting another launch', async () => {
  const host = mockHost({ storage: { todos: [original] as never, launches: [{ result: { state: 'unknown' } }] } })
  const commands = commandFixture()
  const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
  try {
    assert.equal((await worker.request('launch.list')).ok, false)
    assert.equal((await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })).ok, false)
    assert.equal((await worker.request('launch.submit', { id: 'forged' })).ok, false)
    assert.equal(commands.launches().length, 0)
    assert.deepEqual(host.data().storage.launches, [{ result: { state: 'unknown' } }])
  } finally { await worker.deactivate() }
})

test('native pre-launch refusal records no association and unknown recovery IDs remain inspectable', async () => {
  for (const unknown of [false, true]) {
    const host = fixture()
    const commands = commandFixture(() => { throw new OrcaCliError('Refusal', unknown ? 'agent_session_operation_unknown' : 'invalid_argument', unknown ? { launchOutcome: 'unknown', operationId: 'native-operation' } : undefined) })
    const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
    try {
      const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
      assert.ok(prepared.ok)
      const result = await worker.request('launch.submit', { id: prepared.preview.id })
      assert.ok(result.ok)
      assert.equal(result.result.state, unknown ? 'unknown' : 'failed')
      assert.equal(result.result.operationId, unknown ? 'native-operation' : undefined)
      assert.equal((await readTodos(worker))[0].launch, undefined)
      assert.equal((await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })).ok, !unknown)
      assert.equal(commands.launches().length, 1)
    } finally { await worker.deactivate() }
  }
})

test('explicit recovery after restart replays only the original native operation and exact arguments', async () => {
  const operationId = '1795096800000-0123456789abcdef0123456789abcdef'
  const host = fixture()
  const calls: { args: readonly string[]; cwd?: string }[] = []
  let first = true
  const cli: OrcaCli = async (args, options) => {
    if (args[0] === 'worktree') return shown
    calls.push({ args: [...args], cwd: options?.cwd })
    if (first) {
      first = false
      throw new OrcaCliError('reply lost', 'agent_session_operation_unknown', { launchOutcome: 'unknown', operationId })
    }
    return { ...chat, operationId }
  }
  const worker = await mountWorker(createWorker(cli, quiet), { host })
  const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
  assert.ok(prepared.ok)
  const id = prepared.preview.id
  try {
    const result = await worker.request('launch.submit', { id })
    assert.ok(result.ok && result.result.state === 'unknown' && result.result.canRecover)
  } finally { await worker.deactivate() }
  const restarted = await mountWorker(createWorker(cli, quiet), { host })
  try {
    await restarted.request('launch.submit', { id })
    assert.equal(calls.length, 1)
    const [firstRecovery, duplicate] = await Promise.all([restarted.request('launch.recover', { id }), restarted.request('launch.recover', { id })])
    assert.deepEqual(firstRecovery, duplicate)
    assert.ok(firstRecovery.ok && firstRecovery.result.state === 'launched')
    assert.deepEqual(calls[1], { args: [...calls[0].args, `--retry-launch=${operationId}`], cwd: calls[0].cwd })
    assert.equal(calls[0].cwd, process.cwd())
    assert.equal(calls.length, 2)
    await restarted.request('launch.recover', { id })
    assert.equal(calls.length, 2)
    assert.equal((await readTodos(restarted))[0].agent?.sessionId, 'real-chat')
  } finally { await restarted.deactivate() }
})

test('recovery without an ID, after rebind, and expired native replay never become fresh launches', async () => {
  for (const situation of ['no-id', 'rebound', 'criteria-changed', 'expired']) {
    const host = fixture()
    const operationId = '1795096800000-0123456789abcdef0123456789abcdef'
    let count = 0
    const commands = commandFixture(() => {
      count++
      throw new OrcaCliError(count === 1 ? 'lost' : 'expired', count === 1 ? 'agent_session_operation_unknown' : 'agent_session_operation_expired', count === 1 && situation !== 'no-id' ? { operationId, launchOutcome: 'unknown' } : undefined)
    })
    const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
    try {
      const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
      assert.ok(prepared.ok)
      await worker.request('launch.submit', { id: prepared.preview.id })
      if (situation === 'rebound') await worker.request('todo.change', { changes: [patchBetween(original, { ...original, binding: { ...binding, workspaceId: 'other' } })!] })
      if (situation === 'criteria-changed') assert.ok((await worker.request('todo.change', { changes: [patchBetween(original, { ...original, acceptance: 'New criteria' })!] })).ok)
      const result = await worker.request('launch.recover', { id: prepared.preview.id })
      if (situation === 'expired') assert.ok(result.ok && result.result.state === 'unknown')
      else assert.equal(result.ok, false)
      assert.equal(count, situation === 'expired' ? 2 : 1)
      if (situation === 'expired') assert.ok(commands.launches()[1].includes(`--retry-launch=${operationId}`))
      assert.equal((await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })).ok, false)
    } finally { await worker.deactivate() }
  }
})

test('terminal delivery is tracked distinctly and an undelivered prompt never becomes a task Agent link', async () => {
  for (const promptOutcome of ['handed-to-terminal', 'not-delivered']) {
    const host = fixture()
    const commands = commandFixture(() => ({ ...chat, outcome: { kind: 'terminal', handle: 'term_actual' }, receipt: { mode: 'terminal', detail: 'Chat unavailable; new terminal.' }, prompt: { delivery: 'submit', outcome: promptOutcome } }))
    const worker = await mountWorker(createWorker(commands.cli, quiet), { host })
    try {
      const prepared = await worker.request('launch.prepare', { todoId: original.id, target, agent: 'codex' })
      assert.ok(prepared.ok)
      const result = await worker.request('launch.submit', { id: prepared.preview.id })
      assert.ok(result.ok && result.result.receipt?.outcome.kind === 'terminal')
      const [todo] = await readTodos(worker)
      assert.equal(todo.agent?.terminalId, promptOutcome === 'handed-to-terminal' ? 'term_actual' : undefined)
      assert.ok(todo.launch && !('sessionId' in todo.launch.outcome))
      assert.equal(todo.launch?.promptOutcome, promptOutcome)
    } finally { await worker.deactivate() }
  }
})
