import type { Todo } from './types.ts'

export type FieldValue = { exists: boolean; value?: unknown }
export type FieldValues = Partial<Record<keyof Todo, FieldValue>>

export type TodoChange =
  | { kind: 'create'; todo: Todo }
  | { kind: 'patch'; id: string; expected: FieldValues; set: Partial<Todo>; unset: (keyof Todo)[] }
  | { kind: 'delete'; id: string; expected: Todo }
  | { kind: 'reorder'; ids: string[]; expectedIds: string[] }

export type TodoUndoChange =
  | { kind: 'created'; id: string; after: Todo }
  | { kind: 'patched'; id: string; fields: (keyof Todo)[]; before: FieldValues; after: FieldValues }
  | { kind: 'deleted'; id: string; before: Todo; beforeIds: string[] }
  | { kind: 'reordered'; beforeIds: string[]; afterIds: string[] }

export interface TodoUndo {
  token: string
  count: number
}

/** 只在 worker 内部保留。面板不能提交回滚正文。 */
export interface TodoUndoData {
  changes: TodoUndoChange[]
}

export interface TodoChangeResult {
  todos: Todo[]
  undo: TodoUndoData
  conflicts: string[]
}

/** Returns a record only when its legacy ID identifies exactly one stored task. */
export function uniqueTodo(todos: readonly Todo[], id: string): Todo | undefined {
  const matches = todos.filter(todo => todo.id === id)
  if (matches.length > 1) throw new Error('This to-do ID is duplicated. No single record was changed.')
  return matches[0]
}

export function assertUniqueTodoWrites(before: readonly Todo[], after: readonly Todo[]): void {
  const group = (todos: readonly Todo[]) => {
    const byId = new Map<string, Todo[]>()
    for (const todo of todos) {
      const records = byId.get(todo.id)
      if (records) records.push(todo)
      else byId.set(todo.id, [todo])
    }
    return byId
  }
  const previous = group(before)
  const next = group(after)
  for (const id of new Set([...previous.keys(), ...next.keys()])) {
    const oldRecords = previous.get(id) ?? []
    const newRecords = next.get(id) ?? []
    if ((oldRecords.length > 1 || newRecords.length > 1) && !equal(oldRecords, newRecords)) {
      throw new Error('This to-do ID is duplicated. No single record was changed.')
    }
  }
}

export function changesBetween(before: readonly Todo[], after: readonly Todo[]): TodoChange[] {
  const changes: TodoChange[] = []
  const current = new Map(before.map(todo => [todo.id, todo]))
  const next = new Map(after.map(todo => [todo.id, todo]))
  for (const todo of before) {
    const replacement = next.get(todo.id)
    if (!replacement) {
      changes.push({ kind: 'delete', id: todo.id, expected: todo })
      continue
    }
    const patch = patchBetween(todo, replacement)
    if (patch) changes.push(patch)
  }
  for (const todo of after) if (!current.has(todo.id)) changes.push({ kind: 'create', todo })
  if (changes.length === 0 && !equal(before.map(todo => todo.id), after.map(todo => todo.id))) {
    changes.push({ kind: 'reorder', ids: after.map(todo => todo.id), expectedIds: before.map(todo => todo.id) })
  }
  return changes
}

const RELATED_FIELDS: readonly (readonly (keyof Todo)[])[] = [['project', 'binding', 'removedTarget'], ['due', 'deadlineAt', 'remindBeforeMinutes']]

export function comparedFields(fields: readonly (keyof Todo)[]): (keyof Todo)[] {
  return [...new Set([...fields, ...RELATED_FIELDS.flatMap(group => group.some(field => fields.includes(field)) ? group : [])])]
}

