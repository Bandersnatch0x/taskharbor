import { agentStates } from './agents.ts'
import { planAgentObservation } from './agent-policy.ts'
import type { Settings } from './settings.ts'
import type { OrcaCli } from './cli.ts'
import type { TaskLedger } from './ledger.ts'

const OBSERVATION_MS = 20_000

// One owner retains every read and accepted commit until it settles, including failures.
export function startAgentObservation(
  ledger: Pick<TaskLedger, 'tasks' | 'update'>,
  inputs: { cli: OrcaCli; settings: () => Promise<Settings>; now: () => number; log: (message: string) => void },
  automatic: boolean
) {
  let closed = false
  let flight: Promise<void> | undefined

  async function observe(): Promise<void> {
    const batch = planAgentObservation(await ledger.tasks())
    if (closed || !batch.environments.length) return
    const [observation, settings] = await Promise.allSettled([
      agentStates(inputs.cli, batch.environments, inputs.log),
      Promise.resolve().then(() => inputs.settings())
    ])
    if (settings.status === 'rejected') throw settings.reason
    if (observation.status === 'rejected') throw observation.reason
    if (closed) return
    const { states, reachable } = observation.value
    // Passing this check inside the ledger queue accepts a commit; stop then waits for it.
    await ledger.update(tasks => closed ? tasks : batch.apply(
      tasks, states, reachable, settings.value.autoComplete, inputs.now()
    ), 'agent')
  }

  function refresh(): Promise<void> {
    if (closed) return Promise.resolve()
    flight ??= observe().catch(error => {
      inputs.log(`agents failed: ${error instanceof Error ? error.message : String(error)}`)
    }).finally(() => { flight = undefined })
    return flight
  }

  const timer = automatic ? setInterval(() => void refresh(), OBSERVATION_MS) : undefined
  return {
    refresh,
    async stop(): Promise<void> {
      closed = true
      clearInterval(timer)
      await flight
    }
  }
}
