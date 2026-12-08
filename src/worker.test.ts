// Runs src/worker.ts's activate(orca) with the orca object Orca passes, over a mock host.
import { atom, Button, h, update } from 'orca'
import { assert, hostError, mockHost, mount, mountWorker, test } from 'orca/testing'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mock } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { skillText } from './core/skill.ts'
import { patchBetween } from './core/todo-changes.ts'
import { parseTodos } from './core/todo-decoder.ts'
import { parsePrefs, renameList, addList } from './core/prefs.ts'
import { exportJson } from './core/transfer.ts'
import type { Todo } from './core/types.ts'
import { createWorker } from './worker.ts'
import type { InboxFile } from './worker/files.ts'
import type { OrcaCli } from './worker/cli.ts'

const cli: OrcaCli = async args => { throw new Error(`Unexpected test CLI call: ${args.join(' ')}`) }
/** A stand-in for the inbox file on disk. */
function fakeInbox(text = ''): InboxFile & { text: string } {
  return {
    path: '/home/me/.taskharbor/inbox.md',
    text,
    async take() {
      return this.text ? { id: 'fixture-batch', text: this.text } : undefined
    },
    async ack() { this.text = '' }
  }
}

// Never the real CLI, the real disk or real timers: tests must not reach this machine's Orca.
const quiet = { inbox: fakeInbox(), timers: false }
function workerOf() {
  return createWorker(cli, { inbox: fakeInbox(), timers: false })
}
// Orca permits one atom per storage key in a test file; the host fixture supplies isolation.
const stored = atom<unknown>('todos', [], { persist: 'storage' })

/** The last statusBar.update the worker made. */
function lastBar(host: ReturnType<typeof mockHost>): unknown {
  return host.callsOf('statusBar.update').at(-1)
}

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

test('an empty project stays bindable, while missing parents, null hosts and hidden projects do not', async () => {
  const base = { hostId: 'local', id: 'p1', name: 'web', kind: 'git', path: '/web' }
  const candidate = { id: 'parent-probe', kind: 'worktree', name: 'Audit intake', project: 'web', path: '/fixtures/parent-probe', branch: 'audit' }
  const host = mockHost({ results: {
    'project.list': { projects: [base, { ...base, id: 'p2', hidden: true }], truncated: false },
    'workspace.list': { workspaces: [
      { ...candidate, hostId: null, projectId: 'p1' },
      { ...candidate, hostId: 'local', projectId: 'p2' },
      { ...candidate, hostId: 'local' }
    ], truncated: false }
  } })
  const worker = await mountWorker(createWorker(async () => ({ environments: [] }), quiet), { host })
  try {
    const listed = await worker.request('projects.list')
    assert.ok(listed.ok)
    assert.deepEqual(listed.projects.map((p) => [p.id, p.workspaces.length]), [['p1', 0]])
  } finally {
    await worker.deactivate()
  }
})

test('任务更新后状态栏和摘要同步切换优先、普通与空态，完成和归档不冒充开放任务', async () => {
  const scenarios = [
    { rows: [
      { id: 'active', text: '核对退款', done: false, createdAt: 1, priority: 'urgent' },
      { id: 'finished', text: '已完成', done: true, createdAt: 2, priority: 'urgent' },
      { id: 'archived', text: '已归档', done: false, createdAt: 3, priority: 'urgent', archivedAt: 4 }
    ], summary: '- [Urgent] 核对退款',
    bar: { text: 'TaskHarbor · 1 open, 1 urgent', tone: 'danger', tooltip: 'Next: 核对退款 · Open TaskHarbor' } },
    { rows: [{ id: 'ordinary', text: '校验税额', done: false, createdAt: 5 }], summary: '- 校验税额',
      bar: { text: 'TaskHarbor · 1 open', tone: 'neutral', tooltip: 'Next: 校验税额 · Open TaskHarbor' } },
    { rows: [], summary: 'No open to-dos.',
      bar: { text: 'TaskHarbor · Ready', tone: 'neutral', tooltip: 'No open tasks · Open TaskHarbor' } }
  ]
  const host = mockHost({ storage: { todos: [] } })
  const cliCalls: string[][] = []
  const noCli: OrcaCli = async args => { cliCalls.push([...args]); return cli(args) }
  const worker = await mountWorker(createWorker(noCli, { ...quiet, now: () => Date.parse('2026-11-30T12:00') }), { host })
  let next: unknown = []
  let panel: Awaited<ReturnType<typeof mount>> | undefined
  try {
    panel = await mount(() => h(Button, { onPress: () => update(stored, () => next) }, 'Apply snapshot'), { host })
    for (const scenario of scenarios) {
      next = scenario.rows
      await panel.press({ text: 'Apply snapshot' })
      await settle()
      assert.deepEqual(lastBar(host), { id: 'open', visible: true, ...scenario.bar })
      assert.equal(await worker.command('taskharbor.summary'), scenario.summary)
      assert.deepEqual(host.data().storage.todos, scenario.rows)
      assert.deepEqual(worker.refusals, [])
      assert.deepEqual(cliCalls, [])
    }
  } finally {
    await panel?.unmount()
    await worker.deactivate()
  }
})

test('the status command opens tasks without creating a draft or starting an Agent', async () => {
  const calls: string[][] = []
  const listing: OrcaCli = async args => {
    calls.push([...args])
    return { plugins: [{ pluginKey: 'local.taskharbor' }] }
  }
  const worker = await mountWorker(createWorker(listing, quiet), { host: mockHost() })
  try {
    assert.equal(await worker.command('taskharbor.open'), '')
    assert.deepEqual(calls, [['plugin', 'list'], ['plugin', 'open', 'local.taskharbor', '--panel=taskharbor']])
    assert.deepEqual(await worker.request('compose.take'), { pending: false })
    assert.deepEqual(worker.posts, [])
  } finally { await worker.deactivate() }
})

test('status reports read failures and recovers without pretending the ledger is empty', async () => {
  let fail = true
  const records = [
    { id: 'recovered-open', text: 'Reconcile a disputed charge', done: false, createdAt: 17, priority: 'urgent' },
    { id: 'recovered-done', text: 'Retain the approval', done: true, createdAt: 18, priority: 'urgent' },
  ]
  const host = mockHost({ storage: { todos: records } })
  const handle = createWorker(cli, quiet)
  const worker = await mountWorker({ ...handle, default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage, async get(key) {
      if (fail && key === 'todos') throw new Error('Read unavailable')
      return orca.storage.get(key)
    } } })
  } }, { host })
  try {
    await settle()
    assert.equal((lastBar(host) as { text: string }).text, 'TaskHarbor · Unavailable')
    fail = false
    await handle.look()
    assert.equal((lastBar(host) as { text: string }).text, 'TaskHarbor · 1 open, 1 urgent')
    assert.deepEqual(host.data().storage.todos, records)
  } finally { await worker.deactivate() }
})

test('a failed read after shutdown cannot post an unavailable status', async () => {
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  const host = mockHost()
  const handle = createWorker(cli, quiet)
  const worker = await mountWorker({ ...handle, default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage, async get(key) {
      if (key === 'todos') { await gate; throw new Error('Late read failure') }
      return orca.storage.get(key)
    } } })
  } }, { host })
  await settle()
  const stopped = worker.deactivate()
  release()
  await stopped
  assert.equal(host.callsOf('statusBar.update').length, 0)
})

test('inbox survives storage failure and acknowledgement failure across worker restarts', async () => {
  const inbox = fakeInbox('- Keep this task')
  const ack = inbox.ack.bind(inbox)
  let failAck = true
  inbox.ack = async id => { if (failAck) throw new Error('Ack unavailable'); await ack(id) }
  let failWrite = true
  const host = mockHost()
  const start = async () => {
    const handle = createWorker(cli, { inbox, timers: false })
    const worker = await mountWorker({ ...handle, default(orca) {
      handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
        if (failWrite && key === 'todos') throw new Error('Storage unavailable')
        await orca.storage.set(key, value)
      } } })
    } }, { host })
    return { handle, worker }
  }
  let run = await start()
  await run.handle.look()
  assert.equal(inbox.text, '- Keep this task')
  assert.equal((host.data().storage.todos as unknown[] | undefined)?.length ?? 0, 0)
  failWrite = false
  await run.handle.look()
  assert.equal((host.data().storage.todos as unknown[]).length, 1)
  assert.equal(inbox.text, '- Keep this task')
  await run.worker.deactivate()
  run = await start()
  try {
    failAck = false
    await run.handle.look()
    assert.equal((host.data().storage.todos as unknown[]).length, 1)
    assert.equal((host.data().storage.activity as unknown[]).length, 1)
    assert.equal(inbox.text, '')
  } finally { await run.worker.deactivate() }
})

