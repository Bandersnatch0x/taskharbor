// Own the pure task projection used by the panel, without coupling selection rules to UI state writes.
import { listOf, pendingReview, priorityOf } from '../core/todos.ts'
import { sortByPriority, taskCounts } from '../core/task-presentation.ts'
import { taskLabels } from '../core/task-labels.ts'
import { calendarDate } from '../core/calendar.ts'
import { deadlineOrder, deadlineStatus } from '../core/deadline.ts'
import { type DueFilter, type Prefs, type Sort } from '../core/prefs.ts'
import { type Todo } from '../core/types.ts'
import type { OrcaProject } from '../protocol.ts'
import { focusedScope, matchesScope } from './scope.ts'
import type { UiState } from './state.ts'

type ListState = { todos: Todo[]; prefs: Prefs }
type ScopeState = ListState & { projects: OrcaProject[]; focusedWorkspaceId: string | null }

export type Counts = Omit<ReturnType<typeof taskCounts>, 'review'>

export function listTodos(state: ListState): Todo[] {
  return state.todos.filter(todo => listOf(todo) === state.prefs.list)
}

export function scopedTodos(state: ScopeState): Todo[] {
  const scope = state.prefs.scope === 'current' ? focusedScope(state.projects, state.focusedWorkspaceId) : state.prefs.scope
  return listTodos(state).filter(todo => matchesScope(todo, scope))
}

export function countsOf(todos: readonly Todo[], now: number): Counts {
  const { review: _review, ...counts } = taskCounts(todos, now)
  return counts
}

/** 只有文字标签，没有可执行的宿主身份。 */
export function projectChoices(state: { todos: Todo[]; projectLabels: string[] }): string[] {
  return [...new Set([...state.projectLabels, ...taskLabels(state.todos.filter(todo => !todo.binding)).projects.filter(facet => facet.key).map(facet => facet.label)])].sort((a, b) => a.localeCompare(b))
}

