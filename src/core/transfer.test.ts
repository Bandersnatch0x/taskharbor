import { assert, test } from 'orca/testing'
import { DEFAULT_LIST, type Todo } from './types.ts'
import { checklistImport, exportJson, exportMarkdown, importFile, inboxInstructions, parseChecklist, parseQuickLine } from './transfer.ts'
import { backupHistory } from './backup.ts'

const today = '2026-03-04'
const home = { id: 'default', title: 'Inbox' }
const work = { id: 'work', title: 'Work' }
test('JSON export is a portable snapshot with stable identity and complete task history', () => {
  const tasks: Todo[] = [
    { id: 'snapshot-open', text: 'Preserve the account notes', done: false, createdAt: 41, list: work.id, priority: 'low', tags: ['snapshot'] },
    { id: 'snapshot-closed', text: 'Retain an approval', done: true, createdAt: 42, doneAt: 45 },
    { id: 'snapshot-archived', text: 'Keep the audit trail', done: false, createdAt: 43, archivedAt: 46 },
  ]
  const source = exportJson(tasks, [home, work], 99)
  const snapshot = JSON.parse(source)

  assert.equal(source.endsWith('\n'), true)
  assert.deepEqual(snapshot, {
    format: 'taskharbor', version: 1, exportedAt: 99,
    lists: [home, work], todos: tasks
  })

  const imported = importFile(source, [], [home], 'default', () => 'unused', 100, today)
  assert.deepEqual(imported, { todos: tasks, lists: [work] })
  assert.deepEqual(importFile(source, tasks, [home, work], 'default', () => 'unused', 100, today), { todos: [], lists: [] })
})

test('backup round trips keep agent outcome and human review as separate facts', () => {
  const reviewed: Todo = {
    id: 'reviewed', text: 'Inspect the result', done: true, createdAt: 20, doneAt: 30,
    completionPolicy: 'review_required', completedBy: 'review',
    agent: {
      terminalId: 'term_7', environmentId: 'remote', title: 'Inspect', sentAt: 21,
      state: 'done', started: true, startedAt: 22, settled: true, outcome: 'success', outcomeAt: 29,
      review: { status: 'accepted', at: 29 }
    }
  }
  const restored = importFile(exportJson([reviewed], [home], 40), [], [home], 'default', () => 'unused', 41, today)
  assert.deepEqual(restored.todos, [reviewed])
})

test('both established backup identities retain task and history compatibility', () => {
  const history = { activity: [], launches: [] }
  for (const format of ['taskharbor', 'simple-todo']) {
    const record = { id: `saved-${format}`, text: 'Keep this record', done: false, createdAt: 7 }
    const versionOne = JSON.stringify({ format, version: 1, todos: [record], lists: [home] })
    const versionTwo = JSON.stringify({ format, version: 2, todos: [record], lists: [home], ...history })

    assert.deepEqual(importFile(versionOne, [], [], 'default', () => 'unused', 8, today).todos, [record])
    assert.equal(backupHistory(versionOne), undefined)
    assert.deepEqual(backupHistory(versionTwo), { ...history, preserved: [] })
    assert.throws(() => backupHistory(JSON.stringify({ format, version: 3 })), /Unsupported backup version/)
    assert.throws(() => backupHistory(JSON.stringify({ format, version: 2, todos: [], lists: [] })), /Incomplete version 2/)
  }
})

test('quick-entry metadata is recognized only when each whole token is valid', () => {
  assert.deepEqual(parseQuickLine('Harden sync @Ops/Clients !URGENT #Review #review due:TOMORROW', today), {
    text: 'Harden sync', project: 'Ops/Clients', priority: 'urgent', tags: ['Review'], due: '2026-03-05'
  })
  assert.deepEqual(parseQuickLine('Ticket #212 !blocked due:2026-02-31 owner@example.test', today), {
    text: 'Ticket #212 !blocked due:2026-02-31 owner@example.test'
  })
  assert.deepEqual(parseQuickLine('  ', today), { text: '' })
})

