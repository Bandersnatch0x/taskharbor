import { readFile } from 'node:fs/promises'

export const SKILL_NAME = 'taskharbor'

// The shipped document is authoritative; installation does not carry a second prose copy.
export function skillText(): Promise<string> {
  return readFile(new URL(`../../skills/${SKILL_NAME}/SKILL.md`, import.meta.url), 'utf8')
}