test('a corrupt consumed-inbox receipt blocks ingestion and retains the batch', async () => {
  const inbox = fakeInbox('- Retain this batch')
  const host = mockHost({ storage: { 'inbox-receipt': ['one', 'unexpected'] } })
  const handle = createWorker(cli, { inbox, timers: false })
  const worker = await mountWorker(handle, { host })
  try {
    await handle.look()
    assert.equal(inbox.text, '- Retain this batch')
    assert.equal((host.data().storage.todos as unknown[] | undefined)?.length ?? 0, 0)
  } finally { await worker.deactivate() }
})

test('projects.list keeps equal project and workspace IDs on different hosts separate', async () => {
  const hosts = ['local', 'ssh:build']
  const projects = hosts.map((hostId) => ({ hostId, id: 'p1', name: 'web', kind: 'git', path: '/srv/web' }))
  const workspaces = hosts.map((hostId) => ({ hostId, projectId: 'p1', project: 'web', id: 'p1::/srv/web', kind: 'worktree', name: 'main', branch: 'main', path: '/srv/web' }))
  const host = mockHost({ results: {
    'project.list': { projects, truncated: false },
    'workspace.list': { workspaces, truncated: true }
  } })
  const worker = await mountWorker(createWorker(async () => ({ environments: [] }), quiet), { host })
  try {
    const listed = await worker.request('projects.list')
    assert.ok(listed.ok)
    assert.deepEqual(listed.projects.map((p) => [p.hostId, p.id, p.name, p.path, p.workspaces.map((w) => [w.id, w.path])]),
      hosts.map((hostId) => [hostId, 'p1', 'web', '/srv/web', [['p1::/srv/web', '/srv/web']]]))
    assert.deepEqual(listed.coverage, { projects: 'listed', workspaces: 'truncated' })
    assert.deepEqual(worker.refusals, [])
  } finally {
    await worker.deactivate()
  }
})

test('配对仓库只补文字标签，隐藏项排除且重复名称不产生绑定权威', async () => {
  const queries: string[][] = []
  const paired: OrcaCli = async args => {
    queries.push([...args])
    if (args.length === 2 && args[0] === 'environment' && args[1] === 'list') {
      return { environments: [{ id: 'paired-labels', name: '标签服务' }] }
    }
    assert.deepEqual(args, ['repo', 'list', '--environment=paired-labels'])
    return { repos: [
      { id: 'billing', displayName: 'finance' },
      { id: 'duplicate', displayName: 'notes' },
      { id: 'secret', displayName: 'private', hidden: true }
    ] }
  }
  const host = mockHost({ results: {
    'workspace.list': { workspaces: [
      { id: 'offline-label', kind: 'worktree', name: 'Audit intake', project: 'offline-ledger',
        path: '/fixtures/offline-ledger', branch: 'audit', hostId: 'local' },
      { id: 'duplicate-label', kind: 'worktree', name: 'Finance label', project: 'finance',
        path: '/fixtures/finance-label', branch: 'audit', hostId: 'local' },
    ], truncated: false },
    'project.list': () => { throw hostError('unavailable', 'offline') }
  } })
  const worker = await mountWorker(createWorker(paired, quiet), { host })
  try {
    const listed = await worker.request('projects.list')
    assert.ok(listed.ok)
    assert.deepEqual(listed.projects, [])
    assert.deepEqual(listed.labels, ['finance', 'notes', 'offline-ledger'])
    assert.deepEqual(listed.coverage, { projects: 'unavailable', workspaces: 'listed' })
    assert.deepEqual(queries, [['environment', 'list'], ['repo', 'list', '--environment=paired-labels']])
    assert.deepEqual(worker.refusals, [])
  } finally { await worker.deactivate() }
})

test('一个配对失败保留本地权威目录和另一配对标签，失败原因可查', async () => {
  const queries: string[][] = []
  const failing: OrcaCli = async (args) => {
    queries.push([...args])
    if (args.length === 2 && args[0] === 'environment' && args[1] === 'list') {
      return { environments: [{ id: 'offline', name: '不可达标签服务' }, { id: 'healthy', name: '可达标签服务' }] }
    }
    if (args.join(' ') === 'repo list --environment=offline') throw new Error('fixture pairing unavailable')
    assert.deepEqual(args, ['repo', 'list', '--environment=healthy'])
    return { repos: [{ id: 'remote', displayName: 'remote-billing' }] }
  }
  const host = mockHost({ results: {
    'project.list': { projects: [{ id: 'notes', name: 'notes', hostId: 'local', path: '/notes', kind: 'folder' }], truncated: false },
    'workspace.list': { workspaces: [
      { id: 'notes-area', kind: 'folder', name: 'Local notes', project: 'notes', projectId: 'notes',
        path: '/notes', branch: null, hostId: 'local' },
      { id: 'unbound-local-label', kind: 'worktree', name: 'Unverified audit', project: 'local-ledger',
        path: '/fixtures/local-ledger', branch: 'audit', hostId: 'local' },
      { id: 'unbound-folder', kind: 'folder', name: 'Folder fallback', project: null,
        path: '/fixtures/folder-fallback', branch: null, hostId: 'local' },
    ], truncated: false }
  } })
  const worker = await mountWorker(createWorker(failing, quiet), { host })
  try {
    const listed = await worker.request('projects.list')
    assert.ok(listed.ok)
    assert.deepEqual(listed.projects.map(p => [p.hostId, p.name, p.kind]), [['local', 'notes', 'folder']])
    assert.deepEqual(listed.projects[0].workspaces.map(workspace => workspace.id), ['notes-area'])
    assert.deepEqual(listed.labels, ['Folder fallback', 'local-ledger', 'remote-billing'])
    assert.deepEqual(listed.coverage, { projects: 'listed', workspaces: 'listed' })
    assert.deepEqual(queries, [['environment', 'list'], ['repo', 'list', '--environment=offline'], ['repo', 'list', '--environment=healthy']])
    assert.ok(worker.logs.some(line => line.includes('不可达标签服务') && line.includes('fixture pairing unavailable')))
    assert.deepEqual(worker.refusals, [])
  } finally { await worker.deactivate() }
})

test('opening a card rechecks its entire binding and never falls back to another host', async () => {
  const target = { hostId: 'ssh:build', projectId: 'p1', workspaceId: 'accounts-audit' }
  const project = { id: 'p1', name: 'Accounts', kind: 'git', hostId: target.hostId, path: '/srv/accounts' }
  const workspace = { id: target.workspaceId, name: 'Audit', kind: 'worktree', project: 'Accounts',
    path: '/srv/accounts/audit', branch: 'audit', hostId: target.hostId, projectId: target.projectId }
  const host = mockHost({ results: {
    'project.list': { projects: [project, { ...project, hostId: 'local' }], truncated: false },
    'workspace.list': { workspaces: [workspace], truncated: false },
    'workspace.open': { opened: true }
  } })
  const cliCalls: string[][] = []
  const worker = await mountWorker(createWorker(async args => { cliCalls.push([...args]); return cli(args) }, quiet), { host })
  try {
    assert.deepEqual(await worker.request('workspace.open', target), { ok: true })
    const other = { ...workspace, hostId: 'local' }
    for (const snapshot of [
      { workspaces: [workspace, other], truncated: false },
      { workspaces: [other], truncated: false },
      { workspaces: [workspace], truncated: true },
      { workspaces: [{ ...workspace, projectId: 'different' }], truncated: false },
      { workspaces: [workspace, { ...other, hostId: null }], truncated: false }
    ]) {
      host.respond('workspace.list', snapshot)
      assert.equal((await worker.request('workspace.open', target)).ok, false)
    }
    assert.deepEqual(host.callsOf('workspace.open'), [{ workspaceId: 'accounts-audit' }])
    assert.deepEqual(cliCalls, [])
    assert.deepEqual(worker.refusals, [])
  } finally {
    await worker.deactivate()
  }
})

