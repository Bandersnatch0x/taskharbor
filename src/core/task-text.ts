// Task text has one line grammar for rendering, checkbox actions and editor assistance.
type Item = { indent: string; marker: string; gap: string; tick?: string; body: string }
const itemPattern = /^([ \t]*)([-+*]|\d+[.)])(\s+)(?:\[([ xX])\](?:\s+|$))?(.*)$/
const itemOf = (line: string): Item | undefined => {
  const parts = itemPattern.exec(line.endsWith('\r') ? line.slice(0, -1) : line)
  return parts ? { indent: parts[1], marker: parts[2], gap: parts[3], tick: parts[4], body: parts[5] } : undefined
}
const isFence = (line: string) => /^\s*```/.test(line)

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => entities[character])
}

// Scan source text, never generated markup. Code spans and link targets stay opaque.
function inlineText(source: string): string {
  const output: string[] = []
  const links = new Map<number, readonly [whole: string, label: string, href: string]>()
  const linkPattern = /\[([^\]\n]+)\]\(([^)\s]+)\)/g
  for (let link = linkPattern.exec(source); link; link = linkPattern.exec(source)) {
    if (/^(https?:\/\/|mailto:)/i.test(link[2])) links.set(link.index, [link[0], link[1], link[2]])
  }
  for (let position = 0; position < source.length;) {
    const rest = source.slice(position)
    const code = /^`([^`\n]+)`/.exec(rest)
    if (code) {
      output.push(`<code>${escapeHtml(code[1])}</code>`)
      position += code[0].length
      continue
    }
    const link = links.get(position)
    if (link) {
      output.push(`<a data-act="link" data-href="${escapeHtml(link[2])}">${inlineText(link[1])}</a>`)
      position += link[0].length
      continue
    }
    let consumed = false
    for (const [delimiter, tag] of [['**', 'strong'], ['__', 'strong'], ['~~', 'del'], ['*', 'em'], ['_', 'em']]) {
      if (!rest.startsWith(delimiter)) continue
      const end = source.indexOf(delimiter, position + delimiter.length)
      if (end <= position + delimiter.length) continue
      const content = source.slice(position + delimiter.length, end)
      if (content.includes('\n') || content.replace(/`[^`\n]+`/g, '').includes(delimiter[0])) continue
      if (delimiter.length === 1 && (/[*\w]/.test(source[position - 1] ?? '') || /\w/.test(source[end + 1] ?? ''))) continue
      output.push(`<${tag}>${inlineText(content)}</${tag}>`)
      position = end + delimiter.length
      consumed = true
      break
    }
    if (!consumed) {
      output.push(escapeHtml(source[position]))
      position++
    }
  }
  return output.join('')
}

type TextBlock =
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'code'; lines: string[] }
  | { kind: 'heading' | 'quote'; text: string }
  | { kind: 'list'; ordered: boolean; items: Item[] }

function blocksOf(source: string): TextBlock[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: TextBlock[] = []
  let fenced: Extract<TextBlock, { kind: 'code' }> | undefined
  let current: TextBlock | undefined
  for (const line of lines) {
    if (isFence(line)) {
      current = undefined
      if (fenced) fenced = undefined
      else {
        fenced = { kind: 'code', lines: [] }
        blocks.push(fenced)
      }
      continue
    }
    if (fenced) { fenced.lines.push(line); continue }
    if (!line.trim()) { current = undefined; continue }
    const heading = /^#{1,6}\s+(.*)$/.exec(line)
    const quote = /^\s*>\s?(.*)$/.exec(line)
    if (heading || quote) {
      blocks.push(heading ? { kind: 'heading', text: heading[1] } : { kind: 'quote', text: quote?.[1] ?? '' })
      current = undefined
      continue
    }
    const item = itemOf(line)
    if (item) {
      const ordered = /^\d/.test(item.marker)
      if (current?.kind !== 'list' || current.ordered !== ordered) {
        current = { kind: 'list', ordered, items: [] }
        blocks.push(current)
      }
      current.items.push(item)
    } else {
      if (current?.kind !== 'paragraph') {
        current = { kind: 'paragraph', lines: [] }
        blocks.push(current)
      }
      current.lines.push(line.trim())
    }
  }
  return blocks
}

export interface MarkdownOptions { boxId?: string; readOnly?: boolean }
/** Preview text preserves source whitespace; body block normalization would alter stored titles. */
export function textTitle(source: string): string {
  let content = source.split('\n').find(line => line.trim())?.trim() ?? ''
  const prefix = /^(\S+)\s+/.exec(content)
  if (prefix) {
    const marker = prefix[1]
    const bullet = marker === '-' || marker === '*' || marker === '+'
    if (bullet || marker === '>' || /^#{1,6}$/.test(marker) || /^\d+[.)]$/.test(marker)) {
      content = content.slice(prefix[0].length)
      if (bullet) content = content.replace(/^\[[ xX]\]\s+/, '')
    }
  }
  const plain = content.replace(/[*_`~]/g, '').trim()
  return plain.length <= 60 ? plain : plain.substring(0, 57) + '...'
}

export function taskProgress(source: string): { done: number; total: number } {
  const boxes = blocksOf(source).flatMap(block => block.kind === 'list' ? block.items.filter(item => item.tick !== undefined) : [])
  return { done: boxes.filter(item => item.tick !== ' ').length, total: boxes.length }
}

export function renderMarkdown(source: string, options: MarkdownOptions = {}): string {
  let checkbox = 0
  return blocksOf(source).map(block => {
    switch (block.kind) {
      case 'paragraph': return `<p>${block.lines.map(inlineText).join('<br>')}</p>`
      case 'code': return `<pre><code>${escapeHtml(block.lines.join('\n'))}</code></pre>`
      case 'heading': return `<h4>${inlineText(block.text)}</h4>`
      case 'quote': return `<blockquote>${inlineText(block.text)}</blockquote>`
      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul'
        const items = block.items.map(item => {
          const depth = Math.min(Math.floor(item.indent.replace(/\t/g, '  ').length / 2), 3)
          if (item.tick === undefined) return `<li class="depth-${depth}">${inlineText(item.body)}</li>`
          const checked = item.tick !== ' '
          const attributes = `type="checkbox" data-act="box" data-box="${checkbox++}"${options.boxId ? ` data-id="${escapeHtml(options.boxId)}"` : ''}${checked ? ' checked' : ''}${options.readOnly ? ' disabled' : ''}`
          return `<li class="task depth-${depth}${checked ? ' ticked' : ''}"><label><input ${attributes}><span>${inlineText(item.body)}</span></label></li>`
        })
        return `<${tag}>${items.join('')}</${tag}>`
      }
    }
  }).join('')
}

