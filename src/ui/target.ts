import { projectKey, targetKey, type Binding } from '../core/binding.ts'
import type { OrcaProject, OrcaWorkspace } from '../protocol.ts'
import type { TaskForm } from './state.ts'

export const LABEL_PREFIX = 'p:'

export function choiceName(target: { id: string; name: string }, peers: readonly { id: string; name: string }[]): string {
  const sameName = peers.filter(peer => peer.name === target.name).sort((a, b) => a.id.localeCompare(b.id))
  return target.name + (sameName.length > 1 ? ` · #${sameName.findIndex(peer => peer.id === target.id) + 1}` : '')
}

export function workspaceLabel(workspace: OrcaWorkspace, peers: readonly OrcaWorkspace[] = []): string {
  const name = choiceName(workspace, peers)
  const branch = workspace.branch && workspace.branch !== workspace.name ? `${name} (${workspace.branch})` : name
  return workspace.environment ? `${branch} on ${workspace.environment.name}` : branch
}

export function boundProject(projects: readonly OrcaProject[], binding?: Binding): OrcaProject | undefined {
  return binding && projects.find((p) => p.hostId === binding.hostId && p.id === binding.projectId)
}

export function boundWorkspace(projects: readonly OrcaProject[], binding?: Binding): OrcaWorkspace | undefined {
  return binding?.kind === 'workspace' ? boundProject(projects, binding)?.workspaces.find((w) => w.id === binding.workspaceId) : undefined
}

export function selectProject(form: TaskForm, projects: readonly OrcaProject[], value: string): TaskForm {
  if (value === 'other' || value === 'none' || value.startsWith(LABEL_PREFIX)) {
    return { ...form, binding: undefined, project: value.startsWith(LABEL_PREFIX) ? value.slice(LABEL_PREFIX.length) : '', custom: value === 'other' }
  }
  const project = projects.find((p) => projectKey(p.hostId, p.id) === value)
  if (!project || (form.binding && projectKey(form.binding.hostId, form.binding.projectId) === value)) return form
  const binding: Binding = { kind: 'project', hostId: project.hostId, projectId: project.id, projectName: project.name }
  return { ...form, custom: false, project: project.name, binding }
}

export function defaultLaunchWorkspace(form: TaskForm, projects: readonly OrcaProject[], focusedId: string | null): TaskForm {
  if (form.binding?.kind !== 'project') return form
  const parent = boundProject(projects, form.binding)
  const choices = parent?.workspaces.filter(workspace => workspace.kind === 'worktree' && workspace.uniqueId) ?? []
  const target = choices.find(workspace => workspace.id === focusedId) ?? (choices.length === 1 ? choices[0] : undefined)
  return target && parent ? selectWorkspace(form, projects, targetKey(parent.hostId, parent.id, target.id)) : form
}

export function selectWorkspace(form: TaskForm, projects: readonly OrcaProject[], value: string): TaskForm {
  if (!form.binding || form.custom) return form
  const { hostId, projectId, projectName } = form.binding
  const parent: Binding = { kind: 'project', hostId, projectId, projectName }
  if (!value) return { ...form, binding: parent }
  const workspace = boundProject(projects, parent)?.workspaces.find((w) => targetKey(hostId, projectId, w.id) === value)
  if (!workspace) return form
  return { ...form, binding: { ...parent, kind: 'workspace', workspaceId: workspace.id, workspaceName: workspace.name } }
}
