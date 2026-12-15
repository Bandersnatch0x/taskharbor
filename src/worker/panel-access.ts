import type { OrcaWorkerApi } from 'orca/worker'
import type { PanelNavigation } from '../protocol.ts'
import type { OrcaCli } from './cli.ts'

const PANEL_NAVIGATION_REPLY_MS = 500
const destinations: Record<string, PanelNavigation> = {
  'taskharbor.showToday': { screen: 'tasks', scope: 'today' },
  'taskharbor.showReviewQueue': { screen: 'review-queue' },
  'taskharbor.showReview': { screen: 'review' },
}

export function registerPanelAccess(orca: Pick<OrcaWorkerApi, 'commands' | 'panels'>, cli: OrcaCli): void {
  let requested = false
  let opening: Promise<string> | undefined
  let navigation: { intent: PanelNavigation; token: string } | null = null
  let waiting: { result: Promise<string>; finish: (result: string | Promise<string>) => void } | undefined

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
    waiting?.finish(opening)
    return opening
  }

  function waitForPanel() {
    let finish!: NonNullable<typeof waiting>['finish']
    const result = new Promise<string>(resolve => {
      const timer = setTimeout(open, PANEL_NAVIGATION_REPLY_MS)
      finish = value => {
        clearTimeout(timer)
        waiting = undefined
        resolve(value)
      }
    })
    return { result, finish }
  }

  for (const [command, destination] of Object.entries(destinations)) {
    orca.commands.register(command, () => {
      navigation = { intent: destination, token: crypto.getRandomValues(new Uint32Array(4)).join('-') }
      // A take confirms the panel is listening even while its response is in flight.
      const result = opening ?? (waiting ??= waitForPanel()).result
      orca.panels.post('navigation', {})
      return result
    })
  }
  orca.panels.handle('navigation.take', () => {
    if (navigation) waiting?.finish('')
    return navigation ?? { intent: null, token: null }
  })
  orca.panels.handle('navigation.ack', input => {
    if (navigation && input?.token === navigation.token) navigation = null
    return {}
  })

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