test('opening a workspace resolves a selector id to the host canonical id first', async () => {
  const selectorId = 'identity:wt2:local:11111111-2222-3333-4444-555555555555'
  const target = { hostId: 'local', projectId: 'p1', workspaceId: selectorId }
  const project = { id: 'p1', name: 'web', kind: 'git', hostId: 'local', path: '/repo' }
  const workspace = { id: selectorId, name: 'main', hostId: 'local', projectId: 'p1', kind: 'worktree', path: '/repo/main', branch: 'refs/heads/main', project: 'web' }
  const host = mockHost({ results: {
    'project.list': { projects: [project], truncated: false },
    'workspace.list': { workspaces: [workspace], truncated: false },
    'workspace.open': { opened: true }
  } })
  const cliCalls: string[][] = []
  const canonical: OrcaCli = async args => {
    cliCalls.push([...args])
    assert.deepEqual(args, ['worktree', 'show', '--environment=local', `--worktree=${selectorId}`])
    return { worktree: { id: 'resolved-canonical-id', hostId: 'local', path: workspace.path } }
  }
  const worker = await mountWorker(createWorker(canonical, quiet), { host })
  try {
    assert.deepEqual(await worker.request('workspace.open', target), { ok: true })
    // The panel's selector id must be resolved via worktree show before the host call.
    assert.deepEqual(cliCalls, [['worktree', 'show', '--environment=local', `--worktree=${selectorId}`]])
    assert.deepEqual(host.callsOf('workspace.open'), [{ workspaceId: 'resolved-canonical-id' }])
  } finally {
    await worker.deactivate()
  }
})













test('收件箱在任务提交后才确认批次，重复扫描不追加，默认和所选清单各自保持', async () => {
  const at = Date.parse('2026-11-30T12:00')
  const original = { id: 'keep', text: '已有记录保持', done: false, createdAt: 1 }
  for (const [list, destination] of [['default', {}], ['finance', { list: 'finance' }]] as const) {
    const host = mockHost({ storage: { todos: [original], prefs: { list, lists: [{ id: 'finance', title: '财务' }] } } })
    let pending = true
    const acknowledgements: { id: string; stored: unknown }[] = []
    const cliCalls: string[][] = []
    const noCli: OrcaCli = async args => { cliCalls.push([...args]); return cli(args) }
    let release = () => {}
    let writing = () => {}
    const blocked = new Promise<void>(resolve => { release = resolve })
    const entered = new Promise<void>(resolve => { writing = resolve })
    const inbox: InboxFile = {
      path: '/fixture/taskharbor-inbox.md',
      async take() { return pending ? { id: 'intake-batch', text: '- [ ] 对账 !high #finance\n- [x] 留存凭证\n' } : undefined },
      async ack(id) {
        acknowledgements.push({ id, stored: structuredClone(host.data().storage.todos) })
        pending = false
      }
    }
    const handle = createWorker(noCli, { inbox, timers: false, now: () => at })
    const worker = await mountWorker({ ...handle, default(orca) {
      handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
        if (key === 'todos') { writing(); await blocked }
        await orca.storage.set(key, value)
      } } })
    } }, { host })
    let active: Promise<void> | undefined
    try {
      assert.deepEqual(await worker.request('inbox.path'), { path: inbox.path })
      active = handle.look()
      await entered
      await setImmediate()
      assert.deepEqual(acknowledgements, [], 'an unresolved write cannot authorize acknowledgement')
      assert.equal(pending, true)
      assert.deepEqual(host.data().storage.todos, [original])
      release()
      await active
      const persisted = host.data().storage.todos
      assert.ok(Array.isArray(persisted))
      assert.equal(persisted.length, 3, 'the first commit contains exactly the original and two received tasks')
      assert.deepEqual(persisted[0], original)
      const [kept, ...received] = parseTodos(persisted)
      assert.deepEqual(kept, original)
      assert.deepEqual(received.map(({ id: _id, ...fields }) => fields), [
        { text: '对账', done: false, priority: 'high', tags: ['finance'], createdAt: at, origin: 'agent', ...destination },
        { text: '留存凭证', done: true, doneAt: at, createdAt: at + 1, origin: 'agent', ...destination }
      ])
      assert.equal(new Set([kept.id, ...received.map(row => row.id)]).size, 3)
      const committed = structuredClone(host.data().storage.todos)
      await handle.look()
      assert.deepEqual(host.data().storage.todos, committed)
      assert.deepEqual(acknowledgements, [{ id: 'intake-batch', stored: committed }])
      assert.equal(pending, false)
      assert.deepEqual(worker.refusals, [])
      assert.deepEqual(cliCalls, [])
      assert.equal(worker.logs.some(line => line.includes('Unexpected test CLI call:')), false)
    } finally {
      release()
      await active
      await worker.deactivate()
    }
  }
})

test('manual worker skill reconciliation follows settings transitions without touching tasks', async () => {
  const home = await mkdtemp(join(tmpdir(), 'taskharbor-skill-events-'))
  const file = join(home, '.agents', 'skills', 'taskharbor', 'SKILL.md')
  const preserved = [{ id: 'original', text: 'Preserve this record', done: false, createdAt: 16 }]
  let enabled = false
  const host = mockHost({ storage: { todos: preserved }, results: { 'settings.get': () => ({ settings: { agentSkill: enabled } }) } })
  const controller = createWorker(cli, { ...quiet, skillHome: home })
  const worker = await mountWorker(controller, { host })
  try {
    await setImmediate()
    assert.deepEqual(host.callsOf('storage.set'), [])
    for (const choice of [false, true, true, false, false, true]) {
      enabled = choice
      await controller.look()
      if (choice) {
        assert.equal(await readFile(file, 'utf8'), await skillText())
        assert.equal(host.data().storage.skill, await skillText())
      } else {
        await assert.rejects(readFile(file, 'utf8'), /ENOENT/)
        assert.equal(host.data().storage.skill, undefined)
      }
      assert.deepEqual(host.data().storage.todos, preserved)
    }
    assert.equal(worker.logs.filter(line => line === 'installed the agent skill').length, 2)
    assert.equal(worker.logs.filter(line => line === 'removed the agent skill').length, 1)
    assert.deepEqual(worker.refusals, [])
  } finally { await worker.deactivate() }
})

test('unreadable settings authorize neither skill changes nor automatic archiving', async () => {
  const home = await mkdtemp(join(tmpdir(), 'taskharbor-'))
  const file = join(home, '.agents', 'skills', 'taskharbor', 'SKILL.md')
  const stored = [{ id: 'keep', text: 'Completed task', done: true, createdAt: 0, doneAt: 1 }]
  let unavailable = true
  const host = mockHost({ storage: { todos: stored }, results: { 'settings.get': () => {
    if (unavailable) throw hostError('unavailable', 'Settings offline')
    return { settings: { agentSkill: true, archiveAfterDays: 0 } }
  } } })
  const handle = createWorker(cli, { inbox: fakeInbox(), timers: false, skillHome: home })
  const worker = await mountWorker(handle, { host })
  try {
    await handle.look()
    await assert.rejects(readFile(file, 'utf8'))
    assert.equal(host.data().storage.skill, undefined)
    assert.deepEqual(host.data().storage.todos, stored)
    assert.ok(worker.logs.some(line => line.includes('Settings offline')))
    unavailable = false
    await handle.look()
    const installed = await readFile(file, 'utf8')
    assert.equal(installed, await skillText())
    unavailable = true
    await handle.look()
    assert.equal(await readFile(file, 'utf8'), installed)
    assert.equal(host.data().storage.skill, installed)
    assert.deepEqual(host.data().storage.todos, stored)
  } finally { await worker.deactivate() }
})

const completionLink = { terminalId: 'term_a', title: 'Fix', sentAt: 10 }
const completionTodo = { id: 'review', text: 'Fix it', done: false, createdAt: 1, completionPolicy: 'review_required', agent: completionLink }

function completionCli(read: () => object | Promise<object>): OrcaCli {
  return async ([area, command]) => {
    if (area === 'worktree' && command === 'ps') {
      return { worktrees: [{ agents: [{ paneKey: 'tab1:leaf1', ...await read() }] }] }
    }
    if (area === 'terminal' && command === 'list') {
      return { terminals: [{ handle: 'term_a', tabId: 'tab1', leafId: 'leaf1', agentIdentity: 'claude' }] }
    }
    return {}
  }
}

