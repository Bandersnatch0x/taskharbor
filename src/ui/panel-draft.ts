import type { JsonValue } from 'orca/host'
import type { TaskForm } from './state.ts'

const SAVE_MS = 400

export function panelDraft(
  current: () => TaskForm,
  write: (value: JsonValue) => Promise<unknown>,
  failed: (error: unknown) => void
) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: JsonValue | undefined
  let writing = false
  let stopped = false

  function snapshot(): JsonValue {
    return Object.fromEntries(Object.entries(current()).filter(([, field]) => field !== undefined))
  }

  function drain(): void {
    if (writing || pending === undefined) return
    writing = true
    void (async () => {
      try {
        while (pending !== undefined) {
          const value = pending
          pending = undefined
          try { await write(value) } catch (error) { failed(error) }
        }
      } finally {
        writing = false
        drain()
      }
    })()
  }

  function schedule(): void {
    if (stopped) return
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      pending = snapshot()
      drain()
    }, SAVE_MS)
  }

  function stop(): void {
    if (stopped) return
    stopped = true
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    pending = snapshot()
    drain()
  }

  return { schedule, stop }
}
