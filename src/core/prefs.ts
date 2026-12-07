import { DEFAULT_LIST, PRIORITIES, type Priority } from './types.ts'
import { validId, validScope } from './binding.ts'
import type { Language } from './i18n.ts'

export type View = 'open' | 'done' | 'all' | 'archived'
export type Sort = 'manual' | 'priority' | 'due' | 'newest' | 'oldest'
export type DueFilter = 'any' | 'overdue' | 'today' | 'week' | 'none'
export const VIEWS: readonly View[] = ['open', 'done', 'all', 'archived']
export const SORTS: readonly Sort[] = ['manual', 'priority', 'due', 'newest', 'oldest']
export const DUE_FILTERS: readonly DueFilter[] = ['any', 'overdue', 'today', 'week', 'none']
export const SORT_LABELS: Record<Sort, string> = { manual: 'Manual', priority: 'Priority', due: 'Due date', newest: 'Newest', oldest: 'Oldest' }
export const DUE_FILTER_LABELS: Record<DueFilter, string> = { any: 'Any time', overdue: 'Overdue', today: 'Due today', week: 'Due within a week', none: 'No due date' }
export const NO_PROJECT = ''
export const DEFAULT_TITLE = 'Inbox'
export const MAX_TITLE_LENGTH = 40
export interface TodoList { id: string; title: string }

export interface Prefs {
  language: Language
  lists: TodoList[]
  list: string
  view: View
  scope: string
  sort: Sort
  hiddenProjects: string[]
  hiddenPriorities: Priority[]
  tags: string[]
  due: DueFilter
  agentKind: string
}
export const DEFAULT_PREFS: Prefs = {
  language: 'auto', lists: [{ id: DEFAULT_LIST, title: DEFAULT_TITLE }], list: DEFAULT_LIST,
  view: 'open', scope: 'all', sort: 'priority', hiddenProjects: [], hiddenPriorities: [],
  tags: [], due: 'any', agentKind: 'claude'
}

export function cleanTitle(input: string, fallback = DEFAULT_TITLE): string {
  const words = input.match(/\S+/g) ?? []
  return words.join(' ').slice(0, MAX_TITLE_LENGTH).trimEnd() || fallback
}

function stringArray(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((entry): entry is string => typeof entry === 'string') : []
}
function member<T extends string>(values: readonly T[], raw: unknown, fallback: T): T {
  return values.find(value => value === raw) ?? fallback
}

export function parsePrefs(input: unknown): Prefs {
  const raw = input && typeof input === 'object' ? input as Record<string, unknown> : {}
  const names = new Map<string, TodoList>()
  if (Array.isArray(raw.lists)) {
    for (const entry of raw.lists) {
      if (!entry || typeof entry !== 'object' || !('id' in entry) || typeof entry.id !== 'string' || !entry.id || names.has(entry.id)) continue
      const title = 'title' in entry && typeof entry.title === 'string' ? entry.title : ''
      names.set(entry.id, { id: entry.id, title: cleanTitle(title) })
    }
  }
  const lists = [...names.values()]
  if (!names.has(DEFAULT_LIST)) lists.unshift({ id: DEFAULT_LIST, title: cleanTitle(typeof raw.title === 'string' ? raw.title : '') })
  const selected = lists.find(entry => entry.id === raw.list) ?? lists[0]
  return {
    language: raw.language === 'zh-CN' || raw.language === 'en' ? raw.language : 'auto',
    lists, list: selected.id,
    view: member(VIEWS, raw.view, DEFAULT_PREFS.view),
    scope: validScope(raw.scope) ? raw.scope : DEFAULT_PREFS.scope,
    sort: member(SORTS, raw.sort, DEFAULT_PREFS.sort),
    hiddenProjects: stringArray(raw.hiddenProjects),
    hiddenPriorities: stringArray(raw.hiddenPriorities).flatMap(value => {
      const priority = PRIORITIES.find(entry => entry === value)
      return priority ? [priority] : []
    }),
    tags: stringArray(raw.tags),
    due: member(DUE_FILTERS, raw.due, DEFAULT_PREFS.due),
    agentKind: typeof raw.agentKind === 'string' && raw.agentKind ? raw.agentKind : DEFAULT_PREFS.agentKind
  }
}

export function currentList(prefs: Prefs): TodoList {
  return prefs.lists.find(entry => entry.id === prefs.list) ?? prefs.lists[0]
}
export function addList(prefs: Prefs, id: string, title: string): Prefs {
  const list = { id, title: cleanTitle(title, 'New list') }
  return { ...prefs, list: id, lists: prefs.lists.concat(list) }
}
export function renameList(prefs: Prefs, id: string, title: string): Prefs {
  const lists = prefs.lists.map(entry => entry.id !== id ? entry : { ...entry, title: cleanTitle(title, entry.title) })
  return { ...prefs, lists }
}
// Three-way merge owns conflict detection; panels submit intent against their last snapshot.
export function mergePrefs(stored: unknown, previous: unknown, updated: unknown): Prefs {
  const before = parsePrefs(previous)
  const after = parsePrefs(updated)
  const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  if (!equal(before, previous) || !equal(after, updated)) throw new Error('Invalid preferences change.')
  const result = parsePrefs(stored)
  const oldLists = new Map(before.lists.map(entry => [entry.id, entry]))
  const nextLists = new Map(after.lists.map(entry => [entry.id, entry]))
  const mergedLists = new Map(result.lists.map(entry => [entry.id, entry]))
  for (const id of oldLists.keys()) if (!nextLists.has(id)) throw new Error('Use list deletion to remove a list.')
  for (const [id, entry] of nextLists) {
    const old = oldLists.get(id)
    if (old?.title === entry.title) continue
    if (!validId(id)) throw new Error('Invalid list ID.')
    const latest = mergedLists.get(id)
    if (old ? !latest || latest.title !== old.title : !!latest) throw new Error('That list changed elsewhere. Refresh and try again.')
    mergedLists.set(id, entry)
  }
  const mergeField = <K extends Exclude<keyof Prefs, 'lists'>>(key: K) => {
    if (equal(after[key], before[key])) return
    if (!equal(result[key], before[key])) throw new Error('Preferences changed elsewhere. Refresh and try again.')
    result[key] = after[key]
  }
  const fields = ['language', 'list', 'view', 'scope', 'sort', 'hiddenProjects', 'hiddenPriorities', 'tags', 'due', 'agentKind'] as const
  fields.forEach(mergeField)
  result.lists = [...mergedLists.values()]
  if (!mergedLists.has(result.list)) throw new Error('That list was deleted. Choose another list.')
  return result
}
