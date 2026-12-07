import { groupKey, projectKey, targetKey, type Binding } from '../core/binding.ts'
import type { Todo } from '../core/types.ts'
import type { OrcaProject } from '../protocol.ts'
import { boundProject, boundWorkspace, choiceName } from './target.ts'
import { translator, type Language } from '../core/i18n.ts'

export { validScope, groupKey, matchesScope } from '../core/binding.ts'

export function focusedScope(projects: readonly OrcaProject[], id: string | null): string | undefined {
  if (id) for (const p of projects) {
    if (p.workspaces.some(w => w.id === id && w.uniqueId)) return targetKey(p.hostId, p.id, id)
  }
  return undefined
}

export function groupLabel(projects: readonly OrcaProject[], b?: Binding, language: Language = 'en'): string {
  const translate = translator(language)
  if (!b) return translate('Not bound')
  const p = boundProject(projects, b)
  const w = boundWorkspace(projects, b)
  const name = p ? choiceName(p, projects.filter(peer => peer.hostId === p.hostId)) : b.projectName
  if (b.kind === 'project') return `${name} · ${b.hostId} · ${translate('No workspace selected')}`
  return `${name} / ${w && p ? choiceName(w, p.workspaces) : b.workspaceName} · ${b.hostId}`
}

export function scopeOptions(projects: readonly OrcaProject[], todos: readonly Pick<Todo, 'binding'>[], language: Language = 'en'): Map<string, string> {
  const translate = translator(language)
  const choices = new Map([['all', translate('All workspaces')], ['current', translate('Current workspace')], ['unbound', translate('Not bound')]])
  for (const p of projects) {
    const projectLabel = `${choiceName(p, projects.filter(peer => peer.hostId === p.hostId))} · ${p.hostId}`
    choices.set(projectKey(p.hostId, p.id), projectLabel)
    for (const w of p.workspaces) choices.set(targetKey(p.hostId, p.id, w.id), `${projectLabel} / ${choiceName(w, p.workspaces)}`)
  }
  for (const { binding: b } of todos) {
    if (!b) continue
    const parent = projectKey(b.hostId, b.projectId)
    if (!choices.has(parent)) choices.set(parent, `${b.projectName} · ${b.hostId} · ${b.projectId} (${translate('not listed')})`)
    const group = groupKey(b)
    if (!choices.has(group)) choices.set(group, groupLabel(projects, b, language))
  }
  return choices
}

export function groupTodos(todos: readonly Todo[]): Map<string, Todo[]> {
  const groups = new Map<string, Todo[]>()
  for (const todo of todos) {
    const key = groupKey(todo.binding)
    const rows = groups.get(key)
    if (rows) rows.push(todo)
    else groups.set(key, [todo])
  }
  return groups
}