export function toggleTaskBox(source: string, index: number): string {
  let fenced = false
  let ordinal = 0
  return source.split('\n').map(line => {
    if (isFence(line)) { fenced = !fenced; return line }
    const item = fenced ? undefined : itemOf(line)
    if (!item || item.tick === undefined || ordinal++ !== index) return line
    const start = item.indent.length + item.marker.length + item.gap.length + 1
    return line.slice(0, start) + (item.tick === ' ' ? 'x' : ' ') + line.slice(start + 1)
  }).join('\n')
}

export interface TextEdit { text: string; selectionStart: number; selectionEnd: number }

function editText(source: string, from: number, to: number, [leading, selected, trailing]: readonly [string, string, string]): TextEdit {
  const selectionStart = from + leading.length
  return { text: source.slice(0, from) + leading + selected + trailing + source.slice(to), selectionStart, selectionEnd: selectionStart + selected.length }
}

// Browser intent supplies the caret; repeated characters never require a guessed insertion point.
export function planTaskInput(source: string, caret: number, key: 'Enter' | '['): TextEdit | null {
  if (!Number.isInteger(caret) || caret < 0 || caret > source.length) return null
  const rowStart = Math.max(source.lastIndexOf('\n', caret - 1), source.lastIndexOf('\r', caret - 1)) + 1
  const item = itemOf(source.slice(rowStart, caret))
  if (!item) return null
  const tail = source.slice(caret)
  if (key === '[') {
    if (item.body || item.tick !== undefined || /^ ?\]/.test(tail)) return null
    const spaces = /^[ \t]*/.exec(tail)?.[0].length ?? 0
    return editText(source, caret, caret + spaces, ['[ ] ', '', ''])
  }
  if (tail.split(/[\r\n]/, 1)[0].trim()) return null
  if (!item.body.trim()) return editText(source, rowStart, caret, ['', '', ''])
  const number = /^(\d+)([.)])$/.exec(item.marker)
  const marker = number ? String(Number(number[1]) + 1) + number[2] : item.marker
  return editText(source, caret, caret, ['\n' + item.indent + marker + item.gap + (item.tick === undefined ? '' : '[ ] '), '', ''])
}

