import { readTodos } from './snapshot-fixture.ts'
import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { createWorker } from '../worker.ts'
import { agentLinkRef, parseTodos, sameAgentLink } from '../core/todo-decoder.ts'
import { exportJson, importFile } from '../core/transfer.ts'
import { parseActivity } from '../core/activity.ts'
import type { AgentLink, Todo } from '../core/types.ts'
import type { OrcaCli } from './cli.ts'

const identity = { sessionId: 'actual-chat', hostId: 'ssh:build', workspaceId: 'p::/repo/fix' }
const link: AgentLink = { ...identity, title: 'Codex chat', sentAt: 10 }
const task: Todo = { id: 'review-chat', text: 'Review the result', createdAt: 1, done: false, completionPolicy: 'review_required', agent: link }
const quiet = { timers: false, now: () => 100, inbox: { path: '/fixture/inbox', take: async () => undefined, ack: async () => undefined } }
const active = { state: 'working', stateStartedAt: 20 }
const finished = { state: 'done', stateStartedAt: 40, mainAgent: { state: 'done', stateStartedAt: 30, outcome: 'success' } }
function chatCli(rows: () => unknown[], calls: string[][] = []): OrcaCli {
  return async args => {
    calls.push([...args])
    if (args[0] === 'worktree' && args[1] === 'ps') return { worktrees: rows(), truncated: false }
    if (args[0] === 'terminal' && args[1] === 'list') return { terminals: [] }
    throw new Error(`Unexpected command: ${args[0]} ${args[1]}`)
  }
}
const place = (report: object) => ({ hostId: identity.hostId, worktreeId: identity.workspaceId, agents: [{ paneKey: 'chat:main', orcaSessionId: identity.sessionId, structuredHostOwned: true, ...report }] })

test('chat identity remains distinct from terminal handles and survives JSON backup', () => {
  const parsed = parseTodos([task])[0]
  assert.deepEqual(parsed.agent, link)
  assert.deepEqual(importFile(exportJson([parsed], [], 100), [], [], 'default', () => 'unused', 101, '2026-11-19').todos, [parsed])
  assert.equal(sameAgentLink(link, { terminalId: identity.sessionId, sentAt: 10 }), false)
  assert.equal(sameAgentLink(link, { ...identity, hostId: 'local', sentAt: 10 }), false)
  assert.equal(sameAgentLink(link, { ...identity, workspaceId: 'other', sentAt: 10 }), false)
  assert.equal(sameAgentLink(link, { ...identity, sentAt: 11 }), false)
  assert.equal(parseTodos([{ ...task, agent: { ...link, terminalId: 'term_forged' } }])[0].agent, undefined)
})

test('obsolete input and direct launch requests are unavailable and cause no host or CLI action', async () => {
  const calls: string[][] = []
  const host = mockHost()
  const worker = await mountWorker(createWorker(chatCli(() => [], calls), quiet), { host })
  try {
    const request = worker.request as (method: string, input: unknown) => Promise<unknown>
    for (const method of ['agent.send', 'agent.launch', 'todo.link', 'agents.list']) {
      await assert.rejects(() => request(method, { terminalId: 'term_existing', prompt: 'Do not send', workspaceId: 'existing' }))
    }
    assert.deepEqual(calls, [])
    assert.equal(host.callsOf('agent.launch').length, 0)
    assert.equal(host.callsOf('terminal.sendText').length, 0)
  } finally { await worker.deactivate() }
})

