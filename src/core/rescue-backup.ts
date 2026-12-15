import { parseActivity, type Activity } from './activity.ts'
import { parseLaunchJournal, type StoredLaunch } from './launch-journal.ts'
import { parseTodos } from './todo-decoder.ts'
import { validId } from './binding.ts'
import { isCollectionFormat } from './collection-format.ts'

const RESCUE_FORMAT = 'taskharbor-rescue'
interface RescueBackup {
  format: typeof RESCUE_FORMAT
  version: 1
  todos: unknown[]
  prefs: Record<string, unknown> | null
  activity: Activity[] | null
  launches: StoredLaunch[] | null
}
export interface RescuePreview {
  todos: number
  prefs: number
  activity: number
  launches: number
  groups: { id: string; count: number }[]
  unresolved: number
  canRestore: boolean
  digest: string
}

export function duplicateTodoGroups(todos: readonly { id: string }[]): { id: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const { id } of todos) counts.set(id, (counts.get(id) ?? 0) + 1)
  return [...counts].flatMap(([id, count]) => count > 1 ? [{ id, count }] : [])
}

export function rescueContents(raw: Record<string, unknown>): RescueBackup {
  const { todos, prefs, activity, launches } = raw
  if (!Array.isArray(todos) || !(prefs === null || (prefs && typeof prefs === 'object' && !Array.isArray(prefs))) ||
    !(activity === null || Array.isArray(activity)) || !(launches === null || Array.isArray(launches))) {
    throw new Error('Invalid rescue backup collections.')
  }
  if (prefs !== null && 'format' in prefs && isCollectionFormat(prefs.format)) {
    throw new Error('Rescue backup preferences use a reserved storage format.')
  }
  if (!duplicateTodoGroups(parseTodos(todos).filter(todo => validId(todo.id))).length) throw new Error('A rescue backup requires duplicate legacy to-do IDs.')
  parseActivity(activity)
  parseLaunchJournal(launches)
  return { format: RESCUE_FORMAT, version: 1, todos, prefs: prefs as RescueBackup['prefs'], activity, launches }
}

export function parseRescueBackup(source: string): RescueBackup | undefined {
  let raw: unknown
  try { raw = JSON.parse(source) } catch { return undefined }
  if (!raw || typeof raw !== 'object' || !('format' in raw) || raw.format !== RESCUE_FORMAT) return undefined
  if (!('version' in raw) || raw.version !== 1) throw new Error('Unsupported rescue backup version.')
  return rescueContents(raw as Record<string, unknown>)
}

export function summarizeRescue(backup: RescueBackup): Omit<RescuePreview, 'canRestore' | 'digest'> {
  const groups = duplicateTodoGroups(parseTodos(backup.todos))
  const ids = new Set(groups.map(group => group.id))
  return {
    todos: backup.todos.length, prefs: Object.keys(backup.prefs ?? {}).length,
    activity: backup.activity?.length ?? 0, launches: backup.launches?.length ?? 0,
    groups,
    unresolved: (backup.activity?.filter(event => ids.has(event.todoId)).length ?? 0) +
      (backup.launches?.filter(entry => ids.has(entry.preview.todoId)).length ?? 0)
  }
}
