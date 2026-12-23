import { taskForm, launchSection } from '../../.scratch/react-render/dialog-markup.js'
import { assert, test } from 'orca/testing'
import { addDays, dayOf } from '../core/deadline.ts'
import type { Todo } from '../core/types.ts'
import { initialState, formOf } from './state.ts'
import { list, listsPopover, summary, filterPopover, toast } from '../../.scratch/react-render/view-markup.js'
import { formatMenu } from './format-menu.ts'
import { targetAttention } from './attention.ts'
import { launchLine } from './launch.ts'
import { SLASH_COMMANDS } from '../core/task-text.ts'

test('feedback translates templates at render time without translating or expanding user values', () => {
  const state = initialState()
  const cases = [
    ['Could not save to-dos: {error}', { error: 'Save <draft> {count}' }, '无法保存任务：Save &lt;draft&gt; {count}', 'Could not save to-dos: Save &lt;draft&gt; {count}'],
    ['Saved {name}.', { name: 'Backup <final>.json' }, '已保存 Backup &lt;final&gt;.json。', 'Saved Backup &lt;final&gt;.json.'],
    ['Imported {count} to-dos.', { count: 2 }, '已导入 2 项任务。', 'Imported 2 to-dos.'],
    ['Deleted "{title}" and {count} to-do(s).', { title: 'Save <list>', count: 3 }, '已删除“Save &lt;list&gt;”及其 3 项任务。', 'Deleted &quot;Save &lt;list&gt;&quot; and 3 to-do(s).'],
    ['Undid {restored} of {count} applicable changes.', { restored: 0, count: 2 }, '已撤销 2 项适用更改中的 0 项。', 'Undid 0 of 2 applicable changes.'],
    ['Moved to {name}.', { name: 'Done {count}' }, '已移至 Done {count}。', 'Moved to Done {count}.'],
    ['{error}', { error: 'Save' }, 'Save', 'Save']
  ] as const
  for (const [text, values, chinese, english] of cases) {
    state.toast = Object.assign({ tone: 'danger' as const, text }, { values })
    state.prefs.language = 'zh-CN'
    assert.ok(toast(state).includes(chinese), text)
    state.prefs.language = 'en'
    assert.ok(toast(state).includes(english), text)
  }
})

test('format menu localizes labels while keeping command indexes and Markdown hints', () => {
  const before = structuredClone(SLASH_COMMANDS)
  const chinese = formatMenu(SLASH_COMMANDS, 1, 'zh-CN')
  assert.match(chinese, /标题/)
  assert.match(chinese, /事项条目/)
  assert.match(chinese, /data-slash="1"/)
  assert.match(chinese, /\*\*bold\*\*/)
  assert.match(formatMenu([], 0, 'zh-CN'), /没有匹配格式/)
  assert.match(formatMenu(SLASH_COMMANDS, 1), /Notes list/)
  assert.deepEqual(SLASH_COMMANDS, before)
})

test('move and target selectors translate UI labels but preserve list and target names', () => {
  const state = chineseState()
  state.row = { kind: 'move', id: task.id, destination: '' }
  assert.match(list(state, now), /移至列表/)
  assert.ok(list(state, now).includes('调整“Save &lt;draft&gt;”的顺序：拖动，或按上下方向键'))
  state.adding = true
  state.draft.binding = binding
  state.projectLabels = ['Save <label>']
  // The bound project is listed (its workspace is not, so the "not listed" branch shows).
  state.projects = [{ id: 'p', hostId: 'ssh:build', name: 'Review <App>', kind: 'git', path: '/repo/app', workspaces: [] }]
  state.coverage = { projects: 'listed', workspaces: 'listed' }
  const form = taskForm(state, state.draft, 'add')
  // The cascade trigger shows the bound project; the grouped menu appears when it opens.
  assert.match(form, /Review &lt;App&gt; › Fix/)
  const open = taskForm({ ...state, popover: 'pick-project', pickScope: 'add' }, state.draft, 'add')
  assert.match(open, /Orca 项目/)
  assert.match(open, /文字标签（未绑定）/)
  assert.match(open, /Review &lt;App&gt;/)
  assert.ok(!/\(not listed\)|Other name/.test(open))
  // The workspace cascade keeps the "not listed" name for a workspace missing from the directory.
  const openWs = taskForm({ ...state, popover: 'pick-workspace', pickScope: 'add' }, state.draft, 'add')
  assert.match(openWs, /未列出/)
  assert.match(openWs, /仅项目（未选工作区）|Project only/)
  state.row = null
  state.todos = [{ ...task, removedTarget: { binding, path: '/repo/fix', at: now, status: 'pending' } }]
  const removed = list(state, now)
  assert.match(removed, /原目标: Review &lt;App&gt; \/ Fix · ssh:build · 已移除/)
})

