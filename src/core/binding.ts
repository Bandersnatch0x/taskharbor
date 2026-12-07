export interface ProjectRef {
  hostId: string
  projectId: string
  projectName: string
}

export type Binding =
  | (ProjectRef & { kind: 'project' })
  | (ProjectRef & { kind: 'workspace'; workspaceId: string; workspaceName: string })

/** ID 按宿主原值匹配，名称只用于离线展示。 */
export function validId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.trim() === value && !value.includes('\0')
}

export function projectKey(hostId: string, projectId: string): string {
  return JSON.stringify([hostId, projectId])
}

export function targetKey(hostId: string, projectId: string, workspaceId: string): string {
  return JSON.stringify([hostId, projectId, workspaceId])
}

export function groupKey(binding?: Binding): string {
  if (!binding) return 'unbound'
  return binding.kind === 'project' ? `only:${projectKey(binding.hostId, binding.projectId)}` : targetKey(binding.hostId, binding.projectId, binding.workspaceId)
}

export function matchesScope(value: { binding?: Binding }, scope?: string): boolean {
  const binding = value.binding
  return scope === 'all' || scope === groupKey(binding) || (!!binding && scope === projectKey(binding.hostId, binding.projectId))
}

export function parseBinding(value: unknown): Binding | undefined {
  if (!value || typeof value !== 'object') return undefined
  const { kind, hostId, projectId, projectName, workspaceId, workspaceName } = value as Record<string, unknown>
  if (!validId(hostId) || !validId(projectId)) return undefined
  const project = { hostId, projectId, projectName: typeof projectName === 'string' && projectName ? projectName : projectId }
  if (kind === 'project') return { kind, ...project }
  if (kind !== 'workspace' || !validId(workspaceId)) return undefined
  return { kind, ...project, workspaceId, workspaceName: typeof workspaceName === 'string' && workspaceName ? workspaceName : workspaceId }
}
export function validScope(value: unknown): value is string {
  if (value === 'all' || value === 'unbound' || value === 'current') return true
  if (typeof value !== 'string') return false
  const only = value.startsWith('only:')
  const key = only ? value.slice(5) : value
  try {
    const parts: unknown = JSON.parse(key)
    return Array.isArray(parts) && (parts.length === 2 || (!only && parts.length === 3)) && parts.every(validId) && JSON.stringify(parts) === key
  } catch { return false }
}
