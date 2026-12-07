import { escapeHtml, type SlashCommand } from '../core/task-text.ts'
import { translator, type Language } from '../core/i18n.ts'
import { icon, type IconName } from './icons.ts'

const presentation = {
  heading: { label: 'Section title', icon: 'tag' },
  bullet: { label: 'Notes list', icon: 'list' },
  number: { label: 'Ordered steps', icon: 'down' },
  todo: { label: 'Task checklist', icon: 'circleCheck' },
  quote: { label: 'Quoted context', icon: 'copy' },
  codeblock: { label: 'Code excerpt', icon: 'folder' },
  bold: { label: 'Emphasize', icon: 'flag' },
  italic: { label: 'Side note', icon: 'edit' },
  strike: { label: 'Cross out', icon: 'close' },
  code: { label: 'Code token', icon: 'branch' },
  link: { label: 'Reference link', icon: 'external' },
} satisfies Record<SlashCommand['id'], { label: string; icon: IconName }>

/** Labels belong to the UI; syntax previews are derived from the actual edit recipe. */
export function formatMenu(commands: readonly SlashCommand[], active: number, language: Language = 'en'): string {
  const t = translator(language)
  if (!commands.length) return `<div class="slash-empty">${escapeHtml(t('No matching formats'))}</div>`
  return commands.map((command, index) => {
    const display = presentation[command.id]
    const syntax = (command.before + (command.sample ?? '') + (command.after ?? '')).trimEnd()
    return `<button type="button" class="menu-item slash-item" data-slash="${index}" role="option" aria-selected="${index === active}">${icon(display.icon, 'glyph')}<span class="grow">${escapeHtml(t(display.label))}</span><code class="slash-hint" aria-hidden="true">${escapeHtml(syntax)}</code></button>`
  }).join('')
}
