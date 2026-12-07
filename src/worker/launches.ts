import type { OrcaWorkerApi } from 'orca/worker'
import { randomUUID } from 'node:crypto'
import { validId } from '../core/binding.ts'
import { launchReceipt, parseLaunchTarget, validLaunchOperationId, type LaunchPreview, type LaunchResult, type LaunchTarget } from '../core/launch.ts'
import { uniqueTodo } from '../core/todo-changes.ts'
import { type LaunchBefore, type StoredLaunch } from '../core/launch-journal.ts'
import { agentLinkRef } from '../core/todo-decoder.ts'
import type { Todo } from '../core/types.ts'
import type { WorkspaceTarget } from '../protocol.ts'
import { hostDirectory } from './directory.ts'
import { OrcaCliError, type OrcaCli } from './cli.ts'
import { promptOf, type Settings } from './settings.ts'
import type { TaskLedger } from './ledger.ts'

const PREVIEW_MS = 10 * 60_000
type Prepared = { preview: LaunchPreview; before: LaunchBefore; expiresAt: number }
type Dependencies = {
  cli: OrcaCli
  now: () => number
  ledger: TaskLedger
  settings: () => Promise<Settings>
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function beforeOf(todo: Todo): LaunchBefore {
  const agent = todo.agent
  return { text: todo.text, ...(todo.acceptance ? { acceptance: todo.acceptance } : {}), ...(todo.binding ? { binding: todo.binding } : {}), ...(agent ? { agent: agentLinkRef(agent) } : {}), ...(todo.launch ? { launchId: todo.launch.id } : {}) }
}

export async function verifiedLaunchTarget(orca: OrcaWorkerApi, cli: OrcaCli, target: WorkspaceTarget): Promise<LaunchTarget> {
  if (!validId(target?.hostId) || !validId(target.projectId) || !validId(target.workspaceId)) throw new Error('Choose a project and Worktree explicitly.')
  const directory = await hostDirectory(orca.host, message => orca.log(message))
  const project = directory.projects.find(project => project.hostId === target.hostId && project.id === target.projectId)
  const workspace = project?.workspaces.find(workspace => workspace.id === target.workspaceId)
  if (directory.coverage.projects !== 'listed' || directory.coverage.workspaces !== 'listed' || !project || workspace?.kind !== 'worktree' || !workspace.uniqueId) throw new Error('Orca cannot verify this Worktree. Reselect its binding before launching.')
  // workspace.id is itself a host selector (an `identity:…` key from workspace.list); nesting it
  // under `id:` resolves to nothing. Pass it verbatim and verify host and path on the reply.
  const answer = await cli(['worktree', 'show', '--environment=local', `--worktree=${workspace.id}`])
  const shown = record(answer) && record(answer.worktree) ? answer.worktree : undefined
  const address = shown && record(shown.address) ? shown.address : undefined
  const environment = shown && record(shown.environment) ? shown.environment : undefined
  if (!shown || !address || address.worktree !== workspace.id || shown.hostId !== project.hostId || shown.path !== workspace.path || !environment || address.environment !== environment.id) throw new Error('The CLI workspace does not match the selected host and directory. Nothing was launched.')
  const verified = parseLaunchTarget({ binding: { kind: 'workspace', hostId: project.hostId, projectId: project.id, projectName: project.name, workspaceId: workspace.id, workspaceName: workspace.name }, path: workspace.path, environment: address.environment, worktree: address.worktree, resolvedId: shown.id })
  if (!verified || !/^(\/|[A-Za-z]:[\\/]|\\\\)/.test(verified.path)) throw new Error('Orca returned no verified absolute launch address.')
  return verified
}

export function registerLaunches(orca: OrcaWorkerApi, dependencies: Dependencies): void {
  const { cli, now, ledger, settings } = dependencies
  const previews = new Map<string, Prepared>()
  const inFlight = new Map<string, Promise<LaunchResult>>()
  const completed = new Map<string, StoredLaunch>()

  async function saveResult(entry: StoredLaunch): Promise<LaunchResult> {
    const result = await ledger.recordLaunch(entry)
    completed.delete(entry.preview.id)
    return result
  }

  async function prepare(input: { todoId: string; target: WorkspaceTarget; agent: string }): Promise<LaunchPreview> {
    if (!validId(input?.todoId) || typeof input.agent !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/.test(input.agent)) throw new Error('Choose a valid to-do and agent.')
    return ledger.launches(async (todos, entries) => {
      if (entries.some(entry => entry.preview.todoId === input.todoId && entry.result.state === 'unknown')) throw new Error('An earlier launch has an unknown outcome. Inspect its target before starting another conversation.')
      const todo = uniqueTodo(todos, input.todoId)
      if (!todo || todo.done || todo.archivedAt !== undefined || !todo.text.trim()) throw new Error('This to-do is no longer open.')
      const target = await verifiedLaunchTarget(orca, cli, input.target)
      if (todo.binding?.kind === 'workspace' && (todo.binding.hostId !== target.binding.hostId || todo.binding.projectId !== target.binding.projectId || todo.binding.workspaceId !== target.binding.workspaceId)) throw new Error('Change the to-do binding before selecting a different Worktree.')
      const before = beforeOf(todo)
      const fields = { todoId: todo.id, agent: input.agent, text: todo.text, prompt: promptOf(todo, await settings()), target }
      for (const [id, prepared] of previews) {
        if (prepared.expiresAt <= now()) previews.delete(id)
        else if (JSON.stringify({ ...prepared.preview, id: undefined }) === JSON.stringify({ ...fields, id: undefined }) && JSON.stringify(prepared.before) === JSON.stringify(before)) return { value: prepared.preview }
      }
      while (previews.size >= 50) previews.delete(previews.keys().next().value!)
      const preview = { id: randomUUID(), ...fields }
      previews.set(preview.id, { preview, before, expiresAt: now() + PREVIEW_MS })
      return { value: preview }
    })
  }

  async function submit(id: string): Promise<LaunchResult> {
    if (!validId(id)) throw new Error('Invalid launch confirmation.')
    const cached = completed.get(id)
    if (cached) return saveResult(cached)
    const claimed = await ledger.launches(async (todos, entries) => {
      const existing = entries.find(entry => entry.preview.id === id)
      if (existing) return { value: { entry: existing, fresh: false } }
      const prepared = previews.get(id)
      if (!prepared || prepared.expiresAt <= now()) throw new Error('This launch preview expired. Review a fresh preview.')
      const { preview, before } = prepared
      const todo = uniqueTodo(todos, preview.todoId)
      if (!todo || todo.done || todo.archivedAt !== undefined || JSON.stringify(beforeOf(todo)) !== JSON.stringify(before)) throw new Error('The to-do changed after preview. Nothing was launched.')
      if (entries.some(entry => entry.preview.todoId === todo.id && entry.result.state === 'unknown')) throw new Error('Another launch has an unknown outcome. Nothing was retried.')
      const target = await verifiedLaunchTarget(orca, cli, { hostId: preview.target.binding.hostId, projectId: preview.target.binding.projectId, workspaceId: preview.target.binding.workspaceId })
      if (JSON.stringify(target) !== JSON.stringify(preview.target) || promptOf(todo, await settings()) !== preview.prompt) throw new Error('The launch target or prompt changed. Review a fresh preview.')
      const entry: StoredLaunch = { preview, before, cwd: process.cwd(), result: { id, todoId: todo.id, target: preview.target, state: 'unknown', message: 'Launch outcome unknown. Inspect the target; do not submit a fresh launch.' } }
      return { value: { entry, fresh: true }, entry }
    })
    if (!claimed.fresh) return !claimed.entry.imported && claimed.entry.result.state === 'launched' ? saveResult(claimed.entry) : claimed.entry.result
    previews.delete(id)
    return execute(claimed.entry)
  }

  async function execute(previous: StoredLaunch, operationId?: string): Promise<LaunchResult> {
    const { preview } = previous
    const id = preview.id
    let result: LaunchResult
    try {
      const answer = await cli(['agent', 'launch', `--environment=${preview.target.environment}`, `--worktree=${preview.target.worktree}`, `--agent=${preview.agent}`, `--prompt=${preview.prompt}`, '--focus', ...(operationId ? [`--retry-launch=${operationId}`] : [])], previous.cwd ? { cwd: previous.cwd } : undefined)
      const receipt = operationId && (!record(answer) || answer.operationId !== operationId) ? undefined : launchReceipt(answer, preview, now())
      result = receipt ? { id, todoId: preview.todoId, target: preview.target, state: 'launched', receipt, message: 'Launch receipt recorded.' }
        : { ...previous.result, message: 'Orca returned no matching launch receipt. Inspect the target; no automatic retry.' }
    } catch (error) {
      const details = error instanceof OrcaCliError && record(error.details) ? error.details : undefined
      const failed = !operationId && error instanceof OrcaCliError && details?.launchOutcome !== 'unknown' && ['invalid_argument', 'incompatible_runtime', 'selector_ambiguous', 'LINEAGE_PARENT_AMBIGUOUS'].includes(error.code ?? '')
      const recoveryId = operationId ?? (validId(details?.operationId) ? details.operationId : undefined)
      result = { ...previous.result, state: failed ? 'failed' : 'unknown',
        ...(recoveryId ? { operationId: recoveryId } : {}), canRecover: !failed && !!previous.cwd && validLaunchOperationId(recoveryId),
        message: `${failed ? 'Launch refused before starting' : 'Launch outcome unknown'}: ${error instanceof Error ? error.message : String(error)}. No automatic retry.` }
    }
    const entry = { ...previous, result }
    completed.set(id, entry)
    return saveResult(entry)
  }

  async function recover(id: string): Promise<LaunchResult> {
    const cached = completed.get(id)
    if (cached) return saveResult(cached)
    const entry = await ledger.launches(async (todos, entries) => {
      const existing = entries.find(entry => entry.preview.id === id)
      if (!existing) throw new Error('The recorded launch operation is missing.')
      if (existing.imported) throw new Error('Imported launch history cannot authorize a replay on this installation.')
      if (existing.result.state !== 'unknown') return { value: existing }
      if (!existing.cwd || !validLaunchOperationId(existing.result.operationId)) throw new Error('Orca provided no replayable operation ID and original directory. No launch was retried.')
      const todo = uniqueTodo(todos, existing.preview.todoId)
      if (!todo || todo.done || todo.archivedAt !== undefined || JSON.stringify(beforeOf(todo)) !== JSON.stringify(existing.before)) throw new Error('The to-do changed since this launch. Inspect the original target; no replay was requested.')
      const { hostId, projectId, workspaceId } = existing.preview.target.binding
      const target = await verifiedLaunchTarget(orca, cli, { hostId, projectId, workspaceId })
      if (JSON.stringify(target) !== JSON.stringify(existing.preview.target)) throw new Error('The original execution target changed. No replay was requested.')
      return { value: existing }
    })
    return entry.result.state === 'unknown' ? execute(entry, entry.result.operationId) : saveResult(entry)
  }

  const attempt = async <T extends object>(run: () => Promise<T>) => {
    try { return { ok: true as const, ...await run() } }
    catch (error) { return { ok: false as const, error: error instanceof Error ? error.message : String(error) } }
  }
  orca.panels.handle('launch.prepare', input => attempt(async () => ({ preview: await prepare(input) })))
  orca.panels.handle('launch.list', () => attempt(() => ledger.launches(async (_todos, entries) => ({ value: ledger.snapshot(entries.map(entry => entry.result)) }))))
  const request = (input: { id: string }, run: (id: string) => Promise<LaunchResult>) => attempt(async () => {
    if (!input || Object.keys(input).length !== 1 || !validId(input.id)) throw new Error('Invalid launch confirmation.')
    let running = inFlight.get(input.id)
    if (!running) {
      running = run(input.id)
      inFlight.set(input.id, running)
      void running.finally(() => inFlight.delete(input.id)).catch(() => undefined)
    }
    return { result: await running }
  })
  orca.panels.handle('launch.submit', input => request(input, submit))
  orca.panels.handle('launch.recover', input => request(input, recover))
}
