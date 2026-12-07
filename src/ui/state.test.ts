import { assert, test } from 'orca/testing'
import {
  addList,
  cleanTitle,
  currentList,
  DEFAULT_PREFS,
  EMPTY_FORM,
  fieldsOf,
  formOf,
  parseDraft,
  parsePrefs,
  renameList
} from './state.ts'

test('draft and form projection retain explicit host identity and exclude custom text labels from binding', () => {
  const binding = { kind: 'workspace', hostId: 'ssh:build', projectId: 'p1', projectName: 'web', workspaceId: 'w', workspaceName: 'fix' } as const
  const draft = parseDraft({ text: 'Review', project: 'web', binding })
  const fields = fieldsOf(draft)
  assert.deepEqual(fields.binding, binding)
  const form = formOf({ ...fields, id: 't', createdAt: 12, done: false })
  assert.deepEqual(form.binding, binding)
  assert.deepEqual(fieldsOf({ ...form, text: 'Changed' }).binding, binding)
  assert.equal(fieldsOf(parseDraft({ ...draft, custom: true, customProject: 'web' })).binding, undefined)
})
test('stored drafts cannot select a completion policy but record forms preserve it', () => {
  const draft = parseDraft({ text: 'Review', completionPolicy: 'review_required' })
  assert.equal(draft.completionPolicy, undefined)
  assert.equal(formOf({ id: 'review', text: 'Existing review', createdAt: 1, done: false, completionPolicy: 'review_required' }).completionPolicy, 'review_required')
  assert.equal(formOf({ id: 'legacy', text: 'Legacy task', createdAt: 1, done: false }).completionPolicy, undefined)
})


test('draft and preference boundaries reject invalid containers and normalize fields independently', () => {
  for (const raw of [undefined, null, false, 7, 'a value', []]) {
    assert.deepEqual(parseDraft(raw), EMPTY_FORM)
    assert.deepEqual(parsePrefs(raw), DEFAULT_PREFS)
  }
  const form = parseDraft({ text: 'Resume\nDetails', project: 8, custom: 'true', customProject: 'typed', tags: ['not a string'], priority: 'unlisted', deadline: { kind: 'day', day: '2027-02-29' }, acceptance: 'Verify outcome' })
  assert.deepEqual(form, { ...EMPTY_FORM, text: 'Resume\nDetails', customProject: 'typed', acceptance: 'Verify outcome' })
  const preferences = parsePrefs({ view: 'invalid', sort: 'due', hiddenProjects: ['Plan', null], hiddenPriorities: ['urgent', 'invalid'], tags: ['Audit', 1], due: 'today', list: 'absent' })
  assert.deepEqual(preferences, { ...DEFAULT_PREFS, sort: 'due', hiddenProjects: ['Plan'], hiddenPriorities: ['urgent'], tags: ['Audit'], due: 'today' })
  assert.equal(parsePrefs({ view: 'archived' }).view, 'archived')
  assert.equal(parsePrefs({ due: 'invalid' }).due, 'any')
})

test('list identity migration and naming preserve the default and current selection', () => {
  const old = parsePrefs({ title: '  Existing   ledger  ' })
  assert.deepEqual(old.lists, [{ id: 'default', title: 'Existing ledger' }])
  const restored = parsePrefs({ lists: [{ id: 'planning', title: 'Plan' }, { id: 'planning', title: 'Duplicate' }, { title: 'No identity' }], list: 'planning' })
  assert.deepEqual(restored.lists, [{ id: 'default', title: 'Inbox' }, { id: 'planning', title: 'Plan' }])
  assert.equal(currentList(restored).id, 'planning')
  const added = addList(restored, 'notes', '   ')
  assert.equal(currentList(added).title, 'New list')
  assert.equal(currentList(renameList(added, 'notes', '')).title, 'New list')
  assert.equal(currentList(renameList(added, 'notes', 'Notes')).title, 'Notes')
  assert.equal(cleanTitle(' x '.repeat(50)).length, 39)
  assert.equal(cleanTitle('y'.repeat(41)).length, 40)
  assert.equal(currentList(parsePrefs({ title: 99 })).title, 'Inbox')
})

test('form projection normalizes user fields without supplying record metadata', () => {
  const projected = fieldsOf({ ...EMPTY_FORM, text: ' Title ', custom: true, project: 'Ignored', customProject: ' External label ', tags: '#Audit, audit  Checked', priority: 'low', deadline: { kind: 'day', day: '2027-01-20' } })
  assert.deepEqual(projected, { text: 'Title', project: 'External label', tags: ['Audit', 'Checked'], priority: 'low', due: '2027-01-20' })
})
