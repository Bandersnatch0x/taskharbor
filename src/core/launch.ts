import { parseBinding, validId, type Binding } from './binding.ts'
import { validInstant } from './deadline.ts'

export interface LaunchTarget {
  binding: Extract<Binding, { kind: 'workspace' }>
  path: string
  environment: string
  worktree: string
  /** The host's canonical worktree id, echoed by `worktree show`; may differ from the selector in `binding.workspaceId`. */
  resolvedId?: string
}

export interface LaunchReceipt {
  id: string
  at: number
  agent: string
  target: LaunchTarget
  outcome: { kind: 'terminal'; handle: string } | { kind: 'structured'; handle: string; sessionId: string }
  promptOutcome: 'journaled' | 'handed-to-terminal' | 'not-delivered' | 'unconfirmed'
  detail: string
  operationId?: string
}

export interface LaunchPreview {
  id: string
  todoId: string
  agent: string
  text: string
  prompt: string
  target: LaunchTarget
}

export interface LaunchResult {
  id: string
  todoId: string
  target: LaunchTarget
  state: 'launched' | 'unknown' | 'failed'
  operationId?: string
  receipt?: LaunchReceipt
  canRecover?: boolean
  message: string
}

export function validLaunchOperationId(value: unknown): value is string {
  return typeof value === 'string' && /^\d{13}-[0-9a-f]{32}$/.test(value)
}

export function parseLaunchTarget(value: unknown): LaunchTarget | undefined {
  if (!value || typeof value !== 'object') return undefined
  const raw = value as Record<string, unknown>
  const binding = parseBinding(raw.binding)
  if (binding?.kind !== 'workspace' || !validId(raw.path) || !validId(raw.environment) || !validId(raw.worktree)) return undefined
  if (!/^(identity:|id:).+/.test(raw.worktree)) return undefined
  if (raw.resolvedId !== undefined && !validId(raw.resolvedId)) return undefined
  return { binding, path: raw.path, environment: raw.environment, worktree: raw.worktree, ...(raw.resolvedId !== undefined ? { resolvedId: raw.resolvedId as string } : {}) }
}

export function parseLaunchReceipt(value: unknown): LaunchReceipt | undefined {
  if (!value || typeof value !== 'object') return undefined
  const raw = value as Record<string, unknown>
  const target = parseLaunchTarget(raw.target)
  const outcome = raw.outcome && typeof raw.outcome === 'object' ? raw.outcome as Record<string, unknown> : undefined
  if (!validId(raw.id) || !validInstant(raw.at) || !validId(raw.agent) || !target || !outcome || !validId(outcome.handle) || typeof raw.detail !== 'string') return undefined
  if (raw.promptOutcome !== 'journaled' && raw.promptOutcome !== 'handed-to-terminal' && raw.promptOutcome !== 'not-delivered' && raw.promptOutcome !== 'unconfirmed') return undefined
  if (outcome.kind !== 'terminal' && (outcome.kind !== 'structured' || !validId(outcome.sessionId))) return undefined
  if (raw.operationId !== undefined && !validId(raw.operationId)) return undefined
  return { id: raw.id, at: raw.at, agent: raw.agent, target, detail: raw.detail, promptOutcome: raw.promptOutcome,
    outcome: outcome.kind === 'terminal' ? { kind: 'terminal', handle: outcome.handle } : { kind: 'structured', handle: outcome.handle, sessionId: outcome.sessionId as string },
    ...(raw.operationId ? { operationId: raw.operationId } : {}) }
}

export function launchReceipt(answer: unknown, preview: LaunchPreview, at: number): LaunchReceipt | undefined {
  if (!answer || typeof answer !== 'object') return undefined
  const raw = answer as Record<string, unknown>
  // The host echoes its canonical worktree id, which can differ from the selector this panel
  // passed (--worktree carried the binding's selector and the host resolved it). Accept either
  // form; a mismatched third-party id still rejects.
  if (raw.worktreeId !== preview.target.binding.workspaceId && raw.worktreeId !== preview.target.resolvedId) return undefined
  const receipt = raw.receipt && typeof raw.receipt === 'object' ? raw.receipt as Record<string, unknown> : undefined
  const prompt = raw.prompt && typeof raw.prompt === 'object' ? raw.prompt as Record<string, unknown> : undefined
  const outcome = raw.outcome && typeof raw.outcome === 'object' ? raw.outcome as Record<string, unknown> : undefined
  if (!receipt || receipt.mode !== outcome?.kind || !prompt || prompt.delivery !== 'submit') return undefined
  if (prompt.outcome === 'journaled' && !validId(prompt.messageId)) return undefined
  return parseLaunchReceipt({ id: preview.id, at, agent: preview.agent, target: preview.target, outcome,
    promptOutcome: prompt.outcome, detail: receipt.detail, ...(raw.operationId === undefined ? {} : { operationId: raw.operationId }) })
}
