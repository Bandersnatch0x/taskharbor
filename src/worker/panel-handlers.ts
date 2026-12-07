import type { OrcaWorkerApi } from 'orca/worker'
import type { InboxFile } from './files.ts'
import type { OrcaCli } from './cli.ts'
import { remoteLabels } from './remote.ts'
import { openWorkspace } from './workspace-open.ts'
import type { taskLedger } from './ledger.ts'
import type { startReminders } from './reminders.ts'
import type { Outcome } from '../protocol.ts'

type Ledger = ReturnType<typeof taskLedger>
type Reminders = ReturnType<typeof startReminders>
type WorkspaceHost = Pick<OrcaWorkerApi['host'], 'has' | 'call'>
type PanelHost = Pick<OrcaWorkerApi, 'panels' | 'log'> & { host: WorkspaceHost }

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function attempt<T extends object>(run: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, ...(await run()) }
  } catch (error) {
    return { ok: false, error: messageOf(error) }
  }
}

export function registerWorkerPanelHandlers(
  orca: PanelHost,
  deps: {
    inbox: Pick<InboxFile, 'path'>
    ledger: Pick<Ledger, 'refreshDirectory'>
    reminders: Pick<Reminders, 'act'>
    cli: OrcaCli
  },
): void {
  orca.panels.handle('inbox.path', () => ({ path: deps.inbox.path }))
  orca.panels.handle('reminder.act', input => attempt(async () => {
    await deps.reminders.act(input)
    return {}
  }))
  orca.panels.handle('projects.list', () =>
    attempt(async () => {
      const log = (message: string) => orca.log(message)
      const [directory, labels] = await Promise.all([deps.ledger.refreshDirectory(), remoteLabels(deps.cli, log)])
      return { ...directory, labels: [...new Set([...directory.labels, ...labels])].sort() }
    })
  )
  orca.panels.handle('workspace.open', target =>
    attempt(async () => { await openWorkspace(orca.host, deps.cli, target, message => orca.log(message)); return {} })
  )
}
