import { DEFAULT_LIST, type Todo } from '../core/types.ts'
import type { IconName } from './icons.ts'
import type { UiState } from './state.ts'
import { boundWorkspace } from './target.ts'

const actions = [
  { id: 'launch', label: 'New Agent conversation', icon: 'agent' },
  { id: 'edit', label: 'Edit', icon: 'edit' },
  { id: 'jump', label: 'Open project', icon: 'external' },
  { id: 'move-up', label: 'Move up', icon: 'up' },
  { id: 'move-down', label: 'Move down', icon: 'down' },
  { id: 'move-list', label: 'Move to list…', icon: 'move' },
  { id: 'archive', label: 'Archive', icon: 'archive' },
  { id: 'restore', label: 'Restore', icon: 'undo' },
  { id: 'delete', label: 'Delete', icon: 'trash' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]

type TaskActionId = (typeof actions)[number]['id']
type TaskActionAvailability = Record<TaskActionId, boolean>
type TaskActionState = Pick<UiState, 'projects' | 'prefs'>

const noTask: TaskActionAvailability = {
  launch: false, edit: false, jump: false, 'move-up': false, 'move-down': false,
  'move-list': false, archive: false, restore: false, delete: false,
}

function availability(state: TaskActionState, task: Todo | undefined): TaskActionAvailability {
  if (!task) return noTask
  const archived = task.archivedAt !== undefined
  return {
    launch: !archived && !task.done,
    edit: !archived,
    jump: boundWorkspace(state.projects, task.binding)?.uniqueId === true,
    'move-up': !archived,
    'move-down': !archived,
    'move-list': !archived && state.prefs.lists.some(list => list.id !== (task.list ?? DEFAULT_LIST)),
    archive: !archived,
    restore: archived,
    delete: true,
  }
}

/** Secondary commands come from the same eligibility rules as dispatch. */
export function taskActions(state: TaskActionState, task: Todo, primary: readonly string[]) {
  const available = availability(state, task)
  const primaryActions = new Set(primary)
  return actions.filter(({ id }) => available[id] && !primaryActions.has(id)).map(action => ({ ...action }))
}

export function allowsTaskAction(state: TaskActionState, task: Todo | undefined, action: string): boolean {
  const definition = actions.find(candidate => candidate.id === action)
  return definition ? availability(state, task)[definition.id] : true
}
