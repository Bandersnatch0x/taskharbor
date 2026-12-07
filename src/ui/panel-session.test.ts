import { assert, test } from 'orca/testing'
import { initialState } from './state.ts'
import { panelSession } from './panel-session.ts'
import type { Todo } from '../core/types.ts'

const task: Todo = { id: 'session-task', text: 'Record opening identity', done: false, createdAt: 11 }

test('editor save receipts close only the same opening and unchanged version', () => {
  const state = initialState()
  let writes = 0
  const editor = panelSession(state, () => writes++)
  assert.ok(editor.openAdd())
  editor.change('add', { text: 'First submission' })
  const first = editor.beginSave('add')!
  assert.equal(editor.beginSave('add'), undefined)
  assert.equal(editor.close('add'), false)
  editor.change('add', { text: 'Typed while saving', tags: 'keep' })
  first.finish(true)
  assert.equal(state.adding, true)
  assert.equal(state.draft.text, 'Typed while saving')
  assert.deepEqual(state.savingForms, [])
  const retry = editor.beginSave('add')!
  retry.finish(false)
  assert.equal(state.draft.tags, 'keep')
  const final = editor.beginSave('add')!
  final.finish(true)
  assert.equal(state.adding, false)
  assert.equal(state.draft.text, '')
  const savedWrites = writes
  final.finish(true)
  assert.equal(writes, savedWrites)
})

test('edit receipts retain the exact observed task and never close another editor', () => {
  const state = initialState()
  const editor = panelSession(state, () => {})
  assert.ok(editor.openEdit(task))
  const before = state.row
  assert.ok(!editor.openAdd())
  assert.ok(!editor.openEdit({ ...task, id: 'another' }))
  const saving = editor.beginSave('edit')!
  assert.ok(state.row?.kind === 'edit')
  assert.equal(state.row.before, task)
  state.row = null
  assert.ok(editor.openEdit({ ...task, text: 'New opening' }))
  saving.finish(true)
  assert.equal(editor.form('edit')?.text, 'New opening')
  assert.ok(before !== state.row)
})

test('startup draft delivery cannot overwrite edits to non-title fields', () => {
  const state = initialState()
  const editor = panelSession(state, () => {})
  const initial = editor.draftVersion()
  editor.change('add', { tags: 'offline', acceptance: 'Keep criteria' })
  assert.equal(editor.restoreDraft(initial, { ...state.draft, text: 'Late storage response' }), false)
  assert.equal(state.draft.text, '')
  assert.equal(state.draft.tags, 'offline')
})

test('menu and center ownership enforces mutual exclusion in both directions', () => {
  const state = initialState()
  const editor = panelSession(state, () => {})
  state.row = { kind: 'menu', id: task.id }
  assert.ok(editor.center('activity'))
  assert.equal(state.row, null)
  editor.menu('filter')
  assert.equal(state.activityOpen, false)
  assert.equal(state.popover, 'filter')
  editor.center('reminders')
  assert.equal(state.popover, null)
  editor.center('activity')
  assert.equal(state.remindersOpen, false)
  assert.equal(state.activityOpen, true)
  editor.center('activity')
  assert.equal(state.activityOpen, false)
})

test('rename owns its typed value and observed list independently of DOM blur', () => {
  const state = initialState()
  const editor = panelSession(state, () => {})
  editor.startRename()
  const previous = state.prefs.lists[0]
  editor.renameValue('An unsaved name')
  state.prefs = { ...state.prefs, lists: [{ ...previous, title: 'External change' }] }
  assert.deepEqual(editor.finishRename(true), { id: previous.id, before: previous.title, value: 'An unsaved name' })
  assert.equal(editor.finishRename(true), undefined)
  editor.startRename()
  editor.renameValue('Discard this')
  assert.equal(editor.finishRename(false), undefined)
  assert.equal(state.renaming, false)
})

test('closing search clears its filter; calendar draft initialization never replaces an existing draft', () => {
  const state = initialState()
  const editor = panelSession(state, () => {})
  editor.screen('review')
  editor.search(true)
  assert.equal(state.screen, 'tasks')
  state.search = 'invoice'
  editor.search(false)
  assert.equal(state.search, '')
  editor.screen('calendar')
  editor.calendarDay('2027-01-12')
  editor.openAdd()
  assert.deepEqual(state.draft.deadline, { kind: 'day', day: '2027-01-12' })
  editor.close('add')
  editor.calendarDay('2027-01-20')
  editor.openAdd()
  assert.deepEqual(state.draft.deadline, { kind: 'day', day: '2027-01-12' })
})

test('stopped sessions ignore late receipts, draft responses and input', () => {
  const state = initialState()
  let writes = 0
  const editor = panelSession(state, () => writes++)
  editor.openAdd()
  editor.change('add', { text: 'Keep stopped snapshot' })
  const save = editor.beginSave('add')!
  const before = JSON.stringify(state)
  editor.stop()
  save.finish(true)
  editor.change('add', { text: 'No change' })
  assert.equal(editor.restoreDraft(editor.draftVersion(), { ...state.draft, text: 'Late' }), false)
  assert.equal(editor.openEdit(task), false)
  assert.equal(JSON.stringify(state), before)
  assert.equal(writes, 1)
})

test('archived task editing is limited to explicit target repair, not ordinary card editing', () => {
  const state = initialState()
  const session = panelSession(state, () => {})
  const archived = { ...task, archivedAt: 20 }
  assert.equal(session.openEdit(archived), false)
  assert.equal(session.openEdit(archived, 'repair-target'), true)
  assert.equal(session.form('edit')?.id, task.id)
})
