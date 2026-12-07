import type { Todo } from './types.ts'

export interface LabelFacet {
  key: string
  label: string
  tasks: Set<Todo>
}

// Index membership with display labels so menu choices and task selection cannot diverge.
export function taskLabels(tasks: readonly Todo[]): { projects: LabelFacet[]; tags: LabelFacet[] } {
  const byProject = new Map<string, LabelFacet>()
  const byTag = new Map<string, LabelFacet>()
  function record(index: Map<string, LabelFacet>, key: string, label: string, task: Todo): void {
    let facet = index.get(key)
    if (!facet) {
      facet = { key, label, tasks: new Set() }
      index.set(key, facet)
    }
    facet.tasks.add(task)
  }
  for (const task of tasks) {
    record(byProject, task.project || '', task.project || '', task)
    task.tags?.forEach(tag => record(byTag, tag.toLowerCase(), tag, task))
  }
  const sort = (a: LabelFacet, b: LabelFacet) => a.label.localeCompare(b.label)
  return {
    projects: [...byProject.values()].sort((a, b) => a.key === b.key ? 0 : !a.key ? 1 : !b.key ? -1 : sort(a, b)),
    tags: [...byTag.values()].sort(sort)
  }
}
