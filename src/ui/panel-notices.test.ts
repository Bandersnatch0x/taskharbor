import { assert, test } from 'orca/testing'
import { mock } from 'node:test'
import { panelNotices } from './panel-notices.ts'
import type { UiState } from './state.ts'

function noticeState(): Pick<UiState, 'toast' | 'undoReceipts'> {
  return { toast: null, undoReceipts: [] }
}

test('each token retains its action and scope without extending either expiry after a failure', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = noticeState()
    const notices = panelNotices(state, () => {})
    const first = { token: 'first', count: 1 }
    const second = { token: 'second', count: 2 }
    notices.show('neutral', 'Deleted "{title}".', first, { title: 'Alpha' })
    mock.timers.tick(3000)
    notices.show('neutral', 'Deleted {count} done to-dos.', second, { count: 2 })
    notices.show('danger', 'Failed', first)
    notices.dismiss()
    assert.deepEqual(state.undoReceipts.map(({ tone, expiresAt, ...receipt }) => {
      assert.equal(tone, 'neutral')
      assert.ok(Number.isFinite(expiresAt))
      return receipt
    }), [
      { ...first, text: 'Deleted "{title}".', values: { title: 'Alpha' } },
      { ...second, text: 'Deleted {count} done to-dos.', values: { count: 2 } }
    ])
    mock.timers.tick(6000)
    assert.deepEqual(state.undoReceipts.map(receipt => receipt.token), ['second'])
    mock.timers.tick(3000)
    assert.deepEqual(state.undoReceipts, [])
    notices.stop()
  } finally { mock.timers.reset() }
})

test('closing one undo notice leaves the other token and its original expiry intact', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = noticeState()
    const notices = panelNotices(state, () => {})
    notices.show('neutral', 'Imported {count} to-dos.', { token: 'first', count: 2 }, { count: 2 })
    mock.timers.tick(2000)
    notices.show('neutral', 'Imported {count} to-dos.', { token: 'second', count: 2 }, { count: 2 })
    const second = state.undoReceipts[1]
    notices.dismissUndo('first')
    assert.deepEqual(state.undoReceipts, [second])
    assert.equal(state.toast?.undoToken, 'second')
    mock.timers.tick(7000)
    assert.deepEqual(state.undoReceipts, [second])
    mock.timers.tick(2000)
    assert.deepEqual(state.undoReceipts, [])
    assert.equal(state.toast, null)
    notices.stop()
  } finally { mock.timers.reset() }
})

test('closing the latest undo notice cannot resurface its duplicate toast', () => {
  const state = noticeState()
  const notices = panelNotices(state, () => {})
  notices.show('success', 'Imported', { token: 'imported', count: 2 })
  notices.dismissUndo('imported')
  assert.equal(state.toast, null)
  assert.deepEqual(state.undoReceipts, [])
  notices.stop()
})

test('success and neutral notices expire at four seconds', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = noticeState()
    let renders = 0
    const notices = panelNotices(state, () => renders++)
    for (const tone of ['success', 'neutral'] as const) {
      notices.show(tone, 'Saved')
      const shown = state.toast
      const rendered = renders
      mock.timers.tick(3999)
      assert.equal(state.toast, shown)
      assert.equal(renders, rendered)
      mock.timers.tick(1)
      assert.equal(state.toast, null)
      assert.equal(renders, rendered + 1)
    }
    notices.stop()
  } finally { mock.timers.reset() }
})

test('undo notices retain the exact receipt and translation values for nine seconds', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = noticeState()
    const notices = panelNotices(state, () => {})
    const receipt = { token: 'move-receipt', count: 3 }
    const values = { count: 3, list: '<Inbox>' }
    const before = Date.now()
    notices.show('success', 'Moved {count} to {list}', receipt, values)
    assert.equal(state.toast?.text, 'Moved {count} to {list}')
    assert.equal(state.toast?.undoToken, receipt.token)
    const shown = state.undoReceipts[0]
    assert.ok(shown.expiresAt >= before + 9000 && shown.expiresAt <= Date.now() + 9000)
    assert.deepEqual(shown, { ...receipt, tone: 'success', text: 'Moved {count} to {list}', values, expiresAt: shown.expiresAt })
    assert.equal(state.toast?.values, values)
    mock.timers.tick(8999)
    assert.equal(state.undoReceipts.at(-1)?.token, receipt.token)
    mock.timers.tick(1)
    assert.equal(state.undoReceipts.length, 0)
    notices.stop()
  } finally { mock.timers.reset() }
})

test('errors remain until dismissed even when a receipt is supplied', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = noticeState()
    let renders = 0
    const notices = panelNotices(state, () => renders++)
    for (const receipt of [undefined, { token: 'failed-undo', count: 1 }]) {
      notices.show('danger', 'Could not save: {error}', receipt, { error: 'offline' })
      const shown = state.toast
      const rendered = renders
      mock.timers.tick(60_000)
      assert.equal(state.toast, shown)
      assert.equal(renders, rendered + (receipt ? 1 : 0))
      assert.equal(state.undoReceipts.length, 0)
      notices.dismiss()
      assert.equal(state.toast, null)
    }
    notices.stop()
  } finally { mock.timers.reset() }
})

