// Compose TaskHarbor services at the privileged host boundary; TaskLedger owns task writes.
import type { OrcaWorkerApi } from 'orca/worker'
import { randomUUID } from 'node:crypto'
import { summaryOf } from './core/task-presentation.ts'
import { homedir } from 'node:os'
import { skillText } from './core/skill.ts'
import { TODOS_KEY } from './core/types.ts'
import { registerWorkerPanelHandlers } from './worker/panel-handlers.ts'
import { startAgentObservation } from './worker/agent-observation.ts'
import { autoArchive } from './worker/chores.ts'
import { parseSettings, type Settings } from './worker/settings.ts'
import { runOrcaCli, type OrcaCli } from './worker/cli.ts'
import { inboxFile, type InboxFile } from './worker/files.ts'
import { syncSkill } from './worker/skill.ts'
import { startSkillMaintenance } from './worker/skill-maintenance.ts'
import { registerPanelAccess } from './worker/panel-access.ts'
import { startReminders } from './worker/reminders.ts'
import { registerLaunches } from './worker/launches.ts'
import { taskLedger } from './worker/ledger.ts'
import { startStatusBar } from './worker/status-bar.ts'

const INBOX_MS = 5_000
const CHORES_MS = 60_000

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export interface WorkerOptions {
  /** The inbox file; tests stand in for the disk. */
  inbox?: InboxFile
  /** The home folder to keep the agent skill installed in. Without one the skill is left alone. */
  skillHome?: string
  /** Whether to keep looking on timers. Tests turn them off and call for a look themselves. */
  timers?: boolean
  /** 提醒、归档及状态栏共用的时钟。 */
  now?: () => number
}

/** What a test may ask the worker to do now, instead of waiting for its timers. */
export interface WorkerHandle {
  /** A worker module is a bag of exports. */
  [key: string]: unknown
  default: (orca: OrcaWorkerApi) => void
  deactivate: () => Promise<void>
  /** One look at the inbox, the agents and the clock. */
  look: () => Promise<void>
}

/**
 * The worker module, given the way to run the `orca` CLI. Workspaces of this Orca go through
 * the plugin host API; paired Orca servers and agents beyond the focused workspace can only be
 * reached by the CLI.
 */
export function createWorker(cli: OrcaCli, options: WorkerOptions = {}): WorkerHandle {
  let running: ReturnType<typeof start> | undefined
  return {
    default: orca => { running = start(orca, cli, options) },
    deactivate: () => running?.stop() ?? Promise.resolve(),
    look: () => running?.look() ?? Promise.resolve()
  }
}

const worker = createWorker(runOrcaCli, { skillHome: homedir() })
export default worker.default
/** Orca awaits this before it stops the worker. */
export const deactivate = worker.deactivate

function start(
  orca: OrcaWorkerApi,
  cli: OrcaCli,
  options: WorkerOptions
): { stop: () => Promise<void>; look: () => Promise<void> } {
  const inbox = options.inbox ?? inboxFile()
  const clock = options.now ?? Date.now
  const ledger = taskLedger(orca, clock, randomUUID)
  const reminders = startReminders(orca, ledger.tasks, clock, options.timers !== false)
  const skillHome = options.skillHome
  const skill = skillHome === undefined ? undefined : startSkillMaintenance(
    orca, async (enabled, receipt) => syncSkill(skillHome, await skillText(), enabled, receipt), options.timers !== false
  )

  let statusStopped = false
  let closing: Promise<void> | undefined
  const statusBar = startStatusBar({
    load: ledger.tasks,
    update: payload => orca.host.call('statusBar.update', payload),
    log: message => orca.log(message),
    now: clock,
    timers: options.timers !== false
  })

  const storageWatch = orca.storage.onDidChange(({ key }) => {
    if (key === TODOS_KEY) {
      void statusBar.refresh()
      if (options.timers !== false) void checkReminders()
    }
  })
  void statusBar.refresh()

  orca.commands.register('taskharbor.summary', async () => summaryOf(await ledger.tasks()))

  async function settings(): Promise<Settings> {
    return parseSettings(await orca.settings.get())
  }

  registerLaunches(orca, { cli, now: clock, ledger, settings })

  registerPanelAccess(orca, cli)

  registerWorkerPanelHandlers(orca, { inbox, ledger, reminders, cli })

  const observation = startAgentObservation(ledger, { cli, settings, now: clock, log: message => orca.log(message) }, options.timers !== false)

  async function chores(): Promise<void> {
    const { archiveAfterDays } = await settings()
    if (statusStopped) return
    await ledger.update(todos => statusStopped ? todos : autoArchive(todos, archiveAfterDays, clock()), 'system')
    if (statusStopped) return
    await Promise.all([reminders.check(), ledger.refreshDirectory()])
  }

  const guarded = (name: string, run: () => Promise<void>) => (): Promise<void> =>
    statusStopped ? Promise.resolve() : run().catch((error: unknown) => orca.log(`${name} failed: ${messageOf(error)}`))
  const lookAtInbox = guarded('inbox', () => ledger.takeInbox(inbox))
  const lookAtClock = guarded('chores', chores)
  const checkReminders = guarded('reminders', reminders.check)
  const settingsWatch = orca.settings.onDidChange(({ key }) => {
    if ((key === 'dueReminders' || key === 'quietHours') && options.timers !== false) void checkReminders()
  })

  const timers =
    options.timers === false
      ? []
      : [
          setInterval(() => void lookAtInbox(), INBOX_MS),
          setInterval(() => void lookAtClock(), CHORES_MS)
        ]
  if (options.timers !== false) {
    void lookAtInbox()
    void lookAtClock()
  }




  return {
    stop(): Promise<void> {
      if (closing) return closing
      statusStopped = true
      timers.forEach((timer) => clearInterval(timer))
      closing = (async () => {
        const errors: unknown[] = []
        const stopping: Promise<void>[] = [statusBar.stop()]
        for (const cleanup of [
          () => storageWatch.dispose(),
          () => settingsWatch.dispose(),
          observation.stop,
          () => skill?.stop(),
          reminders.stop
        ]) {
          try { stopping.push(Promise.resolve(cleanup())) }
          catch (error) { errors.push(error) }
        }
        const results = await Promise.allSettled(stopping)
        for (const result of results) if (result.status === 'rejected') errors.push(result.reason)
        try { await ledger.stop() }
        catch (error) { errors.push(error) }
        if (errors.length) throw new AggregateError(errors, `Worker shutdown failed: ${errors.map(messageOf).join('; ')}`)
      })()
      return closing
    },
    async look() {
      for (const run of [lookAtInbox, observation.refresh, lookAtClock, () => skill?.refresh(), statusBar.refresh]) {
        if (statusStopped) return
        await run()
      }
    }
  }
}
