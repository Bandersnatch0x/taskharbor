import { lstat, mkdir, readFile, readlink, rename, rm, rmdir, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SKILL_NAME } from '../core/skill.ts'

type Ownership = { kind: 'absent' } | { kind: 'managed'; text: string } | { kind: 'external'; text: string }
type LinkFact = { kind: 'missing' } | { kind: 'owned' } | { kind: 'preserve' } | { kind: 'blocked'; error: unknown }
type SkillPlan =
  | { kind: 'leave'; warning: boolean }
  | { kind: 'remove'; link: LinkFact }
  | { kind: 'publish'; replace: boolean; link: LinkFact }

function reconcile(ownership: Ownership, link: LinkFact, enabled: boolean, text: string): SkillPlan {
  if (ownership.kind === 'external') return { kind: 'leave', warning: enabled && ownership.text !== text }
  if (!enabled) return ownership.kind === 'absent' ? { kind: 'leave', warning: false } : { kind: 'remove', link }
  return { kind: 'publish', replace: ownership.kind === 'absent' || ownership.text !== text, link }
}

export interface SkillSync { written: string | null; notes: string[] }
const linkTarget = join('..', '..', '.agents', 'skills', SKILL_NAME)

function codeOf(error: unknown): string | undefined {
  return error !== null && typeof error === 'object' && 'code' in error && typeof error.code === 'string' ? error.code : undefined
}
const describe = (error: unknown) => error instanceof Error ? error.message : String(error)

async function ownershipOf(path: string, receipt: string | null): Promise<Ownership> {
  try {
    const text = await readFile(path, 'utf8')
    return text === receipt ? { kind: 'managed', text } : { kind: 'external', text }
  } catch (error) {
    if (codeOf(error) === 'ENOENT') return { kind: 'absent' }
    throw error
  }
}

async function exists(path: string): Promise<boolean> {
  try { await lstat(path); return true }
  catch (error) {
    if (codeOf(error) === 'ENOENT') return false
    throw error
  }
}

async function linkFact(path: string, intent: 'retain' | 'check-owner'): Promise<LinkFact> {
  try {
    await lstat(path)
    if (intent === 'retain') return { kind: 'preserve' }
    return await readlink(path) === linkTarget ? { kind: 'owned' } : { kind: 'preserve' }
  }
  catch (error) {
    const code = codeOf(error)
    if (code === 'ENOENT') return { kind: 'missing' }
    if (code === 'EINVAL') return { kind: 'preserve' }
    return { kind: 'blocked', error }
  }
}

export async function syncSkill(home: string, text: string, enabled: boolean, written: string | null): Promise<SkillSync> {
  const directory = join(home, '.agents', 'skills', SKILL_NAME)
  const document = join(directory, 'SKILL.md')
  const agentDirectory = join(home, '.claude', 'skills')
  const agentLink = join(agentDirectory, SKILL_NAME)
  const ownership = await ownershipOf(document, written)
  const hasAgentDirectory = ownership.kind !== 'external' && enabled ? await exists(agentDirectory) : false
  const inspectLink = ownership.kind !== 'external' && (enabled ? hasAgentDirectory : ownership.kind === 'managed')
  const link: LinkFact = inspectLink ? await linkFact(agentLink, enabled ? 'retain' : 'check-owner') : { kind: 'preserve' }
  const plan = reconcile(ownership, link, enabled, text)
  if (plan.kind === 'leave') return {
    written: null,
    notes: plan.warning ? [`left ${document} alone: its contents are not covered by the install receipt`] : []
  }

  let receipt = written
  let phase = plan.kind === 'remove' ? 'remove the agent skill' : `write the agent skill to ${document}`
  try {
    if (plan.kind === 'publish') {
      if (plan.replace) {
        await mkdir(directory, { recursive: true })
        const staging = `${document}.${process.pid}.tmp`
        await writeFile(staging, text, 'utf8')
        await rename(staging, document)
      }
      receipt = text
      phase = `link the agent skill into ${agentLink}`
      if (plan.link.kind === 'blocked') throw plan.link.error
      if (plan.link.kind === 'missing') await symlink(linkTarget, agentLink, 'dir')
    } else {
      if (plan.link.kind === 'blocked') throw plan.link.error
      if (plan.link.kind === 'owned') await rm(agentLink, { force: true })
      await rm(document, { force: true })
      receipt = null
      phase = 'remove the empty skill directory'
      try { await rmdir(directory) }
      catch (error) {
        if (codeOf(error) !== 'ENOENT' && codeOf(error) !== 'ENOTEMPTY') throw error
      }
    }
    return { written: receipt, notes: [] }
  } catch (error) {
    return { written: receipt, notes: [`could not ${phase}: ${describe(error)}`] }
  }
}
