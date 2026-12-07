import { assert, test } from 'orca/testing'
import { agentStates } from './agents.ts'
import { agentLinkKey } from './agent-policy.ts'
import type { OrcaCli } from './cli.ts'
import { setImmediate } from 'node:timers/promises'

test('a failed CLI branch retains its unresolved sibling until both have settled', async () => {
  for (const failed of ['worktree', 'terminal']) {
    let release = () => {}
    const blocked = new Promise<void>(resolve => { release = resolve })
    const errors: string[] = []
    let finished = false
    const active = agentStates(args => {
      if (args[0] === failed) throw new Error('snapshot branch failed')
      return blocked.then(() => ({ worktrees: [], terminals: [] }))
    }, ['paired'], message => errors.push(message)).then(result => {
      finished = true
      return result
    })
    try {
      await setImmediate()
      assert.equal(finished, false)
      release()
      const result = await active
      assert.deepEqual([...result.reachable], [])
      assert.deepEqual([...result.states], [])
      assert.equal(errors.length, 1)
      assert.ok(errors[0].includes('snapshot branch failed'))
    } finally { release(); await active }
  }
})

test('environment results commit only complete snapshots; failures and malformed envelopes are unreachable', async () => {
  const errors: string[] = []
  const cli: OrcaCli = async args => {
    const environment = args.find(arg => arg.startsWith('--environment='))
    if (environment === '--environment=offline') throw new Error('disconnected')
    if (environment === '--environment=corrupt') return { worktrees: 'not an array', terminals: [] }
    if (args[0] === 'worktree') return { worktrees: [{ agents: [{ paneKey: 'tab:pane', state: 'working', stateStartedAt: 9 }] }] }
    return { terminals: [{ handle: 'term_check', tabId: 'tab', leafId: 'pane' }] }
  }
  const result = await agentStates(cli, ['', 'offline', 'corrupt'], message => errors.push(message))
  assert.deepEqual([...result.reachable], [''])
  assert.deepEqual([...result.states], [['["","terminal","term_check"]', { state: 'working', stateAt: 9, settled: false }]])
  assert.equal(errors.length, 2)
  assert.ok(errors.some(message => message.includes('offline') && message.includes('disconnected')))
  assert.ok(errors.some(message => message.includes('corrupt')))
})

test('session observations suppress duplicate identity while legacy terminals retain a conservative waiting state', async () => {
  const agent = { paneKey: 'chat:main', orcaSessionId: 'session', structuredHostOwned: true,
    state: 'done', mainAgent: { state: 'done', stateStartedAt: 30, outcome: 'success' } }
  const place = { hostId: 'local', worktreeId: 'workspace', agents: [agent, agent] }
  const cli: OrcaCli = async args => args[0] === 'worktree' ? { worktrees: [place] }
    : { terminals: [null, { handle: 'term_wait', agentIdentity: 'codex' }, { handle: 'plain' }] }
  const result = await agentStates(cli, ['paired'], message => { throw new Error(message) })
  assert.deepEqual([...result.reachable], ['paired'])
  assert.deepEqual([...result.states], [['["paired","terminal","term_wait"]', { state: 'waiting', settled: false }]])
})

test('duplicate pane identities do not lend an arbitrary state to a terminal', async () => {
  const cli: OrcaCli = async args => args[0] === 'worktree' ? { worktrees: [{ agents: [
    { paneKey: 'tab:pane', state: 'working', stateStartedAt: 20 },
    { paneKey: 'tab:pane', state: 'done', stateStartedAt: 30, mainAgent: { state: 'done', stateStartedAt: 30, outcome: 'success' } }
  ] }] } : { terminals: [{ handle: 'term_ambiguous', tabId: 'tab', leafId: 'pane' }] }
  const result = await agentStates(cli, [''], message => { throw new Error(message) })
  assert.deepEqual([...result.states], [])
})

test('interruption, unverifiable children and stopping never settle a successful main result', async () => {
  for (const unsafe of [{ interrupted: true }, { restoredUnconfirmed: true }, { subagentObservation: 'unverifiable' }, { mainAgent: { state: 'done', stateStartedAt: 30, outcome: 'success', stopping: true } }]) {
    const cli: OrcaCli = async args => args[0] === 'worktree' ? { worktrees: [{ agents: [{
      paneKey: 't:p', state: 'done', mainAgent: { state: 'done', stateStartedAt: 30, outcome: 'success' }, ...unsafe
    }] }] } : { terminals: [{ handle: 'term_one', tabId: 't', leafId: 'p' }] }
    const result = await agentStates(cli, [''], message => { throw new Error(message) })
    const observation = result.states.get(agentLinkKey({ terminalId: 'term_one' }))
    assert.equal(observation?.settled, false)
    assert.equal(observation?.confirmed, false)
  }
})

test('identity evidence stays ambiguous in every order and legacy identity never overrides it', async () => {
  const active = { paneKey: 'one:main', state: 'working', stateStartedAt: 12 }
  const done = { paneKey: 'one:main', state: 'done', mainAgent: { state: 'done', stateStartedAt: 34, outcome: 'success' } }
  for (const evidence of [[], [active], [active, done], [done, active], [active, done, active]]) {
    for (const agentIdentity of ['', 'codex']) {
      const cli: OrcaCli = async args => args[0] === 'worktree'
        ? { worktrees: [{ agents: evidence }] }
        : { terminals: [{ handle: 'term_facts', tabId: 'one', leafId: 'main', agentIdentity }] }
      const result = await agentStates(cli, ['facts'], message => { throw new Error(message) })
      const expected = evidence.length > 1 ? undefined : evidence.length === 1
        ? { state: 'working', stateAt: 12, settled: false }
        : agentIdentity ? { state: 'waiting', settled: false } : undefined
      assert.deepEqual(result.states.get(agentLinkKey({ terminalId: 'term_facts', environmentId: 'facts' })), expected)
      assert.deepEqual([...result.reachable], ['facts'])
    }
  }
})

test('unique session facts survive projection and duplicate handles select the last actual observation', async () => {
  const working = { paneKey: 'tab:active', orcaSessionId: 'session', structuredHostOwned: true, state: 'working', stateStartedAt: 17 }
  for (const reverse of [false, true]) {
    const terminals = [
      { handle: 'term_reused', tabId: 'tab', leafId: 'active' },
      { handle: 'term_reused', agentIdentity: 'codex' }
    ]
    if (reverse) terminals.reverse()
    const cli: OrcaCli = async args => args[0] === 'worktree'
      ? { worktrees: [{ hostId: 'host', worktreeId: 'workspace', agents: [working] }] }
      : { terminals: [...terminals, { handle: 'term_reused' }, { handle: '' }] }
    const result = await agentStates(cli, ['remote'], message => { throw new Error(message) })
    const terminalKey = agentLinkKey({ terminalId: 'term_reused', environmentId: 'remote' })
    const session = [...result.states].filter(([key]) => key !== terminalKey)
    assert.equal(session.length, 1)
    assert.equal(session[0][0], '["remote","session","host","workspace","session"]')
    assert.deepEqual(session[0][1], { state: 'working', stateAt: 17, settled: false })
    assert.deepEqual(result.states.get(terminalKey), reverse
      ? { state: 'working', stateAt: 17, settled: false }
      : { state: 'waiting', settled: false })
  }
})
