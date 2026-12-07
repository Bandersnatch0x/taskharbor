import { assert, test } from 'orca/testing'
import { mock } from 'node:test'
import { EMPTY_FORM, initialState } from './state.ts'
import { panelDraft } from './panel-draft.ts'

test('draft writes debounce from the latest change and omit undefined fields', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = initialState()
    const writes: unknown[] = []
    const draft = panelDraft(() => state.draft, async value => { writes.push(value) }, error => { throw error })
    state.draft = { ...EMPTY_FORM, text: 'Earlier' }
    draft.schedule()
    mock.timers.tick(399)
    assert.equal(writes.length, 0)
    state.draft = { ...EMPTY_FORM, text: 'Latest', acceptance: undefined }
    draft.schedule()
    mock.timers.tick(399)
    assert.equal(writes.length, 0)
    mock.timers.tick(1)
    assert.deepEqual(writes, [{ ...EMPTY_FORM, text: 'Latest' }])
    draft.stop()
  } finally { mock.timers.reset() }
})

test('a delayed write is serialized and intermediate drafts coalesce to the latest value', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = initialState()
    const writes: unknown[] = []
    let releaseFirst!: () => void
    const firstWrite = new Promise<void>(resolve => { releaseFirst = resolve })
    let startSecond!: () => void
    const secondStarted = new Promise<void>(resolve => { startSecond = resolve })
    const draft = panelDraft(() => state.draft, async value => {
      writes.push(value)
      if (writes.length === 1) await firstWrite
      else startSecond()
    }, error => { throw error })

    state.draft = { ...EMPTY_FORM, text: 'Older' }
    draft.schedule()
    mock.timers.tick(400)
    assert.equal(writes.length, 1)

    state.draft = { ...EMPTY_FORM, text: 'Intermediate' }
    draft.schedule()
    mock.timers.tick(400)
    state.draft = { ...EMPTY_FORM, text: 'Latest' }
    draft.schedule()
    mock.timers.tick(400)
    assert.equal(writes.length, 1)

    releaseFirst()
    await secondStarted
    assert.deepEqual(writes, [
      { ...EMPTY_FORM, text: 'Older' },
      { ...EMPTY_FORM, text: 'Latest' },
    ])
    draft.stop()
  } finally { mock.timers.reset() }
})

test('stopping cancels the debounce and immediately writes the final draft once', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = initialState()
    const writes: unknown[] = []
    const draft = panelDraft(() => state.draft, async value => { writes.push(value) }, error => { throw error })
    state.draft = { ...EMPTY_FORM, text: 'Flush on close' }
    draft.schedule()
    draft.stop()
    draft.schedule()
    mock.timers.tick(400)
    assert.deepEqual(writes, [{ ...EMPTY_FORM, text: 'Flush on close' }])
  } finally { mock.timers.reset() }
})

test('a failed write is reported and does not block a later draft', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = initialState()
    const errors: unknown[] = []
    const writes: unknown[] = []
    const failure = new Error('Storage unavailable')
    let fail = true
    let reported!: () => void
    const didReport = new Promise<void>(resolve => { reported = resolve })
    const draft = panelDraft(() => state.draft, async value => {
      writes.push(value)
      if (fail) { fail = false; throw failure }
    }, error => { errors.push(error); reported() })

    state.draft = { ...EMPTY_FORM, text: 'First' }
    draft.schedule()
    mock.timers.tick(400)
    await didReport
    assert.deepEqual(errors, [failure])

    state.draft = { ...EMPTY_FORM, text: 'Retry' }
    draft.schedule()
    mock.timers.tick(400)
    assert.equal(writes.length, 2)
    draft.stop()
  } finally { mock.timers.reset() }
})

test('an in-flight failure is reported after stopping the draft writer', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const state = initialState()
    const failure = new Error('Storage unavailable')
    const errors: { error: unknown; closed: boolean }[] = []
    let rejectWrite!: (error: unknown) => void
    let started!: () => void
    let reported!: () => void
    let closed = false
    const writeStarted = new Promise<void>(resolve => { started = resolve })
    const didReport = new Promise<void>(resolve => { reported = resolve })
    const draft = panelDraft(() => state.draft, () => new Promise((_resolve, reject) => {
      rejectWrite = reject
      started()
    }), error => {
      errors.push({ error, closed })
      reported()
    })

    state.draft = { ...EMPTY_FORM, text: 'Pending write' }
    draft.schedule()
    mock.timers.tick(400)
    await writeStarted
    draft.stop()
    closed = true
    rejectWrite(failure)
    await didReport
    assert.deepEqual(errors, [{ error: failure, closed: true }])
  } finally { mock.timers.reset() }
})