function reviewRecord(host: ReturnType<typeof mockHost>) {
  return (host.data().storage.todos as Array<typeof completionTodo & {
    doneAt?: number
    completedBy?: string
    agent: typeof completionLink & { state?: string; review?: { status: string; at: number }; outcome?: string }
  }>)[0]
}

test('field changes preserve worker updates and unrelated tasks written while the form was open', async () => {
  const original = { id: 'edit', text: 'Before', done: false, createdAt: 1, agent: { terminalId: 't1', title: 'Agent', sentAt: 2, state: 'working' } }
  const observed = { ...original, agent: { ...original.agent, state: 'done' as const, outcomeAt: 50 } }
  const added = { id: 'new', text: 'Added elsewhere', done: false, createdAt: 3 }
  const host = mockHost({ storage: { todos: [original] } })
  const worker = await mountWorker(workerOf(), { host })
  const panel = await mount(() => h(Button, { onPress: () => update(stored, () => [observed, added]) }, 'Concurrent update'), { host })
  try {
    await panel.press({ text: 'Concurrent update' })
    const result = await worker.request('todo.change', { changes: [
      { kind: 'patch', id: 'edit', expected: { text: { exists: true, value: 'Before' } }, set: { text: 'After' }, unset: [] }
    ] })
    assert.ok(result.ok)
    assert.deepEqual(result.conflicts, [])
    assert.ok(result.undo?.token)
    assert.equal(result.undo.count, 1)
    assert.deepEqual(host.data().storage.todos, [{ ...observed, text: 'After' }, added])
  } finally {
    await panel.unmount()
    await worker.deactivate()
  }
})

test('undo does not replace a newer record with the same ID or remove later tasks', async () => {
  const original = { id: 'same', text: 'Original', done: false, createdAt: 1 }
  const edited = { ...original, text: 'Edited later', binding: { kind: 'project' as const, hostId: 'local', projectId: 'p1', projectName: 'Payments' } }
  const unrelated = { id: 'later', text: 'Created later', done: false, createdAt: 2 }
  const host = mockHost({ storage: { todos: [original] } })
  const worker = await mountWorker(workerOf(), { host })
  const panel = await mount(() => h(Button, { onPress: () => update(stored, () => [edited, unrelated]) }, 'Later edit'), { host })
  try {
    const deleted = await worker.request('todo.change', { changes: [
      { kind: 'delete', id: original.id, expected: original }
    ] })
    if (!deleted.ok) throw new Error(deleted.error)
    assert.deepEqual(host.data().storage.todos, [])
    await panel.press({ text: 'Later edit' })
    assert.ok(deleted.undo)
    const undone = await worker.request('todo.undo', { token: deleted.undo.token })
    assert.equal(undone.ok, true)
    if (!undone.ok) return
    assert.equal(undone.restored, 0)
    assert.deepEqual(host.data().storage.todos, [edited, unrelated])
  } finally {
    await panel.unmount()
    await worker.deactivate()
  }
})

test('ordinary changes cannot write completion or Agent state, even after a valid edit in the same request', async () => {
  const kept = { id: 'kept', text: 'Keep this', done: false, createdAt: 1 }
  const host = mockHost({ storage: { todos: [kept, completionTodo] } })
  const worker = await mountWorker(workerOf(), { host })
  try {
    const edit = patchBetween(kept, { ...kept, text: 'Edited' })
    for (const change of [
      { kind: 'patch', id: 'review', expected: { done: { exists: true, value: false } }, set: { done: true }, unset: [] },
      { kind: 'create', todo: { ...completionTodo, id: 'new', done: true, completedBy: 'review' } },
      { kind: 'patch', id: 'kept', expected: {}, set: { archivedAt: 42 }, unset: [] },
      { kind: 'bogus', id: 'kept' }
    ]) {
      const result = await worker.request('todo.change', { changes: [edit, change] } as never)
      assert.equal(result.ok, false, JSON.stringify(change))
      assert.deepEqual(host.data().storage.todos, [kept, completionTodo])
    }
  } finally {
    await worker.deactivate()
  }
})

test('the worker rejects an invalid deadline but reports a stale valid deadline edit as a conflict', async () => {
  const original = { id: 'a', text: 'Refund', done: false, createdAt: 1, deadlineAt: 60_000, remindBeforeMinutes: 0 }
  const current = { ...original, deadlineAt: 120_000 }
  const host = mockHost({ storage: { todos: [current] } })
  const worker = await mountWorker(workerOf(), { host })
  try {
    for (const base of [current, original]) {
      const invalid = patchBetween(base, { ...base, due: '2026-11-20' })!
      assert.deepEqual(await worker.request('todo.change', { changes: [invalid] }), { ok: false, error: 'Invalid to-do deadline.' })
    }
    const stale = patchBetween(original, { ...original, remindBeforeMinutes: 5 })!
    const result = await worker.request('todo.change', { changes: [stale] })
    assert.ok(result.ok)
    assert.deepEqual(result.conflicts, ['a'])
    assert.deepEqual(host.data().storage.todos, [current])
  } finally {
    await worker.deactivate()
  }
})

test('deleting a confirmed list is undoable and refuses later adds and moves into it', async () => {
  const kept = { id: 'kept', text: 'Keep', done: false, createdAt: 1 }
  const doomed = { id: 'doomed', text: 'Gone', done: false, createdAt: 2, list: 'old' }
  const host = mockHost({
    storage: {
      todos: [kept, doomed],
      prefs: { list: 'old', lists: [{ id: 'default', title: 'Inbox' }, { id: 'old', title: 'Old' }] }
    }
  })
  const worker = await mountWorker(workerOf(), { host })
  try {
    const removed = await worker.request('todo.deleteList', { id: 'old', title: 'Old', todos: [doomed] })
    assert.ok(removed.ok)
    assert.equal(removed.count, 1)
    assert.ok(removed.undo)
    assert.deepEqual(host.data().storage.todos, [kept])
    assert.deepEqual(host.data().storage.prefs, { list: 'default', lists: [{ id: 'default', title: 'Inbox' }] })

    const late = await worker.request('todo.change', {
      changes: [{ kind: 'create', todo: { id: 'late', text: 'Too late', done: false, createdAt: 3, list: 'old' } }]
    })
    assert.equal(late.ok, false)
    const move = patchBetween(kept, { ...kept, list: 'old' })!
    assert.equal((await worker.request('todo.change', { changes: [move] })).ok, false)
    assert.deepEqual(host.data().storage.todos, [kept])

    assert.equal((await worker.request('todo.deleteList', { id: 'default', title: 'Inbox', todos: [] })).ok, false)
    assert.equal((await worker.request('todo.deleteList', { id: 'gone', title: 'Gone', todos: [] })).ok, false)
    assert.deepEqual(await worker.request('todo.undo', { token: removed.undo.token }), { ok: true, restored: 1 })
    assert.deepEqual(host.data().storage.todos, [kept, doomed])
    assert.ok((host.data().storage.prefs as { lists: { id: string }[] }).lists.some(list => list.id === 'old'))
  } finally {
    await worker.deactivate()
  }
})

test('list deletion refuses changed, added or missing records since confirmation', async () => {
  const expected = { id: 'task', text: 'Confirmed', done: false, createdAt: 1, list: 'work' }
  const prefs = { list: 'work', lists: [{ id: 'default', title: 'Inbox' }, { id: 'work', title: 'Work' }] }
  for (const todos of [[{ ...expected, text: 'Edited elsewhere' }], [expected, { ...expected, id: 'new' }], []]) {
    const host = mockHost({ storage: { todos, prefs } })
    const worker = await mountWorker(workerOf(), { host })
    try {
      const result = await worker.request('todo.deleteList', { id: 'work', title: 'Work', todos: [expected] })
      assert.equal(result.ok, false)
      assert.deepEqual(host.data().storage.todos, todos)
      assert.deepEqual(host.data().storage.prefs, prefs)
    } finally { await worker.deactivate() }
  }
})

