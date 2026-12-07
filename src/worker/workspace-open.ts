import type { OrcaWorkerApi } from 'orca/worker'
import { resolveWorkspace } from './directory.ts'
import type { OrcaCli } from './cli.ts'
import type { WorkspaceTarget } from '../protocol.ts'

/** Owns the host-facing workspace open flow after the panel has selected a binding. */
export async function openWorkspace(
  host: Pick<OrcaWorkerApi['host'], 'has' | 'call'>,
  cli: OrcaCli,
  target: WorkspaceTarget,
  log: (message: string) => void,
): Promise<void> {
  const workspace = await resolveWorkspace(host, target, log)
  // Selector ids are panel identities; the host open call requires the canonical worktree id.
  let workspaceId = workspace.id
  if (/^(identity:|id:).+/.test(workspace.id)) {
    const answer = await cli(['worktree', 'show', '--environment=local', `--worktree=${workspace.id}`])
    const record = answer && typeof answer === 'object' && !Array.isArray(answer) ? answer as Record<string, unknown> : undefined
    const worktree = record && record.worktree && typeof record.worktree === 'object' && !Array.isArray(record.worktree) ? record.worktree as Record<string, unknown> : undefined
    if (worktree && typeof worktree.id === 'string' && worktree.id) workspaceId = worktree.id
  }
  await host.call('workspace.open', { workspaceId })
}
