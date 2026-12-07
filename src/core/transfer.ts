import { addDays, validDay } from './deadline.ts'
import { cleanTags, parseTodos } from './todo-decoder.ts'
import { listOf, priorityOf } from './todos.ts'
import { DEFAULT_LIST, type Priority, type Todo } from './types.ts'

export const EXPORT_FORMAT = 'taskharbor'
export const EXPORT_VERSION = 1
export const isBackupFormat = (value: unknown): boolean => value === EXPORT_FORMAT || value === 'simple-todo'
export interface ListName { id: string; title: string }
export interface Imported { todos: Todo[]; lists: ListName[] }

type Entry = Omit<Todo, 'id' | 'createdAt'>
type QuickFields = Pick<Todo, 'text' | 'project' | 'priority' | 'tags' | 'due'>
type Marker = { kind: 'priority'; value: Priority } | { kind: 'project' | 'tag' | 'due'; value: string }

function metadata(token: string, today: string): Marker | undefined {
  const folded = token.toLowerCase()
  switch (folded) {
    case '!urgent': return { kind: 'priority', value: 'urgent' }
    case '!high': return { kind: 'priority', value: 'high' }
    case '!medium': return { kind: 'priority', value: 'medium' }
    case '!low': return { kind: 'priority', value: 'low' }
  }
  if (/^@[\w./-]+$/.test(token)) return { kind: 'project', value: token.slice(1) }
  if (/^#[\w-]+$/.test(token) && !/^#\d+$/.test(token)) return { kind: 'tag', value: token.slice(1) }
  if (!folded.startsWith('due:')) return undefined
  const value = folded.slice(4)
  const day = value === 'today' ? today : value === 'tomorrow' ? addDays(today, 1) : value
  return validDay(day) ? { kind: 'due', value: day } : undefined
}

export function parseQuickLine(line: string, today: string): QuickFields {
  const fields: QuickFields = { text: '' }
  const text: string[] = []
  const tags: string[] = []
  for (const token of line.match(/\S+/g) ?? []) {
    const marker = metadata(token, today)
    if (!marker) { text.push(token); continue }
    switch (marker.kind) {
      case 'priority': fields.priority = marker.value; break
      case 'project': fields.project = marker.value; break
      case 'due': fields.due = marker.value; break
      case 'tag': tags.push(marker.value); break
    }
  }
  fields.text = text.join(' ')
  if (tags.length) fields.tags = cleanTags(tags)
  return fields
}

// Chunk first, decode second: nested list text belongs to its top-level intake entry.
export function parseChecklist(source: string, today: string): Entry[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const topItem = /^[-+*][ \t]+(?:\[([ xX])\][ \t]+)?(.*)$/
  if (!lines.some(line => topItem.test(line))) {
    return lines.filter(line => line.trim() && !/^#{1,6}\s/.test(line)).flatMap(line => {
      const fields = parseQuickLine(line, today)
      return fields.text ? [{ ...fields, done: false }] : []
    })
  }
  const chunks: { fields: QuickFields; done: boolean; sections: string[][] }[] = []
  let current: (typeof chunks)[number] | undefined
  for (const line of lines) {
    const item = topItem.exec(line)
    if (item) {
      const fields = parseQuickLine(item[2], today)
      if (fields.text) {
        current = { fields, done: item[1] === 'x' || item[1] === 'X', sections: [[]] }
        chunks.push(current)
      } else if (current) current.sections.push([])
    } else if (current) {
      const section = current.sections[current.sections.length - 1]
      if (/^\s+\S/.test(line)) section.push(line.replace(/^ {1,2}/, ''))
      else if (line.trim() && !/^\s/.test(line)) current.sections.push([])
      else if (section.length) section.push('')
    }
  }
  return chunks.map(({ fields, done, sections }) => {
    const content = sections.map(lines => lines.join('\n').trim()).filter(Boolean).join('\n')
    return { ...fields, text: fields.text + (content ? `\n${content}` : ''), done }
  })
}

export function exportJson(todos: readonly Todo[], lists: readonly ListName[], now: number): string {
  const document = { format: EXPORT_FORMAT, version: EXPORT_VERSION, exportedAt: now, lists, todos }
  return JSON.stringify(document, null, 2) + '\n'
}

interface ChecklistRecord {
  checked: boolean
  title: string
  body: string[]
  annotations: Marker[]
}

