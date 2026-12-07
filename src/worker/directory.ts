import type { HostApi, HostResult } from 'orca/host'
import { projectKey, targetKey, validId } from '../core/binding.ts'
import type { Directory, ListCoverage, OrcaProject, OrcaWorkspace, WorkspaceTarget } from '../protocol.ts'

type Project = HostResult<'project.list'>['projects'][number]
type Workspace = HostResult<'workspace.list'>['workspaces'][number]
type Log = (message: string) => void

async function snapshot<T>(enabled: boolean, key: string, load: () => Promise<{ rows: T[]; truncated: boolean }>, log: Log) {
  const missing = { rows: [] as T[], coverage: 'unavailable' as ListCoverage }
  if (!enabled) return missing
  try {
    const { rows, truncated } = await load()
    if (!Array.isArray(rows)) throw new Error('Invalid directory response')
    return { rows, coverage: (truncated === false ? 'listed' : 'truncated') as ListCoverage }
  } catch (error) {
    log(`${key}: ${error instanceof Error ? error.message : String(error)}`)
    return missing
  }
}

function counts(keys: readonly string[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const key of keys) totals.set(key, (totals.get(key) ?? 0) + 1)
  return totals
}

function parentKey(row: Project): string | undefined {
  return validId(row?.hostId) && validId(row.id) ? projectKey(row.hostId, row.id) : undefined
}

function makeDirectory(projects: Project[], workspaces: Workspace[], coverage: Directory['coverage']): Directory {
  const labels = new Set<string>()
  const visible = new Map<string, OrcaProject>()
  const parents = counts(projects.map(parentKey).filter(validId))
  const hidden = new Set(projects.filter((p) => p?.hidden).map(parentKey).filter(validId))
  for (const p of projects) {
    if (!p || p.hidden || !validId(p.name)) continue
    const key = parentKey(p)
    if (key && !hidden.has(key) && parents.get(key) === 1 && validId(p.hostId) && validId(p.path) && (p.kind === 'git' || p.kind === 'folder')) {
      visible.set(key, { id: p.id, hostId: p.hostId, name: p.name, path: p.path, kind: p.kind, workspaces: [] })
    } else if (!key || !hidden.has(key)) labels.add(p.name)
  }
  const ids = counts(workspaces.flatMap((w) => validId(w?.id) ? [w.id] : []))
  const targets = counts(workspaces.flatMap((w) => validId(w?.hostId) && validId(w.projectId) && validId(w.id) ? [targetKey(w.hostId, w.projectId, w.id)] : []))
  const canCheckIds = coverage.workspaces === 'listed' && workspaces.every((w) => validId(w?.id))
  for (const w of workspaces) {
    if (!w || typeof w !== 'object') continue
    const parent = validId(w.hostId) && validId(w.projectId) ? projectKey(w.hostId, w.projectId) : undefined
    const project = parent && visible.get(parent)
    if (!project) {
      const label = w.project || w.name
      if (validId(label) && !(parent && hidden.has(parent))) labels.add(label)
      continue
    }
    if (!validId(w.id) || !validId(w.name) || !validId(w.path) || (w.kind !== 'worktree' && w.kind !== 'folder')) continue
    if (targets.get(targetKey(project.hostId, project.id, w.id)) !== 1) continue
    const workspace: OrcaWorkspace = { id: w.id, kind: w.kind, name: w.name, branch: typeof w.branch === 'string' ? w.branch : null,
      path: w.path, uniqueId: canCheckIds && ids.get(w.id) === 1 }
    project.workspaces.push(workspace)
  }
  return { projects: [...visible.values()].sort((a, b) => a.name.localeCompare(b.name) || a.hostId.localeCompare(b.hostId) || a.id.localeCompare(b.id)),
    labels: [...labels].sort(), coverage, ...(canCheckIds ? { listedWorkspaceIds: [...ids.keys()] } : {}) }
}

export async function hostDirectory(host: HostApi<'worker'>, log: Log): Promise<Directory> {
  const [projects, workspaces] = await Promise.all([
    snapshot(host.has('project.list'), 'project.list', async () => {
      const { projects: rows, truncated } = await host.call('project.list')
      return { rows, truncated }
    }, log),
    snapshot(host.has('workspace.list'), 'workspace.list', async () => {
      const { workspaces: rows, truncated } = await host.call('workspace.list')
      return { rows, truncated }
    }, log)
  ])
  return makeDirectory(projects.rows, workspaces.rows, { projects: projects.coverage, workspaces: workspaces.coverage })
}

export async function resolveWorkspace(host: HostApi<'worker'>, target: WorkspaceTarget, log: Log): Promise<OrcaWorkspace> {
  if (!validId(target?.hostId) || !validId(target.projectId) || !validId(target.workspaceId)) throw new Error('Choose a project and workspace first.')
  const { projects } = await hostDirectory(host, log)
  const project = projects.find((p) => p.hostId === target.hostId && p.id === target.projectId)
  const match = project?.workspaces.find((w) => w.id === target.workspaceId)
  if (!match?.uniqueId) throw new Error('Orca cannot verify a unique workspace for this binding. No action was taken.')
  return match
}