// Resolve stale choices once, then share the same effective filters with all projections.
export function taskQuery(state: ListState, search = '') {
  const labels = taskLabels(listTodos(state))
  const { prefs } = state
  const hiddenProjects = labels.projects.filter(facet => prefs.hiddenProjects.includes(facet.key))
  const excluded = new Set(hiddenProjects.flatMap(facet => [...facet.tasks]))
  const hiddenPriorities = new Set(prefs.hiddenPriorities)
  const wanted = new Set(prefs.tags.map(tag => tag.toLowerCase()))
  const tags = labels.tags.filter(facet => wanted.has(facet.key))
  const included = new Set(tags.flatMap(facet => [...facet.tasks]))
  const needle = search.trim().toLowerCase().replace(/^#/, '')
  return {
    projects: labels.projects.map(facet => facet.label),
    tags: labels.tags.map(facet => facet.label),
    filtered: prefs.scope !== 'all' || hiddenProjects.length > 0 || hiddenPriorities.size > 0 || tags.length > 0 || prefs.due !== 'any',
    accepts(task: Todo, now: number): boolean {
      if (excluded.has(task) || hiddenPriorities.has(priorityOf(task))) return false
      if (tags.length && !included.has(task)) return false
      if (!matchesDue(task, prefs.due, now)) return false
      return !needle || [task.text, task.project ?? '', ...task.tags ?? []].some(value => value.toLowerCase().includes(needle))
    }
  }
}

function matchesDue(todo: Todo, filter: DueFilter, now: number): boolean {
  if (filter === 'any') return true
  const status = deadlineStatus(todo, now)
  if (filter === 'none') return !status
  return filter === 'week' ? status !== undefined && status !== 'later' : status === filter
}

function sorted(todos: readonly Todo[], sort: Sort): Todo[] {
  switch (sort) {
    case 'manual': return todos.slice()
    case 'priority': return sortByPriority(todos)
    case 'due': return sortByPriority(todos).sort((a, b) => deadlineOrder(a) - deadlineOrder(b))
    case 'oldest': return todos.slice().sort((a, b) => a.createdAt - b.createdAt)
    case 'newest': return todos.slice().sort((a, b) => b.createdAt - a.createdAt)
  }
}

/** The tasks of the current list and tab, before filter and search apply. */
export function inView(state: ScopeState): Todo[] {
  const accepts = (task: Todo) => {
    if (state.prefs.view === 'archived') return task.archivedAt !== undefined
    if (task.archivedAt !== undefined) return false
    switch (state.prefs.view) {
      case 'all': return true
      case 'open': return !task.done
      case 'done': return task.done
    }
  }
  return scopedTodos(state).filter(accepts)
}

/** The tasks listed, in order. Done tasks follow the open ones. */
export function filteredTodos(state: ScopeState & { search: string }, now: number): Todo[] {
  const query = taskQuery(state, state.search)
  const groups: { open: Todo[]; done: Todo[] } = { open: [], done: [] }
  for (const task of inView(state)) {
    if (!query.accepts(task, now)) continue
    groups[task.done ? 'done' : 'open'].push(task)
  }
  return sorted(groups.open, state.prefs.sort).concat(sorted(groups.done, state.prefs.sort))
}

export function visibleTodos(state: ScopeState & Pick<UiState, 'search' | 'screen' | 'calendar'>, now: number): Todo[] {
  if (state.screen === 'review') return []
  if (state.screen === 'review-queue') {
    const countsById = new Map<string, number>()
    for (const todo of state.todos) countsById.set(todo.id, (countsById.get(todo.id) ?? 0) + 1)
    return state.todos.filter(todo => countsById.get(todo.id) === 1 && pendingReview(todo))
  }
  const todos = filteredTodos(state, now)
  if (state.screen === 'tasks') return todos
  const selected = state.calendar.undated ? undefined : state.calendar.day
  return todos.filter(todo => calendarDate(todo) === selected)
}

export type EmptyTaskReason = 'review-queue-empty' | 'workspace-unverified' | 'scope-empty' | 'date-empty' | 'undated-empty' | 'list-empty' | 'open-empty' | 'done-empty' | 'archive-empty' | 'filtered'

/** Explain the first empty projection stage after visibleTodos has returned no rows. */
export function emptyTaskReason(state: Parameters<typeof visibleTodos>[0]): EmptyTaskReason {
  if (state.screen === 'review-queue') return 'review-queue-empty'
  if (state.prefs.scope === 'current' && !focusedScope(state.projects, state.focusedWorkspaceId)) return 'workspace-unverified'
  if (state.screen === 'calendar') return state.calendar.undated ? 'undated-empty' : 'date-empty'
  const scoped = scopedTodos(state)
  if (state.prefs.scope !== 'all' && scoped.length === 0) return 'scope-empty'
  if (state.prefs.view === 'archived') return scoped.some(task => task.archivedAt !== undefined) ? 'filtered' : 'archive-empty'
  const active = scoped.filter(task => task.archivedAt === undefined)
  if (active.length === 0) return 'list-empty'
  if (state.prefs.view === 'open' && active.every(task => task.done)) return 'open-empty'
  if (state.prefs.view === 'done' && active.every(task => !task.done)) return 'done-empty'
  return 'filtered'
}

/** Moves visible tasks while leaving hidden storage slots untouched. */
export function moveTodo(
  todos: readonly Todo[],
  shown: readonly Todo[],
  movedId: string,
  targetId: string,
  place: 'before' | 'after'
): Todo[] {
  const ids = new Set<string>()
  for (const task of shown) {
    if (ids.has(task.id)) return todos.slice()
    ids.add(task.id)
  }
  const storedIds = new Set<string>()
  for (const task of todos) {
    if (!ids.has(task.id)) continue
    if (storedIds.has(task.id)) return todos.slice()
    storedIds.add(task.id)
  }
  if (storedIds.size !== ids.size) return todos.slice()
  const visible = new Map(shown.map(task => [task.id, task]))
  const moving = visible.get(movedId)
  const target = visible.get(targetId)
  if (!moving || !target || movedId === targetId || moving.done !== target.done) return todos.slice()
  const reordered: Todo[] = []
  for (const task of shown) {
    if (task.id === movedId) continue
    if (task.id === targetId && place === 'before') reordered.push(moving)
    reordered.push(task)
    if (task.id === targetId && place === 'after') reordered.push(moving)
  }
  let slot = 0
  return todos.map(task => visible.has(task.id) ? reordered[slot++] : task)
}

/** Search only toward the requested edge; hidden slots are owned by moveTodo. */
export function nudgeTodo(
  todos: readonly Todo[],
  shown: readonly Todo[],
  id: string,
  direction: 'up' | 'down'
): Todo[] {
  const start = shown.findIndex(task => task.id === id)
  if (start < 0) return todos.slice()
  const step = direction === 'up' ? -1 : 1
  for (let index = start + step; index >= 0 && index < shown.length; index += step) {
    if (shown[index].done !== shown[start].done) continue
    return moveTodo(todos, shown, id, shown[index].id, step < 0 ? 'before' : 'after')
  }
  return todos.slice()
}

export function toggled<T>(hidden: readonly T[], value: T): T[] {
  return hidden.includes(value) ? hidden.filter(item => item !== value) : [...hidden, value]
}