test('replacement notices get a fresh deadline instead of the previous deadline', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = noticeState()
    const notices = panelNotices(state, () => {})
    notices.show('neutral', 'Copied')
    mock.timers.tick(3000)
    const receipt = { token: 'new-receipt', count: 1 }
    notices.show('success', 'Moved', receipt)
    mock.timers.tick(1000)
    assert.equal(state.undoReceipts.at(-1)?.token, receipt.token)
    mock.timers.tick(7999)
    assert.equal(state.undoReceipts.at(-1)?.token, receipt.token)
    mock.timers.tick(1)
    assert.equal(state.undoReceipts.length, 0)
    notices.stop()
  } finally { mock.timers.reset() }
})

test('a later feedback notice does not steal a still-valid undo receipt', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = noticeState()
    const notices = panelNotices(state, () => {})
    const receipt = { token: 'receipt', count: 1 }
    notices.show('neutral', 'Moved', receipt)
    notices.show('danger', 'Could not refresh')
    assert.equal(state.toast?.text, 'Could not refresh')
    assert.equal(state.undoReceipts.at(-1)?.token, receipt.token)
    notices.dismiss()
    assert.equal(state.toast, null)
    assert.equal(state.undoReceipts.at(-1)?.token, receipt.token)
    mock.timers.tick(9000)
    assert.equal(state.undoReceipts.length, 0)
    notices.stop()
  } finally { mock.timers.reset() }
})

test('dismiss clears immediately and a later notice keeps its whole lifetime', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = noticeState()
    let renders = 0
    const notices = panelNotices(state, () => renders++)
    notices.show('neutral', 'First')
    mock.timers.tick(2000)
    notices.dismiss()
    assert.equal(state.toast, null)
    assert.equal(renders, 2)
    notices.show('neutral', 'Next')
    mock.timers.tick(2000)
    assert.deepEqual(state.toast, { tone: 'neutral', text: 'Next', values: undefined })
    assert.equal(renders, 3)
    mock.timers.tick(2000)
    assert.equal(state.toast, null)
    assert.equal(renders, 4)
    notices.stop()
  } finally { mock.timers.reset() }
})

test('a late cancelled callback cannot remove a replacement with identical text', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const cancellation = mock.method(globalThis, 'clearTimeout', () => {})
  try {
    const state = noticeState()
    let renders = 0
    const notices = panelNotices(state, () => renders++)
    notices.show('neutral', 'Saved')
    mock.timers.tick(1000)
    notices.show('neutral', 'Saved')
    const replacement = state.toast
    cancellation.mock.restore()
    mock.timers.tick(3000)
    assert.equal(state.toast, replacement)
    assert.equal(renders, 2)
    mock.timers.tick(1000)
    assert.equal(state.toast, null)
    assert.equal(renders, 3)
    notices.stop()
  } finally {
    cancellation.mock.restore()
    mock.timers.reset()
  }
})

test('stopping rejects later writes and late callbacks without publishing', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const cancellation = mock.method(globalThis, 'clearTimeout', () => {})
  try {
    for (const tone of ['neutral', 'success', 'danger'] as const) {
      const state = noticeState()
      let renders = 0
      const notices = panelNotices(state, () => renders++)
      notices.show(tone, 'Before disposal', { token: 'before-disposal', count: 1 })
      const shown = state.toast
      notices.stop()
      notices.stop()
      notices.show('danger', 'Late request failure')
      notices.dismiss()
      mock.timers.tick(60_000)
      assert.equal(state.toast, shown)
      assert.equal(renders, 1)
    }
  } finally {
    cancellation.mock.restore()
    mock.timers.reset()
  }
})

test('synchronous replacement during publish keeps the replacement deadline', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const scheduled = mock.method(globalThis, 'setTimeout')
  const cancelled = mock.method(globalThis, 'clearTimeout')
  try {
    const state = noticeState()
    let renders = 0
    const notices = panelNotices(state, () => {
      renders++
      if (renders === 1) notices.show('neutral', 'Replacement')
    })
    notices.show('success', 'Outer', { token: 'outer', count: 1 })
    assert.ok(cancelled.mock.calls.some(call => call.arguments[0] === scheduled.mock.calls[1]?.result))
    assert.equal(state.toast?.text, 'Replacement')
    mock.timers.tick(3999)
    assert.equal(state.toast?.text, 'Replacement')
    mock.timers.tick(1)
    assert.equal(state.toast, null)
    assert.equal(renders, 3)
    mock.timers.tick(5000)
    assert.equal(state.undoReceipts.length, 0)
    assert.equal(renders, 4)
    notices.stop()
  } finally {
    scheduled.mock.restore()
    cancelled.mock.restore()
    mock.timers.reset()
  }
})

test('synchronous disposal during publish cancels the just-created timer', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const scheduled = mock.method(globalThis, 'setTimeout')
  const cancelled = mock.method(globalThis, 'clearTimeout')
  try {
    const state = noticeState()
    let renders = 0
    const notices = panelNotices(state, () => { renders++; notices.stop() })
    notices.show('success', 'Closing panel')
    assert.equal(cancelled.mock.calls.at(-1)?.arguments[0], scheduled.mock.calls[0]?.result)
    const shown = state.toast
    notices.show('neutral', 'Too late')
    notices.dismiss()
    mock.timers.tick(60_000)
    assert.equal(state.toast, shown)
    assert.equal(renders, 1)
  } finally {
    scheduled.mock.restore()
    cancelled.mock.restore()
    mock.timers.reset()
  }
})