test('list deletion restores tasks when saving list preferences fails', async () => {
  const todo = { id: 'task', text: 'Keep accessible', done: false, createdAt: 1, list: 'work' }
  const prefs = { list: 'work', lists: [{ id: 'default', title: 'Inbox' }, { id: 'work', title: 'Work' }] }
  const host = mockHost({ storage: { todos: [todo], prefs } })
  const handle = createWorker(cli, quiet)
  const worker = await mountWorker({ default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
      if (key === 'prefs') throw new Error('Preferences unavailable')
      await orca.storage.set(key, value)
    } } })
  } }, { host })
  try {
    assert.deepEqual(await worker.request('todo.deleteList', { id: 'work', title: 'Work', todos: [todo] }), { ok: false, error: 'Preferences unavailable' })
    assert.deepEqual(host.data().storage.todos, [todo])
    assert.deepEqual(host.data().storage.prefs, prefs)
  } finally {
    await handle.deactivate()
    await worker.deactivate()
  }
})

test('stale preferences cannot revive a deleted list or overwrite a concurrent rename', async () => {
  const before = parsePrefs({ lists: [{ id: 'default', title: 'Inbox' }, { id: 'work', title: 'Work' }], list: 'work' })
  const host = mockHost({ storage: { todos: [], prefs: before as never } })
  const worker = await mountWorker(workerOf(), { host })
  try {
    const deleted = await worker.request('todo.deleteList', { id: 'work', title: 'Work', todos: [] })
    assert.ok(deleted.ok)
    assert.equal(deleted.count, 0)
    assert.ok(deleted.undo)
    assert.deepEqual(await worker.request('prefs.change', { before, after: { ...before, view: 'done' } }), { ok: true })
    const latest = parsePrefs(host.data().storage.prefs)
    assert.equal(latest.list, 'default')
    assert.equal(latest.view, 'done')
    assert.equal(latest.lists.length, 1)
    assert.equal((await worker.request('prefs.change', { before, after: renameList(before, 'work', 'Stale rename') })).ok, false)
    assert.deepEqual(await worker.request('todo.undo', { token: deleted.undo.token }), { ok: true, restored: 0 })
    const restored = parsePrefs(host.data().storage.prefs)
    assert.deepEqual(await worker.request('prefs.change', { before: restored, after: renameList(restored, 'work', 'New title') }), { ok: true })
    assert.equal((await worker.request('prefs.change', { before: restored, after: renameList(restored, 'work', 'Stale title') })).ok, false)
    assert.equal(parsePrefs(host.data().storage.prefs).lists.find(list => list.id === 'work')?.title, 'New title')
    const latestPrefs = parsePrefs(host.data().storage.prefs)
    assert.deepEqual(await worker.request('prefs.change', { before: latestPrefs, after: addList(latestPrefs, 'new', 'New') }), { ok: true })
    assert.equal(parsePrefs(host.data().storage.prefs).list, 'new')
  } finally { await worker.deactivate() }
})

test('a pending add and list deletion share one queue without deleting unconfirmed tasks', async () => {
  const todo = { id: 'new', text: 'Added concurrently', done: false, createdAt: 1, list: 'work', completionPolicy: 'manual' as const }
  const prefs = { list: 'work', lists: [{ id: 'work', title: 'Work' }, { id: 'default', title: 'Inbox' }] }
  for (const deleteFirst of [true, false]) {
    const host = mockHost({ storage: { todos: [], prefs } })
    const worker = await mountWorker(workerOf(), { host })
    try {
      const add = () => worker.request('todo.change', { changes: [{ kind: 'create', todo }] })
      const remove = () => worker.request('todo.deleteList', { id: 'work', title: 'Work', todos: [] })
      const [first, second] = await Promise.all(deleteFirst ? [remove(), add()] : [add(), remove()])
      assert.equal(first.ok, true)
      assert.equal(second.ok, false)
      assert.deepEqual(host.data().storage.todos, deleteFirst ? [] : [todo])
      assert.equal(parsePrefs(host.data().storage.prefs).list, deleteFirst ? 'default' : 'work')
    } finally { await worker.deactivate() }
  }
})

test('list deletion never removes the list entry if task storage fails', async () => {
  const todo = { id: 'task', text: 'Keep', done: false, createdAt: 1, list: 'work' }
  const prefs = { list: 'work', lists: [{ id: 'default', title: 'Inbox' }, { id: 'work', title: 'Work' }] }
  const host = mockHost({ storage: { todos: [todo], prefs } })
  const handle = createWorker(cli, quiet)
  let preferenceWrites = 0
  const worker = await mountWorker({ default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
      if (key === 'todos') throw new Error('Tasks unavailable')
      if (key === 'prefs') preferenceWrites++
      await orca.storage.set(key, value)
    } } })
  } }, { host })
  try {
    const result = await worker.request('todo.deleteList', { id: 'work', title: 'Work', todos: [todo] })
    assert.deepEqual(result, { ok: false, error: 'Tasks unavailable' })
    assert.equal(preferenceWrites, 0)
    assert.deepEqual(host.data().storage.todos, [todo])
    assert.deepEqual(host.data().storage.prefs, prefs)
  } finally { await handle.deactivate(); await worker.deactivate() }
})

test('a failed import write leaves existing to-dos visible and can be retried', async () => {
  const existing = { id: 'existing', text: 'Already here', done: false, createdAt: 1 }
  const backup = {
    format: 'taskharbor',
    version: 1,
    lists: [{ id: 'work', title: 'Work' }],
    todos: [{ id: 'imported', text: 'From backup', done: false, createdAt: 2, list: 'work' }]
  }
  const host = mockHost({
    storage: { todos: [existing], prefs: { lists: [{ id: 'default', title: 'Inbox' }], list: 'default' } }
  })
  const handle = createWorker(cli, quiet)
  let failWrite = true
  const worker = await mountWorker({ default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
      if (key === 'todos' && failWrite) throw new Error('Storage unavailable')
      await orca.storage.set(key, value)
    } } })
  } }, { host })
  try {
    assert.deepEqual(await worker.request('todo.import', { source: JSON.stringify(backup) }), {
      ok: false,
      error: 'Storage unavailable'
    })
    assert.deepEqual(host.data().storage.todos, [existing])
    assert.deepEqual((host.data().storage.prefs as { lists: unknown[] }).lists, [
      { id: 'default', title: 'Inbox' }
    ])

    failWrite = false
    const retried = await worker.request('todo.import', { source: JSON.stringify(backup) })
    assert.ok(retried.ok)
    assert.deepEqual((host.data().storage.todos as { id: string }[]).map(todo => todo.id), ['existing', 'imported'])
    assert.equal((host.data().storage.prefs as { lists: unknown[] }).lists.length, 2)
  } finally {
    await handle.deactivate()
    await worker.deactivate()
  }
})

test('duplicate legacy IDs reject single-task delete and completion without changing either record', async () => {
  const first = { id: 'legacy-duplicate', text: 'First record', done: false, createdAt: 1 }
  const second = { id: 'legacy-duplicate', text: 'Second record', done: false, createdAt: 2 }
  const host = mockHost({ storage: { todos: [first, second] } })
  const worker = await mountWorker(workerOf(), { host })
  try {
    const deleted = await worker.request('todo.change', { changes: [{ kind: 'delete', id: first.id, expected: first }] })
    assert.deepEqual(deleted, { ok: true, conflicts: [first.id] })
    assert.deepEqual(host.data().storage.todos, [first, second])

    assert.equal((await worker.request('todo.complete', { id: first.id, done: true })).ok, false)
    assert.deepEqual(host.data().storage.todos, [first, second])
  } finally {
    await worker.deactivate()
  }
})

test('invalid JSON imports fail without changing tasks, preferences, activity, or launches', async () => {
  const initial = {
    todos: [{ id: 'existing', text: 'Keep me', done: false, createdAt: 1 }],
    prefs: { lists: [{ id: 'default', title: 'Inbox' }], list: 'default' },
    activity: [],
    launches: []
  }
  const host = mockHost({ storage: initial })
  const worker = await mountWorker(workerOf(), { host })
  try {
    for (const source of [
      '{"format":"taskharbor","version":2',
      JSON.stringify({ format: 'taskharbor', version: 99, todos: [], lists: [] }),
      JSON.stringify({ type: 'unknown', tasks: [] }),
      'null',
      '"not a backup"',
      JSON.stringify({ format: 'taskharbor', version: 1, todos: [] })
    ]) {
      assert.equal((await worker.request('todo.import', { source })).ok, false, source)
      assert.deepEqual(host.data().storage, initial)
    }

    const text = await worker.request('todo.import', { source: '- [ ] Valid text task' })
    assert.ok(text.ok)
    assert.deepEqual((host.data().storage.todos as { text: string }[]).map(todo => todo.text), ['Keep me', 'Valid text task'])
  } finally {
    await worker.deactivate()
  }
})

