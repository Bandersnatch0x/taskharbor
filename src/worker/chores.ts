// Background transitions operate on decoded tasks; persistence belongs to TaskLedger.
import type { Todo } from '../core/types.ts'

// Keep the original array when no transition occurs, so a timer cannot trigger a spurious write.
export function autoArchive(todos: readonly Todo[], days: number, now: number): readonly Todo[] {
  if (days <= 0) return todos
  const cutoff = now - days * 86_400_000
  let result: Todo[] | undefined
  todos.forEach((task, index) => {
    const expired = task.doneAt !== undefined && task.doneAt <= cutoff
    if (!task.done || task.archivedAt !== undefined || !expired) return
    result ??= todos.slice()
    result[index] = { ...task, archivedAt: now }
  })
  return result ?? todos
}
