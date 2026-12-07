import type { OrcaWorkerApi } from 'orca/worker'
import type { OrcaCli } from './cli.ts'

// Own the command-to-panel handoff; only simultaneous opens share discovery.
export function registerPanelAccess(orca: Pick<OrcaWorkerApi, 'commands' | 'panels'>, cli: OrcaCli): void {
  let requested = false
  let opening: Promise<string> | undefined

  async function discoverAndOpen(): Promise<string> {
    try {
      const response = await cli(['plugin', 'list'])
      const rows = Array.isArray(response) ? response : response && typeof response === 'object'
        && 'plugins' in response ? response.plugins : undefined
      if (!Array.isArray(rows)) throw new Error('The plugin list is not an array.')
      const candidates = new Map<string, boolean>()
      for (const row of rows) {
        if (!row || typeof row !== 'object' || !('pluginKey' in row)
          || typeof row.pluginKey !== 'string' || !row.pluginKey.endsWith('.taskharbor')) continue
        candidates.set(row.pluginKey, candidates.get(row.pluginKey) === true || ('isDev' in row && row.isDev === true))
      }
      const development = [...candidates].filter(([, dev]) => dev)
      const eligible = development.length ? development : [...candidates]
      if (!eligible.length) return 'TaskHarbor is not available in the installed plugin list.'
      if (eligible.length !== 1) throw new Error('More than one TaskHarbor installation matches; no panel was opened.')
      await cli(['plugin', 'open', eligible[0][0], '--panel=taskharbor'])
      return ''
    } catch (error) {
      return `Could not open the TaskHarbor panel: ${error instanceof Error ? error.message : String(error)}`
    }
  }

  function open(): Promise<string> {
    opening ??= discoverAndOpen().finally(() => { opening = undefined })
    return opening
  }

  orca.commands.register('taskharbor.open', open)
  orca.commands.register('taskharbor.quickAdd', () => {
    requested = true
    orca.panels.post('compose', {})
    return open()
  })
  orca.panels.handle('compose.take', () => {
    const pending = requested
    requested = false
    return { pending }
  })
}