test('a chat result requires its current session, target and round for human acceptance', async () => {
  let report: object = active
  const calls: string[][] = []
  const host = mockHost({ storage: { todos: [task] as never }, settings: { autoComplete: true } })
  const handle = createWorker(chatCli(() => [place(report)], calls), quiet)
  const worker = await mountWorker(handle, { host })
  try {
    await handle.look()
    report = { ...finished, state: 'working', stateStartedAt: 20 }
    await handle.look()
    assert.equal((await readTodos(worker))[0].agent?.review, undefined)
    report = finished
    await handle.look()
    const [pending] = await readTodos(worker)
    assert.equal(pending.done, false)
    assert.deepEqual(pending.agent?.review, { status: 'pending', at: 30 })
    const input = { id: task.id, link: agentLinkRef(link), at: 30, action: 'accept' as const }
    for (const changed of [{ ...identity, sessionId: 'other-chat' }, { ...identity, hostId: 'local' }, { ...identity, workspaceId: 'other' }]) {
      assert.equal((await worker.request('todo.review', { ...input, link: { ...changed, sentAt: link.sentAt } })).ok, false)
    }
    assert.equal((await worker.request('todo.complete', { id: task.id, done: true })).ok, false)
    assert.deepEqual(await worker.request('todo.review', { ...input, action: 'changes_requested' }), { ok: true })
    await handle.look()
    assert.equal((await readTodos(worker))[0].agent?.review?.status, 'changes_requested')
    assert.equal((await worker.request('todo.review', input)).ok, false)
    report = { state: 'working', stateStartedAt: 50 }
    await handle.look()
    report = { state: 'done', stateStartedAt: 60, mainAgent: { state: 'done', stateStartedAt: 60, outcome: 'success' } }
    await handle.look()
    assert.equal((await worker.request('todo.review', input)).ok, false)
    assert.deepEqual(await worker.request('todo.review', { ...input, at: 60 }), { ok: true })
    assert.equal((await readTodos(worker))[0].completedBy, 'review')
    const events = parseActivity(host.data().storage.activity)
    assert.equal(events.filter(event => event.kind === 'review_requested').length, 2)
    assert.deepEqual(events.filter(event => event.kind === 'review_decided').map(event => [event.detail, event.actor]), [['changes_requested', 'user'], ['accepted', 'user']])
    assert.equal(events.filter(event => event.kind === 'completed').length, 1)
    assert.ok(calls.every(args => args[0] === 'worktree' || args[0] === 'terminal' && args[1] === 'list'))
    assert.ok(calls.every(args => args.includes('--environment=local')))
  } finally { await worker.deactivate() }
})

test('human acceptance refuses a duplicate legacy task ID and preserves every record', async () => {
  const pending: Todo = { ...task, agent: { ...link, state: 'done', outcome: 'success', outcomeAt: 30, review: { status: 'pending', at: 30 } } }
  const duplicate: Todo = { ...pending, text: 'Second record with the same ID' }
  const host = mockHost({ storage: { todos: [pending, duplicate] as never } })
  const worker = await mountWorker(createWorker(chatCli(() => []), quiet), { host })
  try {
    const result = await worker.request('todo.review', { id: task.id, link: agentLinkRef(link), at: 30, action: 'accept' })
    assert.equal(result.ok, false)
    assert.deepEqual(host.data().storage.todos, [pending, duplicate])
  } finally { await worker.deactivate() }
})

test('missing, ambiguous, foreign-host, unowned, interrupted and failed chat observations never create review', async () => {
  for (const situation of ['missing', 'ambiguous', 'other-host', 'other-workspace', 'unowned', 'failure', 'interrupted', 'unconfirmed']) {
    let rows: unknown[] = [place(active)]
    const host = mockHost({ storage: { todos: [task] as never } })
    const handle = createWorker(chatCli(() => rows), quiet)
    const worker = await mountWorker(handle, { host })
    try {
      await handle.look()
      const candidate = place(finished)
      if (situation === 'missing') rows = []
      if (situation === 'ambiguous') rows = [candidate, candidate]
      if (situation === 'other-host') rows = [{ ...candidate, hostId: 'local' }]
      if (situation === 'other-workspace') rows = [{ ...candidate, worktreeId: 'other' }]
      if (situation === 'unowned') rows = [place({ ...finished, structuredHostOwned: false })]
      if (situation === 'failure') rows = [place({ ...finished, mainAgent: { ...finished.mainAgent, outcome: 'failure' } })]
      if (situation === 'interrupted') rows = [place({ ...finished, interrupted: true })]
      if (situation === 'unconfirmed') rows = [place({ ...finished, restoredUnconfirmed: true })]
      await handle.look()
      const [todo] = await readTodos(worker)
      assert.equal(todo.done, false, situation)
      assert.equal(todo.agent?.review, undefined, situation)
    } finally { await worker.deactivate() }
  }
})
