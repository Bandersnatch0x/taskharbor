import { assert, test } from 'orca/testing'
import { parseTodos } from './todo-decoder.ts'
import { fullBackup, backupHistory } from './backup.ts'
import { importFile } from './transfer.ts'
import { changesBetween, patchBetween, applyTodoChanges, applyTodoUndo } from './todo-changes.ts'
import { parseTodoChanges } from '../worker/todo-input.ts'
import { formOf, fieldsOf, parseDraft } from '../ui/state.ts'
import { prepareTaskFormChange } from '../ui/task-form-change.ts'
import { promptOf, DEFAULT_SETTINGS } from '../worker/settings.ts'
import type { Todo } from './types.ts'

const old: Todo = { id: 't', text: '标题\n正文', done: false, createdAt: 1 }

test('验收条件是独立可选Markdown，解析与表单往返保留，空值删除，旧数据不变', () => {
  const withCriteria = { ...old, acceptance: '- [ ] 测试通过\n- [ ] <安全转义>' }
  assert.deepEqual(parseTodos([old]), [old])
  assert.deepEqual(parseTodos([withCriteria]), [withCriteria])
  const form = formOf(withCriteria)
  assert.equal(form.acceptance, withCriteria.acceptance)
  assert.equal(parseDraft({ ...form, acceptance: '草稿\n未保存' }).acceptance, '草稿\n未保存')
  assert.equal(fieldsOf({ ...form, acceptance: '  验收内容  ' }).acceptance, '验收内容')
  const edit = prepareTaskFormChange('edit', { ...form, acceptance: ' \n ' }, [withCriteria], { id: old.id, before: withCriteria }, () => { throw new Error('Edit must not create') })
  if (edit.kind !== 'change') throw new Error('Expected criteria removal')
  const saved = applyTodoChanges([withCriteria], [edit.change])
  assert.deepEqual(saved.conflicts, [])
  assert.deepEqual(saved.todos, [old])
  assert.equal(parseTodos([{ ...old, acceptance: 12 }])[0].acceptance, undefined)
})

test('验收条件更改经过外部白名单并发校验和撤销通路，不静默覆盖新值', () => {
  const after = { ...old, acceptance: '全部检查通过' }
  const changes = parseTodoChanges(changesBetween([old], [after]))
  const saved = applyTodoChanges([old], changes)
  assert.deepEqual(saved.todos, [after])
  assert.deepEqual(applyTodoUndo(saved.todos, saved.undo).todos, [old])
  const patch = patchBetween(after, { ...after, acceptance: '下一版' })!
  assert.equal(applyTodoChanges([{ ...after, acceptance: '另一路修改' }], parseTodoChanges([patch])).conflicts[0], old.id)
  const clear = patchBetween(after, old)!
  assert.deepEqual(applyTodoChanges([after], parseTodoChanges([clear])).todos, [old])
})

test('实际Prompt沿用前缀且附加验收条件，没有验收内容时逐字保持旧Prompt', () => {
  assert.equal(promptOf(old, DEFAULT_SETTINGS), old.text)
  const criteria = { ...old, acceptance: '- [ ] 可保存' }
  assert.equal(promptOf(criteria, { ...DEFAULT_SETTINGS, promptPrefix: ' Work: ' }), `Work:\n\n${old.text}\n\n## 验收条件\n${criteria.acceptance}`)
})

test('v2备份完整保留验收条件，旧备份可读，非法验收值整包拒绝', () => {
  const todo = { ...old, acceptance: '验收标准' }
  const source = fullBackup([todo], [{ id: 'default', title: 'Inbox' }], { activity: [], launches: [] }, 5)
  assert.ok(backupHistory(source))
  const read = (text: string) => importFile(text, [], [], 'default', () => 'unused', 6, '2026-11-27').todos
  assert.equal(read(source)[0].acceptance, '验收标准')
  const legacy = fullBackup([old], [], { activity: [], launches: [] }, 5)
  assert.deepEqual(read(legacy), [old])
  const invalid = { ...JSON.parse(source), todos: [{ ...todo, acceptance: 7 }] }
  assert.throws(() => backupHistory(JSON.stringify(invalid)), /invalid|Invalid/)
})