test('checklist parsing attaches indented content to its task and ignores section headings', () => {
  const source = [
    '- [ ] Ship !high',
    '  first paragraph',
    '    - [ ] nested check',
    '',
    '# Notes',
    '',
    '  follow-up',
    '- [X] Done due:2024-02-29',
    '- [ ] Renew due:2026-02-30'
  ].join('\r\n')

  assert.deepEqual(parseChecklist(source, today), [
    { text: 'Ship\nfirst paragraph\n  - [ ] nested check\nfollow-up', priority: 'high', done: false },
    { text: 'Done', due: '2024-02-29', done: true },
    { text: 'Renew due:2026-02-30', done: false }
  ])

  assert.deepEqual(parseChecklist('- [ ] Ship\n  first\n- !high\n  follow-up\n- [x] Done', today), [
    { text: 'Ship\nfirst\nfollow-up', done: false },
    { text: 'Done', done: true }
  ])
})

test('plain notes become open entries while headings and blank lines stay out', () => {
  assert.deepEqual(parseChecklist('# Ideas\r\n\r\nDraft !low\r\n\r\nCall team due:tomorrow', today), [
    { text: 'Draft', priority: 'low', done: false },
    { text: 'Call team', due: '2026-03-05', done: false }
  ])
  assert.deepEqual(parseChecklist('', today), [])
})

const markdownDestinationCases: { name: string; record: Todo; destination: typeof home; output: string }[] = [
  { name: 'uses Inbox for a task without a saved list', record: { id: 'ledger-default', text: 'Reconcile the account', done: false, createdAt: 17 }, destination: home,
    output: '# Inbox\n\n- [ ] Reconcile the account\n' },
  { name: 'accepts an explicit Inbox assignment', record: { id: 'ledger-inbox', text: 'File the statement', done: false, createdAt: 18, list: home.id }, destination: home,
    output: '# Inbox\n\n- [ ] File the statement\n' },
  { name: 'excludes a task saved in another list', record: { id: 'ledger-work', text: 'Review the journal', done: false, createdAt: 19, list: work.id }, destination: home,
    output: '# Inbox\n\nNo to-dos.\n' },
  { name: 'exports that task when its own list is selected', record: { id: 'ledger-work-selected', text: 'Review the journal', done: false, createdAt: 20, list: work.id }, destination: work,
    output: '# Work\n\n- [ ] Review the journal\n' },
  { name: 'places completed work in its own section', record: { id: 'ledger-complete', text: 'Approve the statement', done: true, createdAt: 21 }, destination: home,
    output: '# Inbox\n\n\n## Done\n\n- [x] Approve the statement\n' },
  { name: 'omits archived open work', record: { id: 'ledger-archived', text: 'Retain the old receipt', done: false, createdAt: 22, archivedAt: 23 }, destination: home,
    output: '# Inbox\n\nNo to-dos.\n' },
  { name: 'omits archived completed work', record: { id: 'ledger-archived-complete', text: 'Retain the approval', done: true, createdAt: 24, archivedAt: 25 }, destination: home,
    output: '# Inbox\n\nNo to-dos.\n' },
]

for (const scenario of markdownDestinationCases) test(`Markdown export ${scenario.name}`, () => {
  const record = Object.freeze({ ...scenario.record })
  const before = structuredClone(record)
  assert.equal(exportMarkdown([record], scenario.destination), scenario.output)
  assert.deepEqual(record, before)
})

test('Markdown export gives an empty selected list an explicit empty state', () => {
  assert.equal(exportMarkdown([], home), '# Inbox\n\nNo to-dos.\n')
})

const markdownBodyCases: { name: string; record: Todo; destination: typeof home; output: string; restored: ReturnType<typeof parseChecklist> }[] = [
  {
    name: 'keeps nested checklist indentation and paragraph boundaries',
    record: { id: 'body-reconciliation', text: '### Month end\nitem one\n  - [ ] match cents\n\nparagraph two', done: false, createdAt: 19, list: work.id },
    destination: work,
    output: '# Work\n\n- [ ] Month end\n  item one\n    - [ ] match cents\n\n  paragraph two\n',
    restored: [{ text: 'Month end\nitem one\n  - [ ] match cents\n\nparagraph two', done: false }],
  },
  {
    name: 'keeps plain body lines attached to one checklist entry',
    record: { id: 'body-audit', text: 'Quarterly audit\ncollect statements\nconfirm balances', done: false, createdAt: 26 },
    destination: home,
    output: '# Inbox\n\n- [ ] Quarterly audit\n  collect statements\n  confirm balances\n',
    restored: [{ text: 'Quarterly audit\ncollect statements\nconfirm balances', done: false }],
  },
]

