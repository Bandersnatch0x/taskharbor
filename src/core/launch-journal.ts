import { parseBinding, validId } from './binding.ts'
import { parseLaunchReceipt, parseLaunchTarget, type LaunchPreview, type LaunchResult } from './launch.ts'
import { validAgentLinkRef, type AgentLinkRef } from './todo-decoder.ts'
import type { Todo } from './types.ts'
import { equal } from './todo-changes.ts'

export const LAUNCHES_KEY = 'launches'
export type LaunchBefore = { text: string; acceptance?: string; binding?: Todo['binding']; agent?: AgentLinkRef; launchId?: string }
export type StoredLaunch = { preview: LaunchPreview; before: LaunchBefore; result: LaunchResult; cwd?: string; imported?: true }

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function parseLaunchJournal(raw: unknown): StoredLaunch[] {
  if (raw === null || raw === undefined) return []
  if (!Array.isArray(raw)) throw new Error('The launch journal is invalid. No launch was attempted.')
  const ids = new Set<string>()
  for (const entry of raw) {
    if (!record(entry) || !record(entry.preview) || !record(entry.before) || !record(entry.result)) throw new Error('The launch journal is invalid.')
    const { preview, before, result } = entry
    const receipt = result.receipt === undefined ? undefined : parseLaunchReceipt(result.receipt)
    const previousAgent = before.agent
    if (entry.imported !== undefined && entry.imported !== true) throw new Error('Invalid imported launch marker.')
    if ((entry.cwd !== undefined && !validId(entry.cwd)) || !validId(preview.id) || ids.has(preview.id) || !validId(preview.todoId) || !validId(preview.agent) || typeof preview.text !== 'string' || typeof preview.prompt !== 'string' || !parseLaunchTarget(preview.target) || typeof before.text !== 'string' ||
      preview.text !== before.text || (before.acceptance !== undefined && (typeof before.acceptance !== 'string' || !before.acceptance.trim())) || (before.launchId !== undefined && !validId(before.launchId)) ||
      (previousAgent !== undefined && !validAgentLinkRef(previousAgent)) ||
      (before.binding !== undefined && !parseBinding(before.binding)) || result.id !== preview.id || result.todoId !== preview.todoId || typeof result.message !== 'string' ||
      !parseLaunchTarget(result.target) || !equal(result.target, preview.target) || (result.operationId !== undefined && !validId(result.operationId)) ||
      (result.state !== 'unknown' && result.state !== 'launched' && result.state !== 'failed') ||
      (result.state === 'launched' ? !receipt || receipt.id !== preview.id || receipt.agent !== preview.agent || !equal(receipt.target, parseLaunchTarget(preview.target)) : result.receipt !== undefined)) throw new Error('The launch journal is invalid.')
    ids.add(preview.id)
  }
  return raw as unknown as StoredLaunch[]
}
