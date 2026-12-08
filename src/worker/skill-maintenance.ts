import type { OrcaWorkerApi } from 'orca/worker'
import type { SkillSync } from './skill.ts'

const RECEIPT_KEY = 'skill'
const REPAIR_MS = 60_000

// Own the reconciliation lifecycle, including the gap between file changes and their receipt.
export function startSkillMaintenance(
  orca: Pick<OrcaWorkerApi, 'settings' | 'storage' | 'log'>,
  synchronize: (enabled: boolean, receipt: string | null) => Promise<SkillSync>,
  automatic: boolean
) {
  let closed = false
  let requested = false
  let flight: Promise<void> | undefined
  let closing: Promise<void> | undefined
  let pending: { before: string | null; result: SkillSync } | undefined
  let commitError: unknown
  let lastNotes = ''

  async function commit(): Promise<void> {
    if (!pending) return
    const { before, result } = pending
    if (result.written !== before) {
      if (result.written === null) await orca.storage.delete(RECEIPT_KEY)
      else await orca.storage.set(RECEIPT_KEY, result.written)
      orca.log(result.written === null ? 'removed the agent skill' : 'installed the agent skill')
    }
    if (lastNotes !== result.notes.join('\n')) {
      lastNotes = result.notes.join('\n')
      result.notes.forEach(note => orca.log(note))
    }
    pending = undefined
    commitError = undefined
  }

  async function reconcile(): Promise<void> {
    await commit()
    if (closed) return
    const enabled = (await orca.settings.get('agentSkill')) === true
    if (closed) return
    const receipt = await orca.storage.get(RECEIPT_KEY)
    if (closed) return
    const before = typeof receipt === 'string' ? receipt : null
    const result = await synchronize(enabled, before)
    pending = { before, result }
    // A completed filesystem operation must be recorded even when stop arrived during it.
    await commit()
  }

  function refresh(): Promise<void> {
    if (closed) return closing ?? Promise.resolve()
    requested = true
    if (!flight) {
      flight = (async () => {
        while (requested && !closed) {
          requested = false
          try { await reconcile() }
          catch (error) {
            if (pending) commitError = error
            orca.log(`agent skill failed: ${error instanceof Error ? error.message : String(error)}`)
          }
        }
      })().finally(() => {
        flight = undefined
        if (requested && !closed) return refresh()
      })
    }
    return flight
  }

  const watch = orca.settings.onDidChange(({ key }) => {
    if (key === 'agentSkill') void refresh()
  })
  const timer = automatic ? setInterval(() => void refresh(), REPAIR_MS) : undefined
  if (automatic) void refresh()
  return {
    refresh,
    stop(): Promise<void> {
      if (closing) return closing
      closed = true
      requested = false
      clearInterval(timer)
      closing = (async () => {
        const errors: unknown[] = []
        try { watch.dispose() }
        catch (error) { errors.push(error) }
        try { await flight }
        catch (error) { errors.push(error) }
        if (pending) errors.push(commitError ?? new Error('The agent skill receipt was not persisted.'))
        if (errors.length === 1) throw errors[0]
        if (errors.length) throw new AggregateError(errors, `Skill shutdown failed: ${errors.map(error => error instanceof Error ? error.message : String(error)).join('; ')}`)
      })()
      return closing
    }
  }
}
