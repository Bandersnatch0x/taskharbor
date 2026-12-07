import { assert, test } from 'orca/testing'
import type { AgentObservation, Todo } from '../core/types.ts'
import { agentLinkKey, planAgentObservation } from './agent-policy.ts'

test('agent identity keys keep environment and identity fields unambiguous', () => {
  const left = agentLinkKey({ terminalId: 'c', environmentId: 'a|b' })
  const right = agentLinkKey({ terminalId: 'b|c', environmentId: 'a' })
  assert.equal(left, '["a|b","terminal","c"]')
  assert.notEqual(left, right)
  assert.notEqual(left, agentLinkKey({ sessionId: 'c', hostId: 'a|b', workspaceId: '', environmentId: '' }))
})

const link = { terminalId: 't1', title: 'Fix', sentAt: 100 }
const todo = (id: string, extra: Partial<Todo> = {}): Todo => ({ id, text: `Task ${id}`, done: false, createdAt: 0, ...extra })
const local = new Set([''])
const running: AgentObservation = { state: 'working', stateAt: 102, settled: false }
const success: AgentObservation = { state: 'done', settled: true, outcome: 'success', outcomeAt: 103 }

function observe(list: readonly Todo[], observation: AgentObservation, autoComplete = true): readonly Todo[] {
  const plan = planAgentObservation(list)
  return plan.apply(list, new Map([[agentLinkKey(link), observation]]), local, autoComplete, 104)
}

test('an observation plan batches only active links and their environments', () => {
  const plan = planAgentObservation([
    todo('local', { agent: link }),
    todo('remote', { agent: { ...link, environmentId: 'paired' } }),
    todo('done', { agent: link, done: true }),
    todo('archived', { agent: link, archivedAt: 1 }),
    todo('gone', { agent: { ...link, state: 'gone' } }),
    todo('unlinked')
  ])
  assert.deepEqual(plan.environments, ['', 'paired'])
})

test('a prepared observation cannot update a task after its link changes or ends', () => {
  const original = todo('task', { agent: link })
  const plan = planAgentObservation([original])
  const states = new Map([[agentLinkKey(link), running]])
  const reboundLinks = [
    { ...link, sentAt: 101 },
    { ...link, environmentId: 'paired' },
    { ...link, terminalId: 'other' },
    { sessionId: 'session', hostId: 'host', workspaceId: 'workspace', title: 'Rebound', sentAt: 100 }
  ]
  for (const agent of reboundLinks) {
    const changed = [todo('task', { agent })]
    assert.equal(plan.apply(changed, states, local, true, 104), changed)
  }
  const completed = todo('task', { agent: link, done: true })
  const ended = [completed]
  assert.equal(plan.apply(ended, states, local, true, 104), ended)
})

test('a prepared session observation cannot cross a host, workspace, or session rebind', () => {
  const session = { sessionId: 's1', hostId: 'host', workspaceId: 'workspace', environmentId: 'paired', title: 'Fix', sentAt: 100 }
  const original = todo('session-task', { agent: session })
  const plan = planAgentObservation([original])
  const states = new Map([[agentLinkKey(session), running]])
  const changedLinks = [
    { ...session, sessionId: 's2' },
    { ...session, hostId: 'other-host' },
    { ...session, workspaceId: 'other-workspace' }
  ]
  for (const agent of changedLinks) {
    const changed = [todo('session-task', { agent })]
    assert.equal(plan.apply(changed, states, new Set(['paired']), true, 104), changed)
  }
})

test('duplicate stored ids keep each captured Agent link associated with its own result', () => {
  const list = [
    todo('legacy-id', { agent: link }),
    todo('legacy-id', { agent: { ...link, terminalId: 'remote', environmentId: 'paired' } })
  ]
  const plan = planAgentObservation(list)
  const states = new Map([
    [agentLinkKey(link), running],
    [agentLinkKey({ ...link, terminalId: 'remote', environmentId: 'paired' }), { ...running, state: 'blocked' as const }]
  ])
  const updated = plan.apply(list, states, new Set(['', 'paired']), true, 104)
  assert.deepEqual(updated.map(task => task.agent?.state), ['working', 'blocked'])
  assert.deepEqual(updated.map(task => task.agent?.started), [true, true])
})

test('an unreachable environment never turns a missing observation into a task update', () => {
  const remote = todo('remote', { agent: { ...link, environmentId: 'offline', state: 'working', started: true } })
  const list = [todo('local', { agent: link }), remote]
  const plan = planAgentObservation(list)
  const states = new Map([[agentLinkKey(link), running]])
  const updated = plan.apply(list, states, local, true, 104)
  assert.notEqual(updated[0], list[0])
  assert.equal(updated[1], remote)
  assert.equal(updated[1].agent?.state, 'working')
})

test('observed results preserve manual and review-required completion policies', () => {
  const list = [
    todo('review', { completionPolicy: 'review_required', agent: link }),
    todo('manual', { completionPolicy: 'manual', agent: link }),
    todo('legacy', { agent: link }),
    todo('unlinked', { completionPolicy: 'review_required' })
  ]
  for (const state of ['waiting', 'done'] as const) {
    const idle = observe(list, { ...success, state })
    assert.equal(idle.some(({ done, agent }) => done || agent?.started || agent?.review), false)
  }
  const working = observe(list, running)
  const unknown = observe(working, { ...success, outcome: undefined })
  assert.equal(unknown[0].done, false)
  assert.deepEqual(unknown[0].agent?.review, { status: 'pending', at: 103 })
  assert.equal(unknown[2].done, false, 'unknown is never auto-completed')
  const ended = observe(working, success)
  assert.deepEqual([ended[0].done, ended[0].agent?.review], [false, { status: 'pending', at: 103 }])
  assert.equal(ended[1].done, false)
  assert.deepEqual([ended[2].done, ended[2].completedBy], [true, 'auto'])
  assert.equal(ended[3].done, false)
  assert.equal(observe(working, success, false)[2].done, false)
  assert.equal(observe(ended, success), ended, 'repeated observations do not rewrite review')
})

test('new turns and unsafe results invalidate review without trusting the local clock', () => {
  const source = [todo('review', { completionPolicy: 'review_required', agent: { ...link, sentAt: 999999 } })]
  const working = observe(source, running)
  const ended = observe(working, success)
  assert.equal(ended[0].agent?.review?.status, 'pending', 'host clocks need not match sentAt')
  for (const outcome of ['failure', 'cancellation', 'superseded', 'interruption', 'unconfirmed'] as const) {
    assert.equal(observe(ended, { ...success, outcome })[0].agent?.review, undefined)
  }
  const newer = observe(ended, { ...running, stateAt: 105 })
  assert.equal(newer[0].agent?.review, undefined)
  assert.equal(newer[0].agent?.outcome, undefined)
  assert.equal(newer[0].agent?.outcomeAt, undefined)
  assert.equal(observe(newer, success)[0].agent?.review, undefined, 'an old turn cannot finish a newer one')
  assert.equal(observe(working, { ...success, settled: false })[0].agent?.review, undefined)
  assert.equal(observe(ended, { ...success, confirmed: false })[0].agent?.review, undefined)
  assert.equal(observe(working, { ...success, outcomeAt: NaN })[0].agent?.review, undefined)
  assert.equal(planAgentObservation(ended).apply(ended, new Map(), new Set(), true, 104), ended)
})
