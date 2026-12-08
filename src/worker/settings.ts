import type { Todo } from '../core/types.ts'

/** Settings decoded once at the host boundary and consumed by worker services. */
export interface Settings {
  promptPrefix: string
  autoComplete: boolean
  archiveAfterDays: number
  dueReminders: boolean
  agentSkill: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  promptPrefix: '',
  autoComplete: false,
  archiveAfterDays: 14,
  dueReminders: true,
  agentSkill: false
}

export function parseSettings(stored: Record<string, unknown>): Settings {
  const decoded = { ...DEFAULT_SETTINGS }
  for (const key of ['autoComplete', 'dueReminders', 'agentSkill'] as const) {
    const value = stored[key]
    if (typeof value === 'boolean') decoded[key] = value
  }
  if (typeof stored.promptPrefix === 'string') decoded.promptPrefix = stored.promptPrefix
  const age = stored.archiveAfterDays
  if (typeof age === 'number' && Number.isFinite(age) && age >= 0) decoded.archiveAfterDays = Math.floor(age)
  return decoded
}

/** Build the exact prompt sent to an Agent from the current task and settings snapshot. */
export function promptOf(todo: Pick<Todo, 'text' | 'acceptance'>, settings: Settings): string {
  const sections = [settings.promptPrefix.trim(), todo.text]
  if (todo.acceptance?.trim()) sections.push(`## 验收条件\n${todo.acceptance.trim()}`)
  return sections.filter((text, index) => index === 1 || text.length > 0).join('\n\n')
}
