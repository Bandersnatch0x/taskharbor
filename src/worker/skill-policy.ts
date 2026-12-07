// Decide which skill filesystem transition is allowed from observed ownership facts.
export type Ownership = { kind: 'absent' } | { kind: 'managed'; text: string } | { kind: 'external'; text: string }

export type LinkFact = { kind: 'missing' } | { kind: 'owned' } | { kind: 'preserve' } | { kind: 'blocked'; error: unknown }

export type SkillPlan =
  | { kind: 'leave'; warning: boolean }
  | { kind: 'remove'; link: LinkFact }
  | { kind: 'publish'; replace: boolean; link: LinkFact }

export function reconcile(ownership: Ownership, link: LinkFact, enabled: boolean, text: string): SkillPlan {
  if (ownership.kind === 'external') return { kind: 'leave', warning: enabled && ownership.text !== text }
  if (!enabled) return ownership.kind === 'absent' ? { kind: 'leave', warning: false } : { kind: 'remove', link }
  return { kind: 'publish', replace: ownership.kind === 'absent' || ownership.text !== text, link }
}
