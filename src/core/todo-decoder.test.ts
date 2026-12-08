import { assert, test } from 'orca/testing'
import { cleanTags, parseTodos, parseTodosWithPreserved } from './todo-decoder.ts'
import type { Todo } from './types.ts'

test('non-array stored containers decode to no records', () => {
  for (const envelope of [undefined, null, 42, '[]', { todos: [] }]) {
    assert.deepEqual(parseTodos(envelope), [])
  }
})

test('只读解码过滤必需字段损坏的记录；读改写必须原样保留，避免后续保存丢失正文', () => {
  const source = Object.freeze([
    null, false, 42, [], {}, { id: 42, text: 'Wrong identity type' }, { id: 'wrong-text', text: null },
    Object.freeze({ id: 'retained-record', text: 'Reconcile the ledger' }),
    Object.freeze({ id: '', text: '' }),
  ])
  const before = structuredClone(source)
  assert.deepEqual(parseTodos(source), [
    { id: 'retained-record', text: 'Reconcile the ledger', done: false, createdAt: 0 },
    { id: '', text: '', done: false, createdAt: 0 },
  ])
  const decoded = parseTodosWithPreserved(source)
  assert.deepEqual(decoded.todos, parseTodos(source))
  assert.deepEqual(decoded.preserved, source.slice(0, 7))
  decoded.preserved.forEach((value, index) => assert.equal(value, source[index]))
  assert.deepEqual(source, before)
})

test('stored scalar fields normalize independently and invalid values are omitted', () => {
  const base: Todo = { id: 'field-probe', text: 'Count the drawer', done: false, createdAt: 0 }
  const cases: { input: Record<string, unknown>; normalized: Partial<Todo> }[] = [
    { input: { done: 'true' }, normalized: {} },
    { input: { createdAt: '79' }, normalized: {} },
    { input: { done: true }, normalized: { done: true } },
    { input: { createdAt: 79 }, normalized: { createdAt: 79 } },
    { input: { priority: 'urgent' }, normalized: { priority: 'urgent' } },
    { input: { priority: 'not-a-priority' }, normalized: {} },
    { input: { project: 'Cash operations' }, normalized: { project: 'Cash operations' } },
    { input: { project: '' }, normalized: {} },
    { input: { tags: ['##Ops', 'ops', ' multi, team ', false, 0, ' '] }, normalized: { tags: ['Ops', 'multi-team'] } },
    { input: { tags: [] }, normalized: {} },
    { input: { due: '2028-02-29' }, normalized: { due: '2028-02-29' } },
    { input: { due: '2028-02-30' }, normalized: {} },
    { input: { doneAt: 0 }, normalized: { doneAt: 0 } },
    { input: { archivedAt: 8 }, normalized: { archivedAt: 8 } },
    { input: { doneAt: '8' }, normalized: {} },
    { input: { archivedAt: null }, normalized: {} },
    { input: { list: 'default' }, normalized: {} },
    { input: { origin: 'human' }, normalized: {} },
    { input: { list: 'quarterly' }, normalized: { list: 'quarterly' } },
    { input: { origin: 'agent' }, normalized: { origin: 'agent' } },
  ]
  for (const { input, normalized } of cases) {
    const record = Object.freeze({ ...base, ...input })
    const before = structuredClone(record)
    const decoded = parseTodos([record])
    assert.deepEqual(decoded, [{ ...base, ...normalized }])
    assert.deepEqual(parseTodosWithPreserved([record]), { todos: decoded, preserved: [] })
    assert.ok(decoded[0] !== record)
    assert.deepEqual(record, before)
  }
})

test('Agent records without an identity are omitted', () => {
  const record = { id: 'agent-missing-identity', text: 'Review this entry', agent: { title: 'Missing identity' } }
  assert.equal(parseTodos([record])[0].agent, undefined)
})

test('valid Agent identities receive default title and sent time', () => {
  const record = Object.freeze({ id: 'agent-defaults', text: 'Review this entry', agent: { terminalId: 'cash-terminal' } })
  const before = structuredClone(record)
  assert.deepEqual(parseTodos([record])[0].agent, { terminalId: 'cash-terminal', title: 'Agent', sentAt: 0 })
  assert.deepEqual(record, before)
})

test('invalid optional Agent fields are omitted while valid identity remains', () => {
  const record = Object.freeze({ id: 'agent-invalid-optionals', text: 'Review this entry', agent: { terminalId: 'cash-terminal', title: '', sentAt: Number.NaN, state: 'invalid' } })
  assert.deepEqual(parseTodos([record])[0].agent, { terminalId: 'cash-terminal', title: 'Agent', sentAt: 0 })
})

test('valid Agent attributes retain their stored values', () => {
  const record = Object.freeze({ id: 'agent-valid-optionals', text: 'Review this entry', agent: { terminalId: 'audit-terminal', environmentId: 'paired-audit', title: 'Count', sentAt: 11, state: 'working', started: true } })
  assert.deepEqual(parseTodos([record])[0].agent, { terminalId: 'audit-terminal', environmentId: 'paired-audit', title: 'Count', sentAt: 11, state: 'working', started: true })
})

test('legacy Agent mentions become text while unrelated or malformed links remain literal', () => {
  const cases = [
    ['Ping [@Audit drawer](agent:paired/tty-9), then [@复核](agent:local/review)', 'Ping @Audit drawer, then @复核'],
    ['Keep [@Reference](https://example.test/notes)', 'Keep [@Reference](https://example.test/notes)'],
    ['Keep [@Spaced](agent:invalid path)', 'Keep [@Spaced](agent:invalid path)'],
    ['Keep [@Split\nname](agent:session)', 'Keep [@Split\nname](agent:session)'],
  ]
  for (const [text, expected] of cases) {
    const record = Object.freeze({ id: 'mention-compatibility', text })
    assert.equal(parseTodos([record])[0].text, expected)
    assert.equal(record.text, text)
  }
})

test('tag decoding preserves the first spelling of each normalized identity', () => {
  assert.deepEqual(cleanTags(['#a', 'A', ' b c ', '##d', '']), ['a', 'b-c', 'd'])
})