test('undo only uses the worker receipt, is single-use, and restores a deleted task in order', async () => {
  const items = ['a', 'b', 'c'].map(id => ({ id, text: id, done: false, createdAt: 1 }))
  const [a, b, c] = items
  const host = mockHost({ storage: { todos: items } })
  const worker = await mountWorker(workerOf(), { host })
  try {
    const deleted = await worker.request('todo.change', { changes: [{ kind: 'delete', id: 'b', expected: b }] })
    assert.ok(deleted.ok)
    const forged = { token: 'unissued', changes: [{ kind: 'deleted', id: 'x', before: { ...b, id: 'x' } }] }
    assert.equal((await worker.request('todo.undo', forged as never)).ok, false)
    assert.deepEqual(host.data().storage.todos, [a, c])
    assert.ok(deleted.undo?.token)
    assert.equal(deleted.undo.count, 1)
    const input = { token: deleted.undo.token }
    assert.equal((await worker.request('todo.undo', { ...forged, ...input } as never)).ok, false)
    assert.deepEqual(host.data().storage.todos, [a, c])
    const [first, second] = await Promise.all([
      worker.request('todo.undo', input as never), worker.request('todo.undo', input as never)
    ])
    assert.equal(first.ok && second.ok, false)
    assert.equal(first.ok || second.ok, true)
    assert.deepEqual(host.data().storage.todos, items)
  } finally {
    await worker.deactivate()
  }
})

test('undo receipts expire at ten minutes and are not valid in another worker', async () => {
  let now = 1_000
  const todo = { id: 'expires', text: 'Original', done: false, createdAt: 1 }
  const host = mockHost({ storage: { todos: [todo] } })
  const worker = await mountWorker(createWorker(cli, { ...quiet, now: () => now }), { host })
  let token = ''
  try {
    const edit = await worker.request('todo.change', { changes: [patchBetween(todo, { ...todo, text: 'Edited' })!] })
    assert.ok(edit.ok && edit.undo)
    token = edit.undo.token
    now += 10 * 60_000
    assert.deepEqual(await worker.request('todo.undo', { token }), { ok: false, error: 'This undo receipt is unknown or expired.' })
    assert.deepEqual(host.data().storage.todos, [{ ...todo, text: 'Edited' }])
  } finally {
    await worker.deactivate()
  }
  const restarted = await mountWorker(createWorker(cli, quiet), { host })
  try {
    assert.equal((await restarted.request('todo.undo', { token })).ok, false)
    assert.deepEqual(host.data().storage.todos, [{ ...todo, text: 'Edited' }])
  } finally {
    await restarted.deactivate()
  }
})

test('a failed undo write keeps its receipt for a retry', async () => {
  const todo = { id: 'retry', text: 'Original', done: false, createdAt: 1 }
  const host = mockHost({ storage: { todos: [todo] } })
  const handle = createWorker(cli, quiet)
  let shouldFailWrite = false
  const worker = await mountWorker({ default(orca) {
    handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
      if (key === 'todos' && shouldFailWrite) throw new Error('Storage unavailable')
      await orca.storage.set(key, value)
    } } })
  } }, { host })
  try {
    const removed = await worker.request('todo.change', { changes: [{ kind: 'delete', id: todo.id, expected: todo }] })
    assert.ok(removed.ok && removed.undo)
    shouldFailWrite = true
    assert.deepEqual(await worker.request('todo.undo', { token: removed.undo.token }), { ok: false, error: 'Storage unavailable' })
    assert.deepEqual(host.data().storage.todos, [])
    shouldFailWrite = false
    assert.deepEqual(await worker.request('todo.undo', { token: removed.undo.token }), { ok: true, restored: 1 })
    assert.deepEqual(host.data().storage.todos, [todo])
  } finally {
    await handle.deactivate()
    await worker.deactivate()
  }
})

test('archive, move and restore remain available; a JSON import is separate and never replaces an existing task', async () => {
  const original = { id: 'a', text: 'Task', done: false, createdAt: 1 }
  const historical: Todo = { ...original, id: 'b', done: true, doneAt: 12, completedBy: 'review', archivedAt: 16, origin: 'agent' }
  const host = mockHost({ storage: { todos: [original], prefs: { list: 'default', lists: [{ id: 'default', title: 'Inbox' }, { id: 'work', title: 'Work' }] } } })
  const worker = await mountWorker(workerOf(), { host })
  try {
    const moved: Todo = { ...original, list: 'work', archivedAt: 8, completionPolicy: 'manual' }
    const restored: Todo = { ...original, list: 'work', completionPolicy: 'manual' }
    for (const change of [patchBetween(original, moved)!, patchBetween(moved, restored)!]) {
      assert.equal((await worker.request('todo.change', { changes: [change] })).ok, true)
    }
    const source = exportJson([{ ...original, text: 'Do not overwrite' }, historical], [], 20)
    const result = await worker.request('todo.import', { source } as never) as { ok: boolean; count?: number; undo?: { token: string } }
    assert.deepEqual([result.ok, result.count], [true, 1])
    assert.deepEqual(host.data().storage.todos, [restored, historical])
    assert.ok(result.undo?.token)
    assert.deepEqual(await worker.request('todo.undo', { token: result.undo.token }), { ok: true, restored: 1 })
    assert.deepEqual(host.data().storage.todos, [restored])
  } finally {
    await worker.deactivate()
  }
})

test('the agent ends first, but the task stays open until the current review is accepted', async () => {
  let report: object = { state: 'working', stateStartedAt: 20 }
  const host = mockHost({ storage: { todos: [completionTodo] }, settings: { autoComplete: true } })
  const handle = createWorker(completionCli(() => report), { ...quiet, now: () => 100 })
  const worker = await mountWorker(handle, { host })
  try {
    await handle.look()
    const mainAgent = { state: 'done', stateStartedAt: 30, outcome: 'success' }
    report = { state: 'working', stateStartedAt: 20, mainAgent }
    await handle.look()
    assert.equal(reviewRecord(host).agent.review, undefined, 'children are still working')

    report = { state: 'done', stateStartedAt: 40, mainAgent }
    await handle.look()
    assert.deepEqual([reviewRecord(host).done, reviewRecord(host).agent.review], [false, { status: 'pending', at: 30 }])
    assert.equal(lastBar(host) && (lastBar(host) as { visible: boolean }).visible, true)

    const ref = { id: completionTodo.id, link: completionLink, at: 30, action: 'accept' as const }
    const stale = await worker.request('todo.review', { ...ref, link: { ...completionLink, sentAt: 9 } })
    assert.equal(stale.ok, false)
    const bypass = await worker.request('todo.complete', { id: completionTodo.id, done: true })
    assert.equal(bypass.ok, false, 'generic completion cannot bypass acceptance')
    assert.equal(reviewRecord(host).done, false)
    assert.deepEqual(await worker.request('todo.review', ref), { ok: true })
    assert.deepEqual([reviewRecord(host).done, reviewRecord(host).doneAt, reviewRecord(host).completedBy], [true, 100, 'review'])
    assert.equal((await worker.request('todo.review', ref)).ok, false, 'a review can be submitted once')
    assert.deepEqual(await worker.request('todo.complete', { id: completionTodo.id, done: false }), { ok: true })
    await handle.look()
    assert.equal(reviewRecord(host).done, false)
    assert.equal(reviewRecord(host).agent.review, undefined, 'the same result cannot immediately reopen review')
    assert.deepEqual(worker.refusals, [])
  } finally {
    await worker.deactivate()
  }
})

