import { parseActivity, type Activity } from './activity.ts'
import { parseLaunchJournal, type StoredLaunch } from './launch-journal.ts'
import { exportJson, isBackupFormat, type ListName } from './transfer.ts'
import { equal } from './todo-changes.ts'
import { parseTodos } from './todo-decoder.ts'
import type { Todo } from './types.ts'
import { validId } from './binding.ts'

export interface BackupHistory { activity: Activity[]; launches: StoredLaunch[] }
export interface TransferRef { id: string; length: number }
export type Snapshot<Value> = { value: Value } | { transfer: TransferRef }
export const MAX_TRANSFER_BYTES = 16 * 1024 * 1024
export const TRANSFER_CHUNK_UNITS = 8 * 1024
export const DOWNLOAD_CHUNK_UNITS = 64 * 1024
export const TRANSFER_INTERVAL_MS = 250
export class DuplicateBackupIds extends Error {
  constructor() { super('Invalid backup to-dos.') }
}

export function fullBackup(todos: readonly Todo[], lists: readonly ListName[], history: BackupHistory, at: number, preserved: readonly unknown[] = []): string {
  const legacy = JSON.parse(exportJson(todos, lists, at)) as Record<string, unknown>
  const source = JSON.stringify({ ...legacy, version: 2, preserved, activity: parseActivity(history.activity), launches: parseLaunchJournal(history.launches) }, null, 2)
  readBackupHistory(source, true)
  if (new TextEncoder().encode(source).length > MAX_TRANSFER_BYTES) throw new Error('The full backup exceeds the 16 MiB file limit. No history was truncated.')
  if (new Set(todos.map(todo => todo.id)).size !== todos.length) throw new DuplicateBackupIds()
  return source
}

export function backupHistory(source: string): (BackupHistory & { preserved: unknown[] }) | undefined {
  return readBackupHistory(source, false)
}

function readBackupHistory(source: string, forExport: boolean): (BackupHistory & { preserved: unknown[] }) | undefined {
  let raw: unknown
  try { raw = JSON.parse(source) } catch { return undefined }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const backup = raw as Record<string, unknown>
  if (!isBackupFormat(backup.format)) return undefined
  if (backup.version !== 1 && backup.version !== 2) throw new Error('Unsupported backup version.')
  if (backup.version === 1) return undefined
  if (!Array.isArray(backup.todos) || !Array.isArray(backup.lists) || !Array.isArray(backup.activity) || !Array.isArray(backup.launches)) throw new Error('Incomplete version 2 backup.')
  const todos = parseTodos(backup.todos)
  if (!equal(todos, backup.todos) || todos.some(todo => !validId(todo.id)) || (!forExport && new Set(todos.map(todo => todo.id)).size !== todos.length)) throw new Error('Invalid backup to-dos.')
  const lists = backup.lists as unknown[]
  const ids = new Set<string>()
  for (const item of lists) {
    if (!item || typeof item !== 'object' || !('id' in item) || !validId(item.id) || ids.has(item.id) || !('title' in item) || typeof item.title !== 'string') throw new Error('Invalid backup lists.')
    ids.add(item.id)
  }
  const preserved = Object.hasOwn(backup, 'preserved') ? backup.preserved : []
  if (!Array.isArray(preserved) || parseTodos(preserved).length) throw new Error('Invalid backup preserved records.')
  return { activity: parseActivity(backup.activity), launches: parseLaunchJournal(backup.launches), preserved }
}

export function mergeHistory(current: BackupHistory, incoming: BackupHistory): BackupHistory {
  const activity = new Map(current.activity.map(event => [event.id, event]))
  for (const event of incoming.activity) {
    const old = activity.get(event.id)
    if (old && !equal(old, event)) throw new Error('An imported activity ID conflicts with local history. Nothing was imported.')
    if (!old) activity.set(event.id, event)
  }
  const launches = new Map(current.launches.map(entry => [entry.preview.id, entry]))
  for (const entry of incoming.launches) {
    const old = launches.get(entry.preview.id)
    if (old) {
      if (!equal(old.preview, entry.preview) || !equal(old.before, entry.before)) throw new Error('An imported launch ID conflicts with a local operation. Nothing was imported.')
      continue
    }
    launches.set(entry.preview.id, { ...entry, imported: true, result: { ...entry.result, canRecover: false } })
  }
  return { activity: [...activity.values()], launches: [...launches.values()] }
}
