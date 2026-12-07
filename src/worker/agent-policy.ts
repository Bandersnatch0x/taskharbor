import { agentLinkRef, sameAgentLink, type AgentLinkRef } from '../core/todo-decoder.ts'
import { observeAgent } from '../core/todos.ts'
import type { AgentIdentity, AgentObservation, Todo } from '../core/types.ts'

export function agentLinkKey(link: AgentIdentity & { environmentId?: string }): string {
  return link.sessionId !== undefined
    ? JSON.stringify([link.environmentId ?? '', 'session', link.hostId, link.workspaceId, link.sessionId])
    : JSON.stringify([link.environmentId ?? '', 'terminal', link.terminalId])
}

type AgentTarget = { key: string; link: AgentLinkRef }

/** Capture one read's identities and apply its results only to links still present at commit. */
export function planAgentObservation(todos: readonly Todo[]) {
  const targets = new Map<string, AgentTarget[]>()
  const environments = new Set<string>()
  for (const task of todos) {
    const link = task.agent
    if (!link || task.done || task.archivedAt !== undefined || link.state === 'gone') continue
    const target = { key: agentLinkKey(link), link: agentLinkRef(link) }
    const prior = targets.get(task.id)
    if (prior) prior.push(target)
    else targets.set(task.id, [target])
    environments.add(link.environmentId ?? '')
  }

  return {
    environments: [...environments],
    apply(
      current: readonly Todo[],
      states: ReadonlyMap<string, AgentObservation>,
      reachable: ReadonlySet<string>,
      autoComplete: boolean,
      now: number
    ): readonly Todo[] {
      let result: Todo[] | undefined
      current.forEach((task, index) => {
        const link = task.agent
        if (!link || task.done || task.archivedAt !== undefined || link.state === 'gone') return
        const target = targets.get(task.id)?.find(candidate => sameAgentLink(candidate.link, link))
        if (!target || !reachable.has(target.link.environmentId ?? '')) return
        const observation = states.get(target.key)
        if (!observation) return
        const updated = observeAgent(task, observation, autoComplete, now)
        if (updated === task) return
        result ??= current.slice()
        result[index] = updated
      })
      return result ?? current
    }
  }
}