function checklistRecord(task: Todo): ChecklistRecord {
  const [title, ...body] = task.text.split('\n')
  const annotations: Marker[] = []
  const priority = priorityOf(task)
  if (priority !== 'none') annotations.push({ kind: 'priority', value: priority })
  if (task.project) annotations.push({ kind: 'project', value: task.project.replace(/\s+/g, '-') })
  annotations.push(...(task.tags ?? []).map(value => ({ kind: 'tag' as const, value })))
  if (task.due) annotations.push({ kind: 'due', value: task.due })
  const description = body.join('\n').trim()
  return { checked: task.done, title: title.replace(/^#{1,6}\s+/, ''), body: description ? description.split('\n') : [], annotations }
}

function writeChecklist(record: ChecklistRecord): string[] {
  const spelling = { priority: '!', project: '@', tag: '#', due: 'due:' }
  const words = [record.title, ...record.annotations.map(item => spelling[item.kind] + item.value)]
  const lines = ['- [' + (record.checked ? 'x' : ' ') + '] ' + words.join(' ')]
  for (const line of record.body) lines.push(line ? '  ' + line : '')
  return lines
}

export function exportMarkdown(todos: readonly Todo[], list: ListName): string {
  const sections: { completed: boolean; records: ChecklistRecord[] }[] = [
    { completed: false, records: [] }, { completed: true, records: [] }
  ]
  for (const task of todos) {
    if (listOf(task) === list.id && task.archivedAt === undefined) sections[task.done ? 1 : 0].records.push(checklistRecord(task))
  }
  const lines = ['# ' + list.title, '']
  if (!sections.some(section => section.records.length)) lines.push('No to-dos.')
  for (const section of sections) {
    if (section.completed && section.records.length) lines.push('', '## Done', '')
    for (const record of section.records) lines.push(...writeChecklist(record))
  }
  return lines.join('\n') + '\n'
}

function backupContents(source: string): { todos: unknown; lists: unknown } | undefined {
  let raw: unknown
  const trimmed = source.trimStart()
  const bracketedText = /^\[(?:\\[\s\S]|[^\[\]{"\\\r\n])+\](?:\([^\r\n]*\))?(?:\s|$)/.test(trimmed)
  const quotedText = /^"(?:\\[\s\S]|[^"\\\r\n])*"(?:\s|$)/.test(trimmed)
  const jsonLike = !bracketedText && !quotedText && ['{', '[', '"'].some(start => trimmed.startsWith(start))
  try { raw = JSON.parse(source) }
  catch (error) {
    if (error instanceof SyntaxError && jsonLike) throw new Error('Invalid JSON backup.')
    if (error instanceof SyntaxError) return undefined
    throw error
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Unsupported JSON import format.')
  }
  const backup = raw as Record<string, unknown>
  if (!('format' in backup) || !isBackupFormat(backup.format)) {
    throw new Error('Unsupported JSON import format.')
  }
  if (backup.version !== 1 && backup.version !== 2) throw new Error('Unsupported backup version.')
  if (!Array.isArray(backup.todos) || !Array.isArray(backup.lists)) throw new Error('Incomplete backup.')
  return { todos: backup.todos, lists: backup.lists }
}

function newLists(raw: unknown, known: readonly ListName[]): ListName[] {
  const ids = new Set(known.map(list => list.id))
  const result: ListName[] = []
  if (!Array.isArray(raw)) return result
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object' || !('id' in entry) || !('title' in entry)) continue
    if (typeof entry.id !== 'string' || !entry.id || typeof entry.title !== 'string' || ids.has(entry.id)) continue
    result.push({ id: entry.id, title: entry.title })
    ids.add(entry.id)
  }
  return result
}

function inList(task: Todo, id: string): Todo {
  const copy = { ...task }
  if (id === DEFAULT_LIST) delete copy.list
  else copy.list = id
  return copy
}

export function checklistImport(source: string, list: string, newId: () => string, now: number, today: string, origin?: 'agent'): Todo[] {
  const tasks: Todo[] = []
  for (const entry of parseChecklist(source, today)) {
    const record = inList({ ...entry, id: newId(), createdAt: now + tasks.length }, list)
    if (record.done) record.doneAt = now
    if (origin) record.origin = origin
    tasks.push(record)
  }
  return tasks
}

export function importFile(source: string, existing: readonly Todo[], knownLists: readonly ListName[], list: string, newId: () => string, now: number, today: string): Imported {
  const document = backupContents(source)
  if (!document) return { todos: checklistImport(source, list, newId, now, today), lists: [] }
  const lists = newLists(document.lists, knownLists)
  // Resolve destination identities before receiving records; existing IDs remain authoritative.
  const destinations = new Map<string, string>([[DEFAULT_LIST, DEFAULT_LIST]])
  for (const row of [...knownLists, ...lists]) destinations.set(row.id, row.id)
  const collisions = new Set(existing.map(task => task.id))
  const todos: Todo[] = []
  for (const task of parseTodos(document.todos)) {
    if (collisions.has(task.id)) continue
    const destination = destinations.get(listOf(task)) ?? list
    todos.push(destination === listOf(task) ? task : inList(task, destination))
  }
  return { todos, lists }
}

export function inboxInstructions(path: string): string {
  return `Record new TaskHarbor tasks by appending Markdown checklist lines to ${path}.
Create the parent directory if absent; preserve all existing entries.
Example: - [ ] Verify the package !high @release-tools #release due:tomorrow
Metadata is optional: !urgent/!high/!medium/!low, @project, #tag, due:YYYY-MM-DD, due:today or due:tomorrow.
TaskHarbor imports entries while Orca runs. Do not modify claimed batches or use this interface to edit, complete or delete existing tasks.`
}