test('needs changes keeps a decision for that turn, then a new turn can be reviewed', async () => {
  let report: object = { state: 'working', stateStartedAt: 20 }
  const host = mockHost({ storage: { todos: [completionTodo] } })
  const handle = createWorker(completionCli(() => report), { ...quiet, now: () => 100 })
  const worker = await mountWorker(handle, { host })
  try {
    await handle.look()
    report = { state: 'done', stateStartedAt: 30, mainAgent: { state: 'done', stateStartedAt: 30, outcome: 'success' } }
    await handle.look()
    const ref = { id: completionTodo.id, link: completionLink, at: 30 }
    assert.deepEqual(await worker.request('todo.review', { ...ref, action: 'changes_requested' }), { ok: true })
    await handle.look()
    assert.deepEqual(reviewRecord(host).agent.review, { status: 'changes_requested', at: 30 })

    report = { state: 'working', stateStartedAt: 40 }
    await handle.look()
    assert.equal(reviewRecord(host).agent.review, undefined, 'a new observed turn clears the prior decision')
    report = { state: 'done', stateStartedAt: 50, mainAgent: { state: 'done', stateStartedAt: 50 } }
    await handle.look()
    assert.deepEqual(reviewRecord(host).agent.review, { status: 'pending', at: 50 })
    assert.equal((await worker.request('todo.review', { ...ref, action: 'accept' })).ok, false)
    assert.equal(reviewRecord(host).done, false)
    assert.deepEqual(await worker.request('todo.review', { ...ref, at: 50, action: 'accept' }), { ok: true })
    assert.equal(reviewRecord(host).completedBy, 'review')
  } finally {
    await worker.deactivate()
  }
})

test('interrupted, stopping and uncertain results never become reviewable', async () => {
  let report: object = { state: 'working', stateStartedAt: 20 }
  const host = mockHost({ storage: { todos: [completionTodo] }, settings: { autoComplete: true } })
  const handle = createWorker(completionCli(() => report), { ...quiet, now: () => 100 })
  const worker = await mountWorker(handle, { host })
  try {
    const mainAgent = { state: 'done', stateStartedAt: 30, outcome: 'success' }
    for (const [row, outcome] of [
      [{ state: 'interrupted', stateStartedAt: 30 }, 'interruption'],
      [{ state: 'done', stateStartedAt: 30, mainAgent: { ...mainAgent, stopping: true } }, 'unconfirmed'],
      [{ state: 'done', stateStartedAt: 30, mainAgent, restoredUnconfirmed: true }, 'unconfirmed'],
      [{ state: 'done', stateStartedAt: 30, mainAgent, subagentObservation: 'unverifiable' }, 'unconfirmed']
    ] as const) {
      report = { state: 'working', stateStartedAt: 20 }
      await handle.look()
      report = row
      await handle.look()
      const stored = reviewRecord(host)
      assert.deepEqual([stored.done, stored.agent.review, stored.agent.outcome], [false, undefined, outcome])
    }
  } finally {
    await worker.deactivate()
  }
})

test('an in-flight poll cannot update a replacement link on the same terminal', async () => {
  let row: object = { state: 'working', stateStartedAt: 20 }
  let onQuery = () => {}
  let release = () => {}
  const querying = new Promise<void>(resolve => { onQuery = resolve })
  const blocked = new Promise<void>(resolve => { release = resolve })
  let hold = false
  const host = mockHost({ storage: { todos: [completionTodo] }, settings: { autoComplete: true } })
  const handle = createWorker(completionCli(async () => {
    if (hold) {
      onQuery()
      await blocked
    }
    return row
  }), { ...quiet, now: () => 100 })
  const worker = await mountWorker(handle, { host })
  const replacement = { ...completionTodo, text: 'Corrected wording', binding: { kind: 'project', hostId: 'local', projectId: 'pay', projectName: 'Payments' },
    agent: { ...completionLink, title: 'Replacement', sentAt: 25, state: 'working', started: true } }
  const panel = await mount(() => h(Button, { onPress: () => update(stored, () => [replacement]) }, 'Replace'), { host })
  let slow: Promise<void> | undefined
  try {
    await handle.look()
    hold = true
    row = { state: 'done', stateStartedAt: 30, mainAgent: { state: 'done', stateStartedAt: 30, outcome: 'success' } }
    slow = handle.look()
    await querying
    await panel.press({ text: 'Replace' })
    release()
    await slow
    assert.deepEqual(reviewRecord(host), replacement)
  } finally {
    release()
    await slow
    await panel.unmount()
    await worker.deactivate()
  }
})

test('overlapping worker looks share an agent observation and the next look reads again', async () => {
  let release = () => {}
  const blocked = new Promise<void>(resolve => { release = resolve })
  let reads = 0
  const host = mockHost({ storage: { todos: [completionTodo] } })
  const handle = createWorker(completionCli(async () => {
    reads++
    await blocked
    return { state: 'working', stateStartedAt: 20 }
  }), quiet)
  const worker = await mountWorker(handle, { host })
  const first = handle.look()
  let second: Promise<void> | undefined
  try {
    await setImmediate()
    assert.equal(reads, 1)
    second = handle.look()
    await setImmediate()
    assert.equal(reads, 1, 'one unresolved observation owns the snapshot')
    release()
    await Promise.all([first, second])
    await handle.look()
    assert.equal(reads, 2, 'a finished observation is not cached')
  } finally {
    release()
    await Promise.all([first, second])
    await worker.deactivate()
  }
})

test('worker shutdown drains an unresolved agent read, cancels its commit and rejects later looks', async () => {
  let release = () => {}
  const blocked = new Promise<void>(resolve => { release = resolve })
  let reads = 0
  const host = mockHost({ storage: { todos: [completionTodo] } })
  const handle = createWorker(completionCli(async () => {
    reads++
    await blocked
    return { state: 'working', stateStartedAt: 20 }
  }), quiet)
  const worker = await mountWorker(handle, { host })
  const active = handle.look()
  let stopped = false
  let closing: Promise<void> | undefined
  try {
    await setImmediate()
    assert.equal(reads, 1)
    closing = worker.deactivate().then(() => { stopped = true })
    await setImmediate()
    assert.equal(stopped, false, 'the worker still owns an unresolved CLI read')
    release()
    await Promise.all([active, closing])
    assert.equal(stopped, true)
    assert.deepEqual(host.data().storage.todos, [completionTodo])
    await handle.look()
    assert.equal(reads, 1)
  } finally {
    release()
    await Promise.all([active, closing])
    await worker.deactivate()
  }
})

test('a failed skill stop still drains observation and disposes the ledger before reporting every cause', async () => {
  for (const failCleanup of [false, true]) {
    const skillHome = await mkdtemp(join(tmpdir(), 'taskharbor-observation-stop-'))
    let held = false
    let release = () => {}
    let entered = () => {}
    const blocked = new Promise<void>(resolve => { release = resolve })
    const querying = new Promise<void>(resolve => { entered = resolve })
    let ledgerDisposed = false
    const host = mockHost({ storage: { todos: [completionTodo] }, settings: { agentSkill: true } })
    const handle = createWorker(completionCli(async () => {
      if (held) { entered(); await blocked }
      return { state: 'working', stateStartedAt: 20 }
    }), { ...quiet, skillHome })
    const worker = await mountWorker({
      default(orca) {
        handle.default({ ...orca, storage: { ...orca.storage, async set(key, value) {
          if (key === 'skill') throw new Error('fixture receipt unavailable')
          await orca.storage.set(key, value)
        }, onDidChange(listener) {
          const watch = orca.storage.onDidChange(listener)
          return { dispose() {
            watch.dispose()
            if (failCleanup) throw new Error('fixture storage unsubscribe unavailable')
          } }
        } }, settings: { ...orca.settings, onDidChange(listener) {
          const watch = orca.settings.onDidChange(listener)
          return { dispose() {
            watch.dispose()
            if (failCleanup) throw new Error('fixture settings unsubscribe unavailable')
          } }
        } }, events: { ...orca.events, on(name, listener) {
          const watch = orca.events.on(name, listener)
          return { dispose() {
            if (name === 'workspace.removed') ledgerDisposed = true
            watch.dispose()
            if (failCleanup && name === 'workspace.removed') throw new Error('fixture ledger unsubscribe unavailable')
          } }
        } } })
      },
      deactivate: handle.deactivate
    }, { host })
    let active: Promise<void> | undefined
    try {
      await handle.look()
      assert.ok(worker.logs.some(message => message.includes('fixture receipt unavailable')))
      const before = structuredClone(host.data().storage.todos)
      held = true
      active = handle.look()
      await querying
      let finished = false
      const closing = worker.deactivate().then(
        () => { finished = true; return undefined },
        (error: unknown) => { finished = true; return error }
      )
      await setImmediate()
      assert.deepEqual([finished, ledgerDisposed], [false, false])
      release()
      const [error] = await Promise.all([closing, active])
      assert.ok(error instanceof Error)
      assert.ok(error.message.includes('fixture receipt unavailable'))
      assert.ok(error.cause instanceof AggregateError, 'Orca preserves the worker error as deactivate cause')
      assert.ok(error.cause.errors.some((cause: unknown) => cause instanceof Error && cause.message.includes('fixture receipt unavailable')))
      if (failCleanup) {
        assert.ok(error.message.includes('fixture storage unsubscribe unavailable'))
        assert.ok(error.message.includes('fixture settings unsubscribe unavailable'))
        assert.ok(error.message.includes('fixture ledger unsubscribe unavailable'))
        assert.equal(error.cause.errors.length, 4, 'worker subscriptions, skill and ledger each retain their error')
      }
      assert.equal(ledgerDisposed, true)
      assert.deepEqual(host.data().storage.todos, before)
    } finally {
      release()
      await active
      // The retained rejection is expected; cleanup cannot make the failed receipt successful.
      await Promise.resolve().then(() => handle.deactivate()).then(() => undefined, () => undefined)
    }
  }
})

