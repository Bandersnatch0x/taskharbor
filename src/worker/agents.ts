import { AGENT_OUTCOMES, AGENT_STATES, type AgentObservation } from '../core/types.ts'
import { validInstant } from '../core/deadline.ts'
import { validId } from '../core/binding.ts'
import { agentLinkKey } from './agent-policy.ts'
import type { OrcaCli } from './cli.ts'

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function rows(value: unknown, field: string): Record<string, unknown>[] {
  const list = record(value) ? value[field] : undefined
  if (!Array.isArray(list)) throw new Error(`Missing ${field} array in agent snapshot`)
  return list.filter(record)
}

/** A main result alone cannot certify a restored, interrupted or still stopping turn. */
function observationOf(raw: Record<string, unknown>): AgentObservation {
  const main = record(raw.mainAgent) ? raw.mainAgent : undefined
  const active = raw.state === 'working' || raw.state === 'blocked'
  const interrupted = raw.interrupted === true || raw.state === 'interrupted' || main?.state === 'interrupted'
  const confirmed = !interrupted && raw.restoredUnconfirmed !== true && raw.subagentObservation !== 'unverifiable' && main?.stopping !== true
  const outcome = AGENT_OUTCOMES.find(value => value === main?.outcome)
  const result: AgentObservation = {
    state: main?.state === 'done' ? 'done' : AGENT_STATES.find(value => value === raw.state) ?? 'waiting',
    settled: confirmed && raw.state === 'done'
  }
  if (active && validInstant(raw.stateStartedAt)) result.stateAt = raw.stateStartedAt
  if (main?.state === 'done' && validInstant(main.stateStartedAt)) {
    result.outcomeAt = main.stateStartedAt
    if (outcome) result.outcome = outcome
  }
  if (interrupted) result.outcome = 'interruption'
  if (!confirmed) result.confirmed = false
  return result
}

type IdentityFact = { kind: 'unique'; observation: AgentObservation } | { kind: 'ambiguous' }
type TerminalFact = IdentityFact | { kind: 'legacy' } | { kind: 'unlinked' }

function claim(index: Map<string, IdentityFact>, key: string, observation: AgentObservation): void {
  index.set(key, index.has(key) ? { kind: 'ambiguous' } : { kind: 'unique', observation })
}

function terminalFact(terminal: Record<string, unknown>, panes: ReadonlyMap<string, IdentityFact>): TerminalFact {
  const pane = panes.get(`${terminal.tabId}:${terminal.leafId}`)
  if (pane) return pane
  return typeof terminal.agentIdentity === 'string' && terminal.agentIdentity ? { kind: 'legacy' } : { kind: 'unlinked' }
}

/** Commit only the identities supported by a complete environment's facts. */
function snapshot(ps: unknown, listed: unknown, environmentId: string): Map<string, AgentObservation> {
  const panes = new Map<string, IdentityFact>()
  const sessions = new Map<string, IdentityFact>()
  for (const place of rows(ps, 'worktrees')) {
    for (const raw of rows(place, 'agents')) {
      if (typeof raw.paneKey !== 'string') continue
      const observation = observationOf(raw)
      claim(panes, raw.paneKey, observation)
      if (raw.structuredHostOwned === true && validId(raw.orcaSessionId) && validId(place.hostId) && validId(place.worktreeId)) {
        const key = agentLinkKey({ sessionId: raw.orcaSessionId, hostId: place.hostId, workspaceId: place.worktreeId, environmentId })
        claim(sessions, key, observation)
      }
    }
  }
  const states = new Map<string, AgentObservation>()
  for (const [key, fact] of sessions) if (fact.kind === 'unique') states.set(key, fact.observation)
  for (const terminal of rows(listed, 'terminals')) {
    if (typeof terminal.handle !== 'string' || !terminal.handle) continue
    const fact = terminalFact(terminal, panes)
    const key = agentLinkKey({ terminalId: terminal.handle, environmentId })
    switch (fact.kind) {
      case 'unique': states.set(key, fact.observation); break
      case 'legacy': states.set(key, { state: 'waiting', settled: false }); break
      case 'ambiguous':
      case 'unlinked': break
    }
  }
  return states
}

/** Unreachable environments never become evidence that a linked agent has disappeared. */
export async function agentStates(
  cli: OrcaCli,
  environmentIds: readonly string[],
  log: (message: string) => void
): Promise<{ states: Map<string, AgentObservation>; reachable: Set<string> }> {
  const snapshots = await Promise.allSettled(environmentIds.map(async id => {
    const environment = `--environment=${id || 'local'}`
    const [ps, terminals] = await Promise.allSettled([
      Promise.resolve().then(() => cli(['worktree', 'ps', environment])),
      Promise.resolve().then(() => cli(['terminal', 'list', '--limit=200', environment]))
    ])
    if (ps.status === 'rejected') throw ps.reason
    if (terminals.status === 'rejected') throw terminals.reason
    return snapshot(ps.value, terminals.value, id)
  }))
  const states = new Map<string, AgentObservation>()
  const reachable = new Set<string>()
  snapshots.forEach((result, index) => {
    const id = environmentIds[index]
    if (result.status === 'fulfilled') {
      reachable.add(id)
      for (const [key, state] of result.value) states.set(key, state)
    } else {
      const error: unknown = result.reason
      log(`could not read agent states${id ? ` on ${id}` : ''}: ${error instanceof Error ? error.message : String(error)}`)
    }
  })
  return { states, reachable }
}