export function patchBetween(before: Todo, after: Todo, comparedTo = before): Extract<TodoChange, { kind: 'patch' }> | undefined {
  const fields = [...new Set([...Object.keys(comparedTo), ...Object.keys(after)])]
    .filter(key => key !== 'id') as (keyof Todo)[]
  const changed = fields.filter(field => Object.hasOwn(comparedTo, field) !== Object.hasOwn(after, field) || !equal(comparedTo[field], after[field]))
  if (changed.length === 0) return undefined
  const expectedFields = comparedFields(changed)
  const expected: FieldValues = {}
  for (const field of expectedFields) {
    expected[field] = { exists: Object.hasOwn(comparedTo, field), value: comparedTo[field] }
  }
  const set = Object.fromEntries(changed.filter(field => Object.hasOwn(after, field)).map(field => [field, after[field]])) as Partial<Todo>
  return { kind: 'patch', id: before.id, expected, set, unset: changed.filter(field => !Object.hasOwn(after, field)) }
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stable(item)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

export function equal(a: unknown, b: unknown): boolean {
  return stable(a) === stable(b)
}

function fieldSnapshot(todo: Todo, fields: readonly (keyof Todo)[]): FieldValues {
  const result: FieldValues = {}
  for (const field of fields) result[field] = { exists: Object.hasOwn(todo, field), value: todo[field] }
  return result
}

function matchesFields(todo: Todo, expected: FieldValues, fields: readonly (keyof Todo)[]): boolean {
  return fields.every(field => {
    const snapshot = expected[field]
    return !!snapshot && Object.hasOwn(todo, field) === snapshot.exists && equal(todo[field], snapshot.value)
  })
}

function valuesOf(fields: FieldValues): Partial<Todo> {
  const result: Partial<Todo> = {}
  for (const [field, snapshot] of Object.entries(fields) as [keyof Todo, FieldValue | undefined][]) {
    if (snapshot?.exists) Object.assign(result, { [field]: snapshot.value })
  }
  return result
}

function applyFields(todo: Todo, values: Partial<Todo>, fields: readonly (keyof Todo)[]): Todo {
  const next = { ...todo }
  for (const field of fields) {
    if (Object.hasOwn(values, field)) Object.assign(next, { [field]: values[field] })
    else delete (next as unknown as Record<string, unknown>)[field]
  }
  return next
}

export function applyTodoChanges(current: readonly Todo[], changes: readonly TodoChange[]): TodoChangeResult {
  let todos = [...current]
  const undo: TodoUndoChange[] = []
  const conflicts: string[] = []

  for (const change of changes) {
    if (change.kind === 'reorder') {
      const currentIds = todos.map(todo => todo.id)
      if (!equal(currentIds, change.expectedIds) || !equal([...change.ids].sort(), [...currentIds].sort())) {
        conflicts.push('*order*')
        continue
      }
      const rank = new Map(change.ids.map((id, index) => [id, index]))
      todos = [...todos].sort((a, b) => rank.get(a.id)! - rank.get(b.id)!)
      undo.push({ kind: 'reordered', beforeIds: currentIds, afterIds: change.ids })
      continue
    }
    const id = change.kind === 'create' ? change.todo.id : change.id
    const matches = todos.reduce((found, todo, index) => todo.id === id ? [...found, index] : found, [] as number[])
    const index = matches[0] ?? -1
    if (change.kind === 'create') {
      if (matches.length) {
        conflicts.push(change.todo.id)
        continue
      }
      todos.push(change.todo)
      undo.push({ kind: 'created', id: change.todo.id, after: change.todo })
      continue
    }

    if (matches.length > 1) {
      conflicts.push(change.id)
      continue
    }
    const before = todos[index]
    if (!before) {
      conflicts.push(change.id)
      continue
    }
    if (change.kind === 'delete') {
      if (!equal(before, change.expected)) {
        conflicts.push(change.id)
        continue
      }
      const beforeIds = todos.map(todo => todo.id)
      todos.splice(index, 1)
      undo.push({ kind: 'deleted', id: change.id, before, beforeIds })
      continue
    }

    const fields = [...new Set([...Object.keys(change.set), ...change.unset])] as (keyof Todo)[]
    const expectedFields = Object.keys(change.expected) as (keyof Todo)[]
    if (fields.includes('id') || fields.some(field => !expectedFields.includes(field) || !change.expected[field]) || !matchesFields(before, change.expected, expectedFields)) {
      conflicts.push(change.id)
      continue
    }
    if (fields.length === 0) continue
    const after = applyFields(before, change.set, fields.filter(field => Object.hasOwn(change.set, field) && !change.unset.includes(field)))
    const next = applyFields(after, {}, change.unset)
    todos[index] = next
    const guardFields = comparedFields(fields)
    undo.push({
      kind: 'patched',
      id: change.id,
      fields,
      before: fieldSnapshot(before, guardFields),
      after: fieldSnapshot(next, guardFields)
    })
  }

  return { todos: undo.length ? todos : current as Todo[], undo: { changes: undo }, conflicts }
}

export function applyTodoUndo(current: readonly Todo[], undo: TodoUndoData): { todos: Todo[]; restored: number } {
  let todos = [...current]
  let restored = 0
  for (const change of [...undo.changes].reverse()) {
    if (change.kind === 'reordered') {
      const ids = todos.map(todo => todo.id)
      if (!equal(ids, change.afterIds)) continue
      const rank = new Map(change.beforeIds.map((id, order) => [id, order]))
      todos = [...todos].sort((a, b) => rank.get(a.id)! - rank.get(b.id)!)
      restored++
      continue
    }
    const todo = uniqueTodo(todos, change.id)
    const index = todo ? todos.indexOf(todo) : -1
    if (change.kind === 'deleted') {
      if (index === -1) {
        const rank = change.beforeIds.indexOf(change.id)
        const positions = new Map<string, number[]>()
        change.beforeIds.forEach((id, position) => {
          const occurrences = positions.get(id)
          if (occurrences) occurrences.push(position)
          else positions.set(id, [position])
        })
        // Each repeated neighbor keeps its own place in the original sequence.
        const at = todos.findIndex(todo => (positions.get(todo.id)?.shift() ?? -1) > rank)
        const insertAt = at === -1 ? todos.length : at
        todos = [...todos.slice(0, insertAt), change.before, ...todos.slice(insertAt)]
        restored++
      }
      continue
    }
    if (!todo) continue
    if (change.kind === 'created') {
      if (equal(todo, change.after)) {
        todos.splice(index, 1)
        restored++
      }
      continue
    }
    if (!matchesFields(todo, change.after, comparedFields(change.fields))) continue
    todos[index] = applyFields(todo, valuesOf(change.before), change.fields)
    restored++
  }
  return { todos: restored ? todos : current as Todo[], restored }
}