export interface SlashCommand {
  id: 'heading' | 'bullet' | 'number' | 'todo' | 'quote' | 'codeblock' | 'bold' | 'italic' | 'strike' | 'code' | 'link'
  keywords: readonly string[]
  kind: 'block' | 'inline' | 'fence'
  before: string
  after?: string
  sample?: string
}

// Markdown output, placeholder selection, ordering and historical search aliases are compatibility contracts.
export const SLASH_COMMANDS: readonly SlashCommand[] = [
  { id: 'heading', kind: 'block', before: '# ', keywords: ['heading', 'title', 'h1'] },
  { id: 'bullet', kind: 'block', before: '- ', keywords: ['bullet list', 'bullet', 'ul', 'unordered', 'list'] },
  { id: 'number', kind: 'block', before: '1. ', keywords: ['numbered list', 'numbered', 'ol', 'ordered', 'list'] },
  { id: 'todo', kind: 'block', before: '- [ ] ', keywords: ['checklist', 'task', 'checkbox', 'todo', 'box'] },
  { id: 'quote', kind: 'block', before: '> ', keywords: ['quote', 'blockquote'] },
  { id: 'codeblock', kind: 'fence', before: '```', keywords: ['code block', 'code', 'block', 'fence', 'snippet', 'pre'] },
  { id: 'bold', kind: 'inline', before: '**', after: '**', sample: 'bold', keywords: ['bold', 'strong'] },
  { id: 'italic', kind: 'inline', before: '*', after: '*', sample: 'italic', keywords: ['italic', 'emphasis', 'em'] },
  { id: 'strike', kind: 'inline', before: '~~', after: '~~', sample: 'text', keywords: ['strikethrough', 'del', 'cross'] },
  { id: 'code', kind: 'inline', before: '`', after: '`', sample: 'code', keywords: ['inline code', 'inline', 'code', 'mono'] },
  { id: 'link', kind: 'inline', before: '[', after: '](https://)', sample: 'text', keywords: ['link', 'url', 'href'] }
]
export interface SlashQuery { start: number; query: string }

export function slashQuery(text: string, caret: number): SlashQuery | null {
  if (!Number.isInteger(caret) || caret < 0 || caret > text.length) return null
  const token = /(?:^|\s)\/([a-z\d]{0,20})$/i.exec(text.slice(0, caret))
  return token ? { start: caret - token[1].length - 1, query: token[1] } : null
}

export function matchSlash(query: string): SlashCommand[] {
  const needle = query.toLocaleLowerCase('en-US')
  return SLASH_COMMANDS.map((command, order) => {
    const words = command.keywords
    const rank = words.some(word => word.startsWith(needle)) ? 0 : words.some(word => word.includes(needle)) ? 1 : 2
    return { command, order, rank }
  }).filter(entry => entry.rank < 2).sort((a, b) => a.rank - b.rank || a.order - b.order).map(entry => entry.command)
}

function blockText(line: string): string {
  const indent = /^\s*/.exec(line)?.[0] ?? ''
  const content = line.slice(indent.length)
  const heading = /^#{1,6}\s+/.exec(content)
  if (heading) return indent + content.slice(heading[0].length)
  const quote = /^>\s?/.exec(content)
  if (quote) return indent + content.slice(quote[0].length)
  const item = itemOf(line)
  return item ? item.indent + item.body : line
}

export function applySlash(text: string, slash: SlashQuery, caret: number, command: SlashCommand): TextEdit {
  if (command.kind === 'block') {
    const from = Math.max(text.lastIndexOf('\n', slash.start - 1), text.lastIndexOf('\r', slash.start - 1)) + 1
    const content = blockText(text.slice(from, slash.start))
    const indent = /^\s*/.exec(content)?.[0] ?? ''
    return editText(text, from, caret, [indent + command.before + content.slice(indent.length), '', ''])
  }
  if (command.kind === 'inline') return editText(text, slash.start, caret, [command.before, command.sample ?? '', command.after ?? ''])
  const before = slash.start > 0 && !/[\r\n]/.test(text[slash.start - 1]) ? '\n' : ''
  const after = caret < text.length && !/[\r\n]/.test(text[caret]) ? '\n' : ''
  return editText(text, slash.start, caret, [before + command.before + '\n', '', '\n' + command.before + after])
}
