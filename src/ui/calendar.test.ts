import { composer } from '../../.scratch/react-render/dialog-markup.js'
import { assert, test } from 'orca/testing'
import { initialState, formOf } from './state.ts'
import { filteredTodos, visibleTodos } from './task-query.ts'
import { header, list } from '../../.scratch/react-render/view-markup.js'
import type { Todo } from '../core/types.ts'

const now = new Date(2026, 10, 20, 12).getTime()
const binding = { kind: 'workspace' as const, hostId: 'local', projectId: 'web', projectName: 'Web', workspaceId: 'fix', workspaceName: 'Fix' }
const tasks: Todo[] = [
  { id: 'selected', text: 'Day <task>', done: false, createdAt: 1, due: '2026-11-20', binding },
  { id: 'other', text: 'Other day', done: false, createdAt: 2, due: '2026-11-21', binding },
  { id: 'undated', text: 'No date', done: false, createdAt: 3, binding },
  { id: 'remote', text: 'Same name remote', done: false, createdAt: 4, due: '2026-11-20', binding: { ...binding, hostId: 'ssh:build' } },
  { id: 'archived', text: 'Archived', done: true, createdAt: 5, due: '2026-11-20', archivedAt: 6, binding }
]

test('calendar selected rows and month counts share list, workspace, search and status filters', () => {
  const state = initialState()
  state.todos = tasks
  state.screen = 'calendar'
  state.calendar = { day: '2026-11-20', undated: false }
  state.prefs = { ...state.prefs, scope: '["local","web","fix"]' }
  assert.deepEqual(filteredTodos(state, now).map(todo => todo.id), ['selected', 'other', 'undated'])
  assert.deepEqual(visibleTodos(state, now).map(todo => todo.id), ['selected'])
  state.calendar.undated = true
  assert.deepEqual(visibleTodos(state, now).map(todo => todo.id), ['undated'])
  state.search = 'Other'
  assert.deepEqual(filteredTodos(state, now).map(todo => todo.id), ['other'])
  assert.deepEqual(visibleTodos(state, now), [])
  state.screen = 'tasks'
  assert.deepEqual(visibleTodos(state, now).map(todo => todo.id), ['other'])
  assert.deepEqual(state.todos, tasks)
})

test('calendar renders accessible localized days, preserves out-of-day edits, and hides irrelevant empty prompts', () => {
  const state = initialState()
  state.todos = tasks
  state.screen = 'calendar'
  state.calendar = { day: '2026-11-20', undated: false }
  state.prefs = { ...state.prefs, language: 'zh-CN', scope: '["local","web","fix"]' }
  state.row = { kind: 'edit', id: 'other', before: tasks[1], form: { ...formOf(tasks[1]), text: 'Unsaved <edit>' } }
  const html = list(state, now)
  assert.match(header(state, now), /日历/)
  assert.match(html, /2026年11月/)
  assert.match(html, /aria-current="date"/)
  assert.match(html, /aria-pressed="true"[^>]*data-calendar-day="2026-11-20"/)
  assert.match(html, /2026-11-20 · 1 项任务/)
  assert.match(html, /无期限 · 1/)
  assert.match(composer(state), /Unsaved &lt;edit&gt;/)
  assert.ok(!html.includes('Unsaved &lt;edit&gt;'))
  assert.ok(!html.includes('Same name remote'))
  state.row = null
  state.calendar.day = '2026-11-22'
  assert.match(list(state, now), /此日期没有符合当前筛选的任务/)
  assert.ok(!list(state, now).includes('全部完成'))
  state.draft.text = 'Existing <draft>'
  assert.match(list(state, now), /继续草稿/)
})
