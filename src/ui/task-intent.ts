import { DEFAULT_LIST, type Todo } from '../core/types.ts'
import { patchBetween, type TodoChange } from '../core/todo-changes.ts'
import { toggleTaskBox } from '../core/task-text.ts'

type TaskIntent =
  | { kind: 'archive'; at: number }
  | { kind: 'restore' }
  | { kind: 'move'; list: string }
  | { kind: 'check'; index: number }
  | { kind: 'delete' }

/** Build only the requested field change; the worker owns conflict checks and committing. */
export function taskIntent(task: Todo, intent: TaskIntent): TodoChange[] {
  if (intent.kind === 'delete') return [{ kind: 'delete', id: task.id, expected: task }]
  const next = { ...task }
  switch (intent.kind) {
    case 'archive': next.archivedAt = intent.at; break
    case 'restore': delete next.archivedAt; break
    case 'move':
      if (intent.list === DEFAULT_LIST) delete next.list
      else next.list = intent.list
      break
    case 'check':
      if (!Number.isInteger(intent.index) || intent.index < 0 || task.archivedAt !== undefined) return []
      next.text = toggleTaskBox(task.text, intent.index)
      break
  }
  const change = patchBetween(task, next)
  return change ? [change] : []
}
