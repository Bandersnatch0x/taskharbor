import type { Directory } from '../protocol.ts'
import { parseBinding, validId, type Binding } from './binding.ts'
import { validInstant } from './deadline.ts'
import type { Todo } from './types.ts'

export interface RemovedTarget {
  binding: Extract<Binding, { kind: 'workspace' }>
  path: string
  at: number
  status: 'pending' | 'kept'
}

export function parseRemovedTarget(value: unknown): RemovedTarget | undefined {
  if (!value || typeof value !== 'object') return undefined
  const raw = value as Record<string, unknown>
  const binding = parseBinding(raw.binding)
  if (binding?.kind !== 'workspace' || !validId(raw.path) || !validInstant(raw.at) || (raw.status !== 'pending' && raw.status !== 'kept')) return undefined
  return { binding, path: raw.path, at: raw.at, status: raw.status }
}

export function removedWorkspace(before: Directory | undefined, after: Directory, event: { workspaceId: string; workspaceListId?: string; kind: string; path: string }, at: number): RemovedTarget | undefined {
  if (!before || [before, after].some(directory => directory.coverage.projects !== 'listed' || directory.coverage.workspaces !== 'listed')) return undefined
  const id = event.workspaceListId ?? event.workspaceId
  const candidates = before.projects.flatMap(project => project.workspaces.filter(workspace => workspace.id === id).map(workspace => ({ project, workspace })))
  if (candidates.length !== 1) return undefined
  const { project, workspace } = candidates[0]
  if (!workspace.uniqueId || workspace.kind !== event.kind || workspace.path !== event.path || !validInstant(at)) return undefined
  if (!after.projects.some(next => next.hostId === project.hostId && next.id === project.id && next.path === project.path && next.kind === project.kind)) return undefined
  if (!after.listedWorkspaceIds || after.listedWorkspaceIds.includes(workspace.id)) return undefined
  return { binding: { kind: 'workspace', hostId: project.hostId, projectId: project.id, projectName: project.name, workspaceId: workspace.id, workspaceName: workspace.name }, path: workspace.path, at, status: 'pending' }
}

export function applyRemoval(todos: readonly Todo[], removedTarget: RemovedTarget): Todo[] {
  const target = removedTarget.binding
  return todos.map(todo => {
    const binding = todo.binding
    if (binding?.kind !== 'workspace' || binding.hostId !== target.hostId || binding.projectId !== target.projectId || binding.workspaceId !== target.workspaceId) return todo
    const { binding: _binding, ...rest } = todo
    return { ...rest, removedTarget }
  })
}