test('提前十五分钟只投递一次，扫描与重启不改变截止时刻', async () => {
  const deadlineAt = Date.UTC(2026, 10, 18, 15, 30)
  const at = deadlineAt - 15 * 60_000
  const todo = { id: 'refund', text: '核对退款边界', done: false, createdAt: 1, deadlineAt, remindBeforeMinutes: 15 }
  let now = at - 1
  const host = mockHost({ storage: { todos: [todo] }, results: { 'notifications.show': () => ({ delivered: true }) } })
  const start = () => createWorker(cli, { ...quiet, now: () => now })
  const handle = start()
  const worker = await mountWorker(handle, { host })
  await handle.look()
  assert.deepEqual(host.callsOf('notifications.show'), [])
  now = at
  await Promise.all([handle.look(), handle.look()])
  assert.deepEqual(host.callsOf('notifications.show').map((call) => (call as { body: string }).body), ['Scheduled — 核对退款边界'])
  await worker.deactivate()
  const restarted = start()
  const next = await mountWorker(restarted, { host })
  now = deadlineAt
  await restarted.look()
  assert.equal(host.callsOf('notifications.show').length, 1)
  assert.deepEqual(host.data().storage.todos, [todo])
  await next.deactivate()
})

test('状态栏按提前量显示即将到期，到点只算逾期，关闭桌面通知也能看到', async () => {
  const deadlineAt = Date.UTC(2026, 10, 18, 15, 30, 0, 250)
  const startAt = deadlineAt - 15 * 60_000
  const todo = { id: 'refund', text: '核对退款边界', done: false, createdAt: 1, deadlineAt, remindBeforeMinutes: 15 }
  let now = startAt - 1
  const host = mockHost({ storage: { todos: [todo] }, settings: { dueReminders: false } })
  const handle = createWorker(cli, { ...quiet, now: () => now })
  const worker = await mountWorker(handle, { host })
  try {
    await handle.look()
    assert.deepEqual(lastBar(host), { id: 'open', visible: true, text: 'TaskHarbor · 1 open', tone: 'neutral', tooltip: 'Next: 核对退款边界 · Open TaskHarbor' })
    now = startAt
    await handle.look()
    assert.deepEqual(lastBar(host), { id: 'open', visible: true, text: 'TaskHarbor · 1 open, 1 due soon', tone: 'warning', tooltip: 'Next: 核对退款边界 · Open TaskHarbor' })
    now = deadlineAt
    await handle.look()
    assert.deepEqual(lastBar(host), { id: 'open', visible: true, text: 'TaskHarbor · 1 open, 1 overdue', tone: 'danger', tooltip: 'Next: 核对退款边界 · Open TaskHarbor' })
    assert.deepEqual(host.callsOf('notifications.show'), [])
    assert.deepEqual(host.data().storage.todos, [todo])
  } finally {
    await worker.deactivate()
  }
})

test('关闭通知时状态栏仍按毫秒边界自动刷新，改期会重排，停用后不再刷新', async () => {
  const deadlineAt = Date.UTC(2026, 10, 18, 15, 30, 0, 250)
  const startAt = deadlineAt - 15 * 60_000
  const todo = { id: 'refund', text: '核对退款边界', done: false, createdAt: 1, deadlineAt, remindBeforeMinutes: 15 }
  mock.timers.enable({ apis: ['Date', 'setTimeout', 'setInterval'], now: startAt - 1 })
  const host = mockHost({ storage: { todos: [todo] }, settings: { dueReminders: false } })
  const worker = await mountWorker(createWorker(cli, { inbox: fakeInbox() }), { host })
  let replacement = { ...todo, deadlineAt: deadlineAt + 1_000 }
  const panel = await mount(() => h(Button, { onPress: () => update(stored, () => [replacement]) }, 'Reschedule'), { host })
  try {
    await setImmediate()
    assert.deepEqual(lastBar(host), { id: 'open', visible: true, text: 'TaskHarbor · 1 open', tone: 'neutral', tooltip: 'Next: 核对退款边界 · Open TaskHarbor' })
    mock.timers.tick(1)
    await setImmediate()
    assert.deepEqual(lastBar(host), { id: 'open', visible: true, text: 'TaskHarbor · 1 open, 1 due soon', tone: 'warning', tooltip: 'Next: 核对退款边界 · Open TaskHarbor' })
    await panel.press({ text: 'Reschedule' })
    await setImmediate()
    assert.equal((lastBar(host) as { text: string }).text, 'TaskHarbor · 1 open')
    mock.timers.tick(999)
    await setImmediate()
    assert.equal((lastBar(host) as { text: string }).text, 'TaskHarbor · 1 open')
    mock.timers.tick(1)
    await setImmediate()
    assert.equal((lastBar(host) as { text: string }).text, 'TaskHarbor · 1 open, 1 due soon')
    mock.timers.tick(15 * 60_000 - 1)
    await setImmediate()
    assert.equal((lastBar(host) as { text: string }).text, 'TaskHarbor · 1 open, 1 due soon')
    mock.timers.tick(1)
    await setImmediate()
    assert.equal((lastBar(host) as { text: string }).text, 'TaskHarbor · 1 open, 1 overdue')
    assert.deepEqual(host.callsOf('notifications.show'), [])
    assert.deepEqual(host.data().storage.todos, [replacement])
    replacement = { ...todo, deadlineAt: Date.now() + 15 * 60_000 + 1 }
    await panel.press({ text: 'Reschedule' })
    await setImmediate()
    assert.equal((lastBar(host) as { text: string }).text, 'TaskHarbor · 1 open')
    await worker.deactivate()
    const count = host.callsOf('statusBar.update').length
    mock.timers.tick(1)
    await setImmediate()
    assert.equal(host.callsOf('statusBar.update').length, count)
  } finally {
    await panel.unmount()
    await worker.deactivate()
    mock.timers.reset()
  }
})

test('a storage read that finishes after shutdown cannot update or reschedule the status bar', async () => {
  const deadlineAt = Date.UTC(2026, 10, 18, 15, 30, 0, 250)
  const startAt = deadlineAt - 15 * 60_000
  mock.timers.enable({ apis: ['Date', 'setTimeout', 'setInterval'], now: startAt - 1 })
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  let reads = 0
  const host = mockHost({ settings: { dueReminders: false }, results: {
    'storage.get': async (params: unknown) => {
      if ((params as { key?: unknown }).key !== 'todos') return { value: null }
      reads++
      await gate
      return { value: [{ id: 'refund', text: '核对退款边界', done: false, createdAt: 1, deadlineAt, remindBeforeMinutes: 15 }] }
    }
  } })
  let worker: Awaited<ReturnType<typeof mountWorker>> | undefined
  try {
    worker = await mountWorker(createWorker(cli, { inbox: fakeInbox() }), { host })
    await setImmediate()
    assert.ok(reads > 0)
    const stopped = worker.deactivate()
    release()
    await stopped
    const count = host.callsOf('statusBar.update').length
    mock.timers.tick(60_000)
    await setImmediate()
    assert.equal(host.callsOf('statusBar.update').length, count)
  } finally {
    release()
    await worker?.deactivate()
    mock.timers.reset()
  }
})
