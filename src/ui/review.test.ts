import { assert, test } from 'orca/testing'
import { initialState } from './state.ts'
import { currentReview, reviewContent } from './review.ts'
import { reviewPeriod, reviewSnapshot } from '../core/review.ts'

test('review shows honest loading and error states and disables export until a snapshot is ready', () => {
  const state = initialState()
  state.prefs = { ...state.prefs, language: 'zh-CN' }
  state.review.data = { status: 'loading' }
  assert.match(reviewContent(state), /正在读取回顾/)
  assert.match(reviewContent(state), /data-value="json"[^>]*disabled/)
  state.review.data = { status: 'error', message: 'Disk <failure>' }
  const failure = reviewContent(state)
  assert.match(failure, /无法读取回顾：Disk &lt;failure&gt;/)
  assert.ok(!failure.includes('review-metric'))
  assert.equal(currentReview(state), undefined)
})

test('review sources keep deleted task titles and escape diagnostics with no mutation', () => {
  const state = initialState()
  state.prefs = { ...state.prefs, language: 'zh-CN' }
  const period = reviewPeriod('2026-01-01', 'week')
  const snapshot = reviewSnapshot({ from: period.from, to: period.to }, [], [{ id: 'source', todoId: 'deleted', kind: 'completed', actor: 'user', title: '<script>gone</script>', detail: '<host message>', list: 'default', at: period.from }], period.to)
  state.review.data = { status: 'ready', snapshot, period, timezone: 'Asia/Shanghai' }
  const before = structuredClone(state)
  const html = reviewContent(state)
  assert.match(html, /历史可能不完整/)
  assert.match(html, /&lt;script&gt;gone&lt;\/script&gt;/)
  assert.match(html, /&lt;host message&gt;/)
  assert.match(html, /<details>/)
  assert.equal(currentReview(state)?.metrics.completed.events, 1)
  assert.deepEqual(state, before)
})

test('回顾摘要五项同源且不相加，加载和失败时没有旧摘要', () => {
  const state = initialState()
  const period = reviewPeriod('2026-11-27', 'day')
  const events = ['created', 'completed', 'review_decided', 'agent_linked'] as const
  const activity = events.map((kind, index) => ({ id: `e${index}`, todoId: 't', kind, actor: 'user' as const, title: '任务', list: 'default', at: period.from + index }))
  state.review.data = { status: 'ready', period, snapshot: reviewSnapshot({ from: period.from, to: period.to }, [], activity, period.to), timezone: 'UTC' }
  const report = currentReview(state)!
  assert.match(reviewContent(state), new RegExp(`Created ${report.metrics.created.events} · Completed ${report.metrics.completed.events} · Human reviews ${report.metrics.review.events} · Agent activity ${report.metrics.agent.events} · Overdue now ${report.overdue.length}`))
  state.prefs = { ...state.prefs, language: 'zh-CN' }
  assert.match(reviewContent(state), /新增 1 · 完成 1 · 人工验收 1 · Agent 活动 1 · 当前逾期 0/)
  for (const data of [{ status: 'loading' as const }, { status: 'error' as const, message: 'fixture' }]) {
    state.review.data = data
    assert.ok(!reviewContent(state).includes('review-summary'))
  }
})
