import { composer } from '../../.scratch/react-render/dialog-markup.js'
import { assert, test } from 'orca/testing'
import { EMPTY_FORM, fieldsOf, formOf, initialState, parseDraft } from './state.ts'
import { list } from '../../.scratch/react-render/view-markup.js'
import { scopeOptions } from './scope.ts'
import { defaultLaunchWorkspace } from './target.ts'
import { reviewView } from './review.ts'
import { reviewPeriod, reviewSnapshot } from '../core/review.ts'
import type { OrcaProject } from '../protocol.ts'

const projects: OrcaProject[] = [{ id: 'p', hostId: 'local', name: 'Demo', path: '/private/demo', kind: 'git', workspaces: [
  { id: 'main', kind: 'worktree', name: 'main', branch: 'main', path: '/private/demo/main', uniqueId: true }
] }]
const projectForm = { ...EMPTY_FORM, text: '标题\n内容\n- [ ] 检查', project: 'Demo', binding: { kind: 'project' as const, hostId: 'local', projectId: 'p', projectName: 'Demo' } }

test('任务表单只有明确的标题、内容与直接到期输入，没有无用模式控件', () => {
  const state = { ...initialState(), adding: true, draft: projectForm, projects }
  const html = composer(state)
  assert.match(html, /data-input="task-title"[^>]*value="标题"/)
  assert.match(html, /data-input="text"[^>]*>内容\n- \[ \] 检查<\/textarea>/)
  assert.match(html, /type="datetime-local"/)
  for (const removed of ['form-preview', 'deadline-mode', 'completion-policy', 'Ctrl/⌘', 'Asia/Shanghai']) assert.ok(!html.includes(removed), removed)
  assert.ok(!html.includes('/private/demo'), '下拉不常驻目录路径')
})

test('旧任务仅日期与验收策略不因表单简化而改变', () => {
  const todo = { id: 'old', text: '原题\n\n原正文', done: false, createdAt: 1, due: '2026-11-27', completionPolicy: 'review_required' as const }
  const form = formOf(todo)
  const state = { ...initialState(), adding: true, draft: form }
  assert.match(composer(state), /type="date"[^>]*value="2026-11-27"/)
  assert.equal(form.text, todo.text)
  assert.equal(form.completionPolicy, 'review_required')
})

test('旧草稿空期限恢复为无期限，不残留提醒或禁用保存', () => {
  for (const deadline of [{ kind: 'day', day: '' }, { kind: 'time', local: '' }]) {
    const draft = parseDraft({ text: '旧草稿', deadline, remindBeforeMinutes: 15 })
    assert.deepEqual(draft.deadline, { kind: 'none' })
    assert.equal(draft.remindBeforeMinutes, undefined)
    assert.equal(fieldsOf(draft).due, undefined)
    assert.equal(fieldsOf(draft).deadlineAt, undefined)
    const submit = /<button[^>]*data-act="form-submit"[^>]*>Add<\/button>/.exec(composer({ ...initialState(), adding: true, draft }))?.[0] ?? ''
    assert.ok(submit && !/\sdisabled(?:=|[ >])/.test(submit))
  }
  assert.deepEqual(parseDraft({ deadline: { kind: 'day', day: '2026-11-27' } }).deadline, { kind: 'day', day: '2026-11-27' })
  assert.deepEqual(parseDraft({ deadline: { kind: 'time', local: '2026-11-01T01:30' } }).deadline, { kind: 'time', local: '2026-11-01T01:30' })
})

test('范围只显示名称和必要身份消歧，不显示目录', () => {
  for (const label of scopeOptions(projects, []).values()) assert.ok(!label.includes('/private/'))
  const state = { ...initialState(), projects, todos: [{ id: 't', text: 'Task', done: false, createdAt: 1, binding: projectForm.binding }] }
  const html = list(state, 2)
  assert.ok(!html.includes('local · project only'))
  assert.match(html, /No workspace selected/)
})

test('启动预选唯一已核实工作区，不跨项目猜测，不覆盖显式绑定', () => {
  assert.equal(defaultLaunchWorkspace(projectForm, projects, null).binding?.kind, 'workspace')
  const explicit = { ...projectForm, binding: { ...projectForm.binding, kind: 'workspace' as const, workspaceId: 'missing', workspaceName: 'old' } }
  assert.deepEqual(defaultLaunchWorkspace(explicit, projects, null), explicit)
  const multiple = [{ ...projects[0], workspaces: [...projects[0].workspaces, { ...projects[0].workspaces[0], id: 'fix', name: 'fix' }] }]
  assert.deepEqual(defaultLaunchWorkspace(projectForm, multiple, null), projectForm)
  assert.equal(defaultLaunchWorkspace(projectForm, multiple, 'fix').binding?.kind, 'workspace')
  const wrongHost = { ...projectForm, binding: { ...projectForm.binding, hostId: 'remote' } }
  assert.deepEqual(defaultLaunchWorkspace(wrongHost, projects, 'main'), wrongHost)
  assert.deepEqual(defaultLaunchWorkspace(projectForm, [{ ...projects[0], workspaces: [{ ...projects[0].workspaces[0], uniqueId: false }] }], null), projectForm)
})

test('同主机同名目标以短序号区分，不把内部路径身份放回选项', () => {
  const workspaces = ['id:a::/private/one', 'id:b::/private/two'].map(id => ({ ...projects[0].workspaces[0], id }))
  const directory = ['p:a', 'p:b'].map(id => ({ ...projects[0], id, workspaces }))
  const labels = [...scopeOptions(directory, []).values()]
  assert.equal(new Set(labels).size, labels.length)
  assert.ok(labels.some(label => label.includes('#1')))
  assert.ok(labels.some(label => label.includes('#2')))
  for (const label of labels) assert.ok(!label.includes('/private/'))
})

test('回顾去掉红框导航和冗余元数据，但保留报表与真实性提醒', () => {
  const state = initialState()
  const period = reviewPeriod('2026-11-27', 'day')
  state.review.data = { status: 'ready', period, snapshot: reviewSnapshot({ from: period.from, to: period.to }, [], [], period.to), timezone: 'Asia/Shanghai' }
  const html = reviewView(state)
  for (const removed of ['review-step', 'review-today', 'Snapshot at', 'task filters do not apply', 'End date exclusive']) assert.ok(!html.includes(removed), removed)
  assert.match(html, /History may be incomplete/)
  assert.match(html, /review-export/)
  assert.match(html, /review-metric/)
})