for (const scenario of markdownBodyCases) test(`Markdown body ${scenario.name}`, () => {
  const record = Object.freeze({ ...scenario.record })
  const before = structuredClone(record)
  const markdown = exportMarkdown([record], scenario.destination)
  assert.equal(markdown, scenario.output)
  assert.deepEqual(parseChecklist(markdown, today), scenario.restored)
  assert.deepEqual(record, before)
})

const markdownMetadataCases: { name: string; fields: Partial<Todo>; line: string; restored: ReturnType<typeof parseChecklist> }[] = [
  { name: 'priority', fields: { priority: 'low' }, line: 'Reconcile statement !low', restored: [{ text: 'Reconcile statement', priority: 'low', done: false }] },
  { name: 'project label', fields: { project: 'Cash operations' }, line: 'Reconcile statement @Cash-operations', restored: [{ text: 'Reconcile statement', project: 'Cash-operations', done: false }] },
  { name: 'tags', fields: { tags: ['Audit', 'region-east'] }, line: 'Reconcile statement #Audit #region-east', restored: [{ text: 'Reconcile statement', tags: ['Audit', 'region-east'], done: false }] },
  { name: 'due date', fields: { due: '2028-02-29' }, line: 'Reconcile statement due:2028-02-29', restored: [{ text: 'Reconcile statement', due: '2028-02-29', done: false }] },
  { name: 'combined markers', fields: { priority: 'urgent', project: 'Audit room', tags: ['year-end'], due: '2028-02-29' },
    line: 'Reconcile statement !urgent @Audit-room #year-end due:2028-02-29',
    restored: [{ text: 'Reconcile statement', priority: 'urgent', project: 'Audit-room', tags: ['year-end'], due: '2028-02-29', done: false }] },
]

for (const scenario of markdownMetadataCases) test(`Markdown metadata exports and imports ${scenario.name}`, () => {
  const record: Todo = { id: `metadata-${scenario.name}`, text: 'Reconcile statement', done: false, createdAt: 23, ...scenario.fields }
  const before = structuredClone(record)
  const markdown = exportMarkdown([record], home)
  assert.equal(markdown, '# Inbox\n\n- [ ] ' + scenario.line + '\n')
  assert.deepEqual(parseChecklist(markdown, today), scenario.restored)
  assert.deepEqual(record, before)
})

test('Markdown completion sections keep the source order within each status', () => {
  const tasks: Todo[] = [
    { id: 'receipt-earliest', text: 'Receipt B', done: false, createdAt: 800 },
    { id: 'approval-latest', text: 'Approval C', done: true, createdAt: 900 },
    { id: 'receipt-latest', text: 'Receipt D', done: false, createdAt: 2 },
    { id: 'approval-earliest', text: 'Approval A', done: true, createdAt: 1 },
  ]
  const before = structuredClone(tasks)
  assert.equal(exportMarkdown(tasks, home), '# Inbox\n\n- [ ] Receipt B\n- [ ] Receipt D\n\n## Done\n\n- [x] Approval C\n- [x] Approval A\n')
  assert.deepEqual(tasks, before)
})

test('backup import deduplicates IDs, validates incoming lists, and remaps orphaned tasks', () => {
  let generated = 0
  const source = JSON.stringify({
    format: 'taskharbor', version: 1,
    lists: [work, work, null, { id: '', title: 'No id' }, { id: 'bad-title', title: 5 }],
    todos: [
      { id: 'known', text: 'Already here', done: false, createdAt: 1 },
      { id: 'kept', text: 'Still in Home', done: false, createdAt: 2 },
      { id: 'orphan', text: 'Place with current work', done: false, createdAt: 3, list: 'missing' },
      { text: 'Malformed task' }
    ]
  })
  const imported = importFile(source, [{ id: 'known', text: 'Local copy', done: false, createdAt: 0 }], [home], 'default', () => `new-${++generated}`, 20, today)

  assert.deepEqual(imported, {
    todos: [
      { id: 'kept', text: 'Still in Home', done: false, createdAt: 2 },
      { id: 'orphan', text: 'Place with current work', done: false, createdAt: 3 }
    ],
    lists: [work]
  })
  assert.equal(generated, 0)
})

