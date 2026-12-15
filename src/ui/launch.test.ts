import { assert, test } from 'orca/testing'
import { initialState } from './state.ts'
import { launchLine } from './launch.ts'
import type { LaunchReceipt, LaunchResult } from '../core/launch.ts'

const todo = { id: 'task', text: '任务', done: false, createdAt: 1 }
const binding = { kind: 'workspace' as const, hostId: 'local', projectId: 'p', projectName: 'Demo', workspaceId: 'w', workspaceName: 'main' }
const target = { binding, path: '/fixture/demo', environment: 'local', worktree: 'identity:w' }
const receipt = (at: number): LaunchReceipt => ({ id: String(at), at, agent: 'codex', target, outcome: { kind: 'terminal', handle: 'term_fixture' }, promptOutcome: 'handed-to-terminal', detail: 'fixture' })
const result = (id: string, state: LaunchResult['state'], at?: number): LaunchResult => ({ id, todoId: todo.id, state, target, message: state, ...(at === undefined ? {} : { receipt: receipt(at) }) })

test('a duplicate legacy ID does not assign launch history to either task card', () => {
  const state = initialState()
  state.todos = [todo, { ...todo, text: 'Same legacy ID in another list', list: 'other' }]
  state.launches = [result('unknown', 'unknown')]
  for (const task of state.todos) assert.equal(launchLine(state, task), '')
})

test('启动次数包含失败未知和导入结果，最近时间取最大receipt而非数组末项', () => {
  const state = initialState()
  state.prefs = { ...state.prefs, language: 'en' }
  state.launches = [result('latest', 'launched', 2000), result('older', 'launched', 1000), result('failed', 'failed'), result('unknown', 'unknown'), { ...result('other', 'launched', 9000), todoId: 'other' }]
  const html = launchLine(state, todo)
  assert.match(html, /Started 4 times/)
  assert.ok(html.includes(new Date(2000).toLocaleString('en')))
  assert.match(html, /Launch outcome unknown/)
  assert.match(html, /data-act="launch-location"/)
  state.prefs = { ...state.prefs, language: 'zh-CN' }
  assert.match(launchLine(state, todo), /已启动 4 次/)
})

test('最近失败仍显示拒绝原因，不被以前成功的回执覆盖', () => {
  const state = initialState()
  state.launches = [result('old', 'launched', 1000), { ...result('failed', 'failed'), message: 'Launch refused <fixture>' }]
  const html = launchLine(state, todo)
  assert.match(html, /Started 2 times/)
  assert.match(html, /Launch refused &lt;fixture&gt;/)
  assert.ok(!html.includes('Launch refused <fixture>'))
  assert.match(html, /data-act="launch-location"/)
})

test('仅失败或未知时有次数而无编造的最近时间，无记录不加零次行', () => {
  const state = initialState()
  assert.equal(launchLine(state, todo), '')
  state.launches = [result('failed', 'failed')]
  const html = launchLine(state, todo)
  assert.match(html, /Started once/)
  assert.ok(!html.includes('Latest'))
  assert.ok(!html.includes('Invalid Date'))
})
