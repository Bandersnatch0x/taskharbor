import { taskForm } from '../../.scratch/react-render/dialog-markup.js'
import { assert, test } from 'orca/testing'
import { scopeOptions, groupLabel } from './scope.ts'
import { initialState, formOf } from './state.ts'
import { ageOf, list, summary } from '../../.scratch/react-render/view-markup.js'
import { currentReview, reviewView } from './review.ts'
import { reviewMarkdown, reviewPeriod, reviewSnapshot } from '../core/review.ts'
import type { Todo } from '../core/types.ts'

const binding = { kind: 'project' as const, hostId: 'local', projectId: 'gone', projectName: 'Save <name>' }
const task: Todo = { id: 'task', text: 'Done', done: false, createdAt: Date.UTC(2026, 0, 2, 12), binding }
const now = Date.UTC(2026, 10, 20, 12)

test('scope labels localize owned fragments without changing target identity or user names', () => {
  const zh = scopeOptions([], [task], 'zh-CN')
  const en = scopeOptions([], [task])
  assert.deepEqual([...zh.keys()], [...en.keys()])
  assert.equal(zh.get('["local","gone"]'), 'Save <name> · local · gone (未列出)')
  assert.equal(zh.get('only:["local","gone"]'), 'Save <name> · local · 未选择工作区')
  assert.equal(zh.get('all'), '全部工作区')
  assert.equal(groupLabel([], binding), 'Save <name> · local · No workspace selected')
  assert.equal(binding.projectName, 'Save <name>')
})

test('task, calendar and report use the same localized scope labels, including exports', () => {
  const state = initialState()
  state.todos = [task]
  state.prefs = { ...state.prefs, language: 'zh-CN', scope: 'only:["local","gone"]' }
  assert.match(list(state, now), /Save &lt;name&gt; · local · 未选择工作区/)
  // The summary's cascade trigger echoes the selected group; its menu still lists the
  // not-listed project entry with the same localized label.
  assert.match(summary(state, now), /Save &lt;name&gt; · local · 未选择工作区/)
  const open = summary({ ...state, popover: 'pick-scope' }, now)
  assert.match(open, /Save &lt;name&gt; · local · gone \(未列出\)/)
  state.screen = 'calendar'
  assert.match(summary(state, now), /Save &lt;name&gt; · local · 未选择工作区/)
  state.screen = 'review'
  const period = reviewPeriod('2026-11-20', 'day')
  const snapshot = reviewSnapshot({ from: period.from, to: period.to }, [task], [], now)
  state.review.data = { status: 'ready', snapshot, period, timezone: 'UTC' }
  assert.match(reviewView(state), /Save &lt;name&gt; · local · 未选择工作区/)
  const report = currentReview(state)!
  assert.equal(report.scope.id, 'only:["local","gone"]')
  assert.equal(report.scope.label, 'Save <name> · local · 未选择工作区')
  assert.ok(reviewMarkdown(report, 'zh-CN').includes('Save &lt;name&gt; · local · 未选择工作区'))
  assert.deepEqual(state.todos, [task])
})

test('old dates and no-priority labels follow the selected locale without changing instants', () => {
  assert.equal(ageOf(task.createdAt, now, 'zh-CN'), new Date(task.createdAt).toLocaleDateString('zh-CN'))
  assert.equal(ageOf(task.createdAt, now, 'en'), new Date(task.createdAt).toLocaleDateString('en'))
  assert.equal(ageOf(now - 60_000, now, 'zh-CN'), '1 分钟前')
  const state = initialState()
  state.prefs = { ...state.prefs, language: 'zh-CN' }
  state.todos = [task]
  assert.ok(list(state, now).includes(new Date(task.createdAt).toLocaleDateString('zh-CN')))
  assert.match(taskForm(state, formOf(task), 'edit'), /无优先级/)
})
