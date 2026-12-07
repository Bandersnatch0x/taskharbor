import { deadlineReady } from '../core/deadline.ts'
import { patchBetween, type TodoChange } from '../core/todo-changes.ts'
import { DEFAULT_LIST, type Todo } from '../core/types.ts'
import { fieldsOf, type TaskForm } from './state.ts'

type Editing = { id: string; before: Todo }
type NewTask = { id: string; now: number; list: string }
export type TaskFormScope = 'add' | 'edit'
type Prepared =
  | { kind: 'invalid' }
  | { kind: 'stale' }
  | { kind: 'unchanged' }
  | { kind: 'change'; change: TodoChange }

export function isTaskFormScope(scope: string): scope is TaskFormScope {
  return scope === 'add' || scope === 'edit'
}

/** Turn a validated form and its captured edit baseline into one conditional worker change. */
export function prepareTaskFormChange(
  scope: TaskFormScope,
  form: TaskForm | null | undefined,
  todos: readonly Todo[],
  editing: Editing | undefined,
  create: () => NewTask
): Prepared {
  if (!form || !form.text.split('\n')[0].trim() || !deadlineReady(form.deadline)) return { kind: 'invalid' }
  if (scope === 'add') {
    const { id, now, list } = create()
    const todo: Todo = { ...fieldsOf(form), id, createdAt: now, done: false, completionPolicy: form.completionPolicy ?? 'manual' }
    if (list !== DEFAULT_LIST) todo.list = list
    return { kind: 'change', change: { kind: 'create', todo } }
  }
  if (!editing || editing.id !== form.id) return { kind: 'stale' }
  const current = todos.find(todo => todo.id === editing.id)
  if (!current) return { kind: 'stale' }
  const {
    text: _text, acceptance: _acceptance, project: _project, binding: _binding, priority: _priority, tags: _tags,
    due: _due, deadlineAt: _deadlineAt, remindBeforeMinutes: _reminder, completionPolicy: _policy, ...record
  } = editing.before
  const change = patchBetween(current, { ...record, ...fieldsOf(form) }, editing.before)
  return change ? { kind: 'change', change } : { kind: 'unchanged' }
}
