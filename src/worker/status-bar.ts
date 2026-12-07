import { nextDeadlineBoundary } from '../core/deadline.ts'
import { statusBarOf } from '../core/task-presentation.ts'
import type { Todo } from '../core/types.ts'

const ITEM_ID = 'open'
const POLL_MS = 60_000

type StatusBarPayload = {
  id: string
  visible: boolean
  text?: string
  tone?: 'neutral' | 'warning' | 'danger'
  tooltip?: string
}

export interface StatusBarOptions {
  load: () => Promise<readonly Todo[]>
  update: (payload: StatusBarPayload) => Promise<unknown>
  log: (message: string) => void
  now: () => number
  timers: boolean
}

/** Owns the status bar's refresh cadence; the worker only schedules it with other services. */
export function startStatusBar(options: StatusBarOptions) {
  let stopped = false
  let shown = ''
  let wake: ReturnType<typeof setTimeout> | undefined
  let queue: Promise<void> = Promise.resolve()

  async function refreshOnce(): Promise<void> {
    if (stopped) return
    clearTimeout(wake)
    let nextAt = options.now() + POLL_MS
    try {
      let todos: readonly Todo[]
      try {
        todos = await options.load()
      } catch (error) {
        if (stopped) return
        options.log(`status bar read failed: ${messageOf(error)}`)
        shown = ''
        try {
          await options.update({
            id: ITEM_ID,
            visible: true,
            text: 'TaskHarbor · Unavailable',
            tone: 'danger',
            tooltip: 'Could not refresh tasks · Open TaskHarbor to retry'
          })
        } catch (statusError) {
          options.log(`status bar error notice failed: ${messageOf(statusError)}`)
        }
        return
      }
      if (stopped) return
      const now = options.now()
      for (const todo of todos) {
        if (todo.done || todo.archivedAt !== undefined) continue
        const boundary = nextDeadlineBoundary(todo, now)
        if (boundary !== undefined) nextAt = Math.min(nextAt, boundary)
      }
      const state = statusBarOf(todos, now)
      const signature = JSON.stringify(state)
      if (signature === shown) return
      try {
        await options.update(state.visible
          ? { id: ITEM_ID, visible: true, text: state.text, tone: state.tone, tooltip: state.tooltip }
          : { id: ITEM_ID, visible: false })
        shown = signature
      } catch (error) {
        if (!stopped) {
          options.log(`status bar update failed: ${messageOf(error)}`)
          shown = ''
        }
      }
    } finally {
      if (options.timers && !stopped) wake = setTimeout(() => void refresh(), Math.max(0, nextAt - options.now()))
    }
  }

  function refresh(): Promise<void> {
    queue = queue.then(refreshOnce)
    return queue
  }

  return {
    refresh,
    stop(): Promise<void> {
      stopped = true
      clearTimeout(wake)
      return queue
    }
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
