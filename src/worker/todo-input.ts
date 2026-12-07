import { parseBinding, validId } from '../core/binding.ts'
import { parseRemovedTarget } from '../core/removal.ts'
import { reminderTime, validDay, validInstant, validReminderMinutes } from '../core/deadline.ts'
import { cleanTags } from '../core/todo-decoder.ts'
import { comparedFields, type FieldValue, type TodoChange } from '../core/todo-changes.ts'
import { PRIORITIES, type Todo } from '../core/types.ts'

const MAX_CHANGES = 512
const MAX_REQUEST_BYTES = 200_000
const EDITABLE: readonly (keyof Todo)[] = ['text', 'acceptance', 'project', 'binding', 'priority', 'tags', 'due', 'deadlineAt', 'remindBeforeMinutes', 'completionPolicy', 'list', 'archivedAt']

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function keys(row: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(row).every(key => allowed.includes(key))
}

function same(a: unknown, b: unknown): boolean {
  if (a && b && record(a) && record(b)) {
    return Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(key => Object.hasOwn(b, key) && same(a[key], b[key]))
  }
  return JSON.stringify(a) === JSON.stringify(b)
}

function validField(field: string, value: unknown): boolean {
  switch (field) {
    case 'removedTarget': return same(value, parseRemovedTarget(value))
    case 'text': return typeof value === 'string'
    case 'acceptance': return typeof value === 'string' && !!value.trim() && value === value.trim()
    case 'project': return typeof value === 'string' && !!value.trim() && value.length <= 256
    case 'list': return validId(value)
    case 'binding': return !!parseBinding(value) && same(value, parseBinding(value))
    case 'priority': return (PRIORITIES as readonly unknown[]).includes(value)
    case 'tags': return Array.isArray(value) && same(value, cleanTags(value))
    case 'due': return validDay(value)
    case 'deadlineAt': case 'archivedAt': return validInstant(value)
    case 'remindBeforeMinutes': return validReminderMinutes(value)
    case 'completionPolicy': return value === 'manual' || value === 'review_required'
    default: return false
  }
}

function validDeadline(todo: Partial<Todo>): boolean {
  const deadline = todo.deadlineAt
  const reminder = todo.remindBeforeMinutes
  return !(todo.due !== undefined && deadline !== undefined) &&
    (reminder === undefined ||
      (validInstant(deadline) && validReminderMinutes(reminder) && validInstant(reminderTime(deadline, reminder))))
}

function snapshot(value: unknown, field: string): value is FieldValue {
  return record(value) && keys(value, ['exists', 'value']) && typeof value.exists === 'boolean' &&
    (value.exists ? Object.hasOwn(value, 'value') && validField(field, value.value) : value.value === undefined)
}

function parseCreate(value: unknown): Todo {
  if (!record(value) || !keys(value, ['id', 'createdAt', 'done', ...EDITABLE]) ||
    !validId(value.id) || !validInstant(value.createdAt) || value.done !== false ||
    typeof value.text !== 'string' || !value.text.trim() || Object.hasOwn(value, 'archivedAt') ||
    Object.entries(value).some(([field, item]) => EDITABLE.includes(field as keyof Todo) && !validField(field, item)) ||
    !validDeadline(value)) throw new Error('Invalid new to-do.')
  return { ...value, completionPolicy: value.completionPolicy ?? 'manual' } as unknown as Todo
}

function parsePatch(row: Record<string, unknown>): TodoChange {
  if (!keys(row, ['kind', 'id', 'expected', 'set', 'unset']) || !validId(row.id) ||
    !record(row.expected) || !record(row.set) || !Array.isArray(row.unset)) throw new Error('Invalid to-do update.')
  const { expected: snapshots, set, unset } = row
  const fields = [...Object.keys(set), ...unset]
  if (!fields.length || new Set(fields).size !== fields.length ||
    fields.some(field => typeof field !== 'string' || !EDITABLE.includes(field as keyof Todo)) ||
    unset.includes('text') || unset.includes('completionPolicy') ||
    Object.entries(set).some(([field, value]) => !validField(field, value)) ||
    (typeof set.text === 'string' && !set.text.trim())) throw new Error('Invalid to-do update fields.')
  const required = comparedFields(fields as (keyof Todo)[])
  if (Object.keys(snapshots).length !== required.length || required.some(field => !snapshot(snapshots[field], field))) {
    throw new Error('Invalid to-do update expectation.')
  }
  const expected = snapshots as Extract<TodoChange, { kind: 'patch' }>['expected']
  const before = Object.fromEntries(required.map(field => [field, expected[field]?.value]))
  const candidate = { ...before, ...set, ...Object.fromEntries(unset.map(field => [field, undefined])) }
  if (!validDeadline(candidate)) throw new Error('Invalid to-do deadline.')
  return { kind: 'patch', id: row.id, expected, set, unset: unset as (keyof Todo)[] }
}

/** 完整校验后才应用批次，旧值不匹配交给合并函数报告冲突。 */
export function parseTodoChanges(input: unknown): TodoChange[] {
  if (!Array.isArray(input) || !input.length || input.length > MAX_CHANGES) throw new Error('Invalid to-do change.')
  let encoded: string
  try { encoded = JSON.stringify(input) } catch { throw new Error('Invalid to-do change.') }
  if (new TextEncoder().encode(encoded).length > MAX_REQUEST_BYTES) throw new Error('To-do change is too large.')
  const seen = new Set<string>()
  return input.map((value): TodoChange => {
    if (!record(value)) throw new Error('Invalid to-do change.')
    const id = value.kind === 'create' && record(value.todo) ? value.todo.id : value.kind === 'reorder' ? '*order*' : value.id
    if (!validId(id) || seen.has(id)) throw new Error('Use one change per to-do per request.')
    seen.add(id)
    if (value.kind === 'create' && keys(value, ['kind', 'todo'])) return { kind: 'create', todo: parseCreate(value.todo) }
    if (value.kind === 'patch') return parsePatch(value)
    if (value.kind === 'delete' && keys(value, ['kind', 'id', 'expected']) && record(value.expected) &&
      value.expected.id === id && typeof value.expected.text === 'string' && typeof value.expected.done === 'boolean' && validInstant(value.expected.createdAt)) {
      return { kind: 'delete', id, expected: value.expected as unknown as Todo }
    }
    if (value.kind === 'reorder' && input.length === 1 && keys(value, ['kind', 'ids', 'expectedIds']) &&
      Array.isArray(value.ids) && Array.isArray(value.expectedIds) &&
      value.ids.every(validId) && value.expectedIds.every(validId) &&
      value.ids.length === value.expectedIds.length && new Set(value.ids).size === value.ids.length &&
      new Set(value.expectedIds).size === value.expectedIds.length && value.ids.every(id => (value.expectedIds as string[]).includes(id))) {
      return { kind: 'reorder', ids: value.ids, expectedIds: value.expectedIds }
    }
    throw new Error('Invalid to-do change.')
  })
}

export function undoToken(input: unknown): string {
  if (!record(input) || !keys(input, ['token']) || !validId(input.token)) throw new Error('Invalid undo request.')
  return input.token
}