test('text imports receive fresh identity, ordered timestamps, completion times, and destination', () => {
  let next = 0
  const imported = importFile('- [ ] First\n- [x] Second', [], [home, work], 'work', () => `fresh-${++next}`, 500, today)

  assert.deepEqual(imported, {
    todos: [
      { id: 'fresh-1', text: 'First', done: false, createdAt: 500, list: 'work' },
      { id: 'fresh-2', text: 'Second', done: true, createdAt: 501, doneAt: 500, list: 'work' }
    ],
    lists: []
  })
  const plainObject = JSON.stringify({ todos: [{ id: 'untrusted', text: 'Do not decode me as a backup' }] })
  assert.throws(() => importFile(plainObject, [], [home], 'default', () => 'text-id', 1, today), /Unsupported JSON import format/)
  assert.throws(() => importFile('null', [], [home], 'default', () => 'text-id', 1, today), /Unsupported JSON import format/)
  assert.throws(() => importFile('"not a backup"', [], [home], 'default', () => 'text-id', 1, today), /Unsupported JSON import format/)
  assert.throws(() => importFile(JSON.stringify({ format: 'taskharbor', version: 1, todos: [] }), [], [home], 'default', () => 'text-id', 1, today), /Incomplete backup/)
  assert.throws(() => importFile('{"format":"taskharbor","version":2', [], [home], 'default', () => 'text-id', 1, today), /Invalid JSON backup/)
  assert.throws(() => importFile(JSON.stringify({ format: 'taskharbor', version: 99, todos: [], lists: [] }), [], [home], 'default', () => 'text-id', 1, today), /Unsupported backup version/)
  assert.deepEqual(importFile('Plain text task', [], [home], 'default', () => 'plain-id', 1, today).todos.map(todo => todo.text), ['Plain text task'])
})

for (const source of [
  '[{"id":"unfinished","tags":[]',
  '[{"format":"taskharbor","version":2,"todos":[]'
]) test(`截断嵌套 JSON 数组不得按方括号文本导入：${source}`, () => {
  assert.throws(() => importFile(source, [], [home], 'default', () => 'unused', 1, today), /Invalid JSON backup/)
})

test('the agent inbox contract appends new entries without editing claimed work', () => {
  const path = '/home/me/.taskharbor/inbox.md'
  const instructions = inboxInstructions(path)

  assert.equal(instructions.includes(path), true)
  assert.equal(instructions.includes('appending Markdown checklist lines'), true)
  assert.equal(instructions.includes('preserve all existing entries'), true)
  assert.equal(instructions.includes('Do not modify claimed batches'), true)
  assert.equal(instructions.includes('edit, complete or delete existing tasks'), true)
})

test('收件箱为有效条目分配连续身份与时间，保留完成、正文、日期和清单边界', () => {
  const now = Date.parse('2026-11-30T12:00')
  const source = '- [ ] 核对退款 !high #finance @accounts due:tomorrow\r\n  补充材料\r\n不应变成任务\r\n- [x] 归档凭证\r\n- 独立记录\r\n'
  for (const [list, location] of [[DEFAULT_LIST, {}], ['finance', { list: 'finance' }]] as const) {
    let allocated = 0
    const newId = () => `batch-${++allocated}`
    for (const empty of ['', '# 收件箱\n\n']) {
      assert.deepEqual(checklistImport(empty, list, newId, now, '2026-11-30', 'agent'), [])
    }
    assert.equal(allocated, 0)
    assert.deepEqual(checklistImport(source, list, newId, now, '2026-11-30', 'agent'), [
      { id: 'batch-1', text: '核对退款\n补充材料', done: false, createdAt: now, origin: 'agent',
        priority: 'high', tags: ['finance'], project: 'accounts', due: '2026-12-01', ...location },
      { id: 'batch-2', text: '归档凭证', done: true, doneAt: now, createdAt: now + 1, origin: 'agent', ...location },
      { id: 'batch-3', text: '独立记录', done: false, createdAt: now + 2, origin: 'agent', ...location }
    ])
    assert.equal(allocated, 3)
  }
})