const now = Date.UTC(2026, 10, 20, 6, 30)
const task: Todo = { id: 'task', text: 'Save <draft>', done: false, createdAt: now, list: 'work' }
const binding = { kind: 'workspace' as const, hostId: 'ssh:build', projectId: 'p', projectName: 'Review <App>', workspaceId: 'w', workspaceName: 'Fix' }
function chineseState() {
  const state = initialState()
  state.todoLoad = { status: 'ready' }
  state.prefsLoad = { status: 'ready' }
  state.prefs = { ...state.prefs, language: 'zh-CN', list: 'work', lists: [{ id: 'default', title: 'Inbox' }, { id: 'work', title: 'Work <list>' }] }
  state.todos = [task]
  return state
}

test('Chinese destructive confirmations preserve exact names, counts and safe markup', () => {
  const state = chineseState()
  state.confirmList = { id: 'work', title: 'Work <list>', todos: [task] }
  const lists = listsPopover(state)
  assert.ok(lists.includes('删除“Work &lt;list&gt;”及其 1 项任务（含已完成和归档）？'))
  assert.ok(!lists.includes('<list>'))
  state.row = { kind: 'delete', id: task.id, before: task }
  assert.ok(list(state, now).includes('删除这条任务？'))
  state.todos = [{ ...task, done: true }]
  state.prefs.view = 'done'
  state.confirmClear = true
  assert.ok(summary(state, now).includes('删除 1 项已完成任务？'))
  const removed = { ...task, removedTarget: { binding, path: '/repo/fix', at: now, status: 'pending' as const } }
  state.todos = [removed]
  state.confirmRemoved = [removed]
  assert.ok(targetAttention(state).includes('删除这 1 项任务？之后可以撤销。'))
  assert.ok(filterPopover(state).includes('全选'))
})

test('Chinese date-only and reminder descriptions retain calendar semantics and original instants', () => {
  const state = chineseState()
  state.todos = [{ ...task, due: addDays(dayOf(now), -3) }]
  assert.ok(list(state, now).includes('逾期 3 天'))
  state.todos = [{ ...task, due: addDays(dayOf(now), 1) }]
  assert.ok(list(state, now).includes('明天'))
  const timed = { ...task, deadlineAt: now, remindBeforeMinutes: 15 }
  const form = formOf(timed)
  const before = structuredClone(form)
  assert.ok(taskForm(state, form, 'edit').includes('提醒时刻'))
  assert.deepEqual(form, before)
  state.todos = [timed]
  state.remindersOpen = true
  state.reminders = [{ id: task.id, at: now + 300_000, version: `${now}:15`, state: 'snoozed' }]
  assert.ok(summary(state, now).includes('稍后提醒时间'))
  assert.ok(!summary(state, now).includes('Snoozed until'))
  assert.ok(taskForm(state, { ...form, deadline: { kind: 'time', local: '2026-02-30T01:00' } }, 'edit').includes('此本地时间在'))
})

test('Chinese launch labels translate while prompts, remote IDs and raw results remain untouched', () => {
  const state = chineseState()
  const target = { binding, path: '/repo/fix', environment: 'local', worktree: 'identity:verified' }
  const preview = { id: 'operation', todoId: task.id, agent: 'codex', text: task.text, prompt: 'Prefix\nSave <draft>', target }
  const action = { kind: 'launch' as const, id: task.id, form: formOf(task), agent: 'codex', busy: false, preview }
  const html = launchSection(state, action, [])
  assert.ok(html.includes('请核对下方实际提示词，会话形式遵循 Orca 设置。'))
  assert.ok(html.includes('Prefix\nSave &lt;draft&gt;'))
  assert.ok(html.includes('/repo/fix') && html.includes('ssh:build'))
  const receipt = { id: preview.id, at: now, agent: 'codex', target, outcome: { kind: 'structured' as const, handle: 'agent-real', sessionId: 'chat-real' }, promptOutcome: 'journaled' as const, detail: 'Host says <ready>' }
  const linked = launchLine(state, { ...task, launch: receipt })
  assert.ok(linked.includes('聊天会话: chat-real') && linked.includes('提示词: journaled'))
  const result = { id: preview.id, todoId: task.id, target, state: 'launched' as const, receipt, message: 'CLI <message>' }
  const outcome = launchSection(state, { ...action, result }, [])
  assert.ok(outcome.includes('CLI &lt;message&gt;') && outcome.includes('Host says &lt;ready&gt;'))
  const failure = launchSection(state, { ...action, error: 'Save <error> {count}' }, [])
  assert.ok(failure.includes('Save &lt;error&gt; {count}'))
  assert.ok(failure.includes('再次新建对话前，请先检查本次操作。'))
  const beforePreview = launchSection(state, { ...action, preview: undefined, error: 'Save' }, [])
  assert.ok(beforePreview.includes('Save'))
  assert.ok(!beforePreview.includes('再次新建对话前，请先检查本次操作。'))
})
