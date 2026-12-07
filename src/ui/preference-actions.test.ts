import { assert, test } from 'orca/testing'
import { initialState } from './state.ts'
import { taskQuery, visibleTodos } from './task-query.ts'
import { preferenceChange } from './preference-actions.ts'

test('filter choices operate on the selected list and compose without modifying task records', () => {
  const state = initialState()
  state.todos = [
    { id: 'u', text: 'Critical', done: false, createdAt: 1, project: 'docs', priority: 'urgent', tags: ['ship'] },
    { id: 'n', text: 'Unlabelled', done: false, createdAt: 2 },
    { id: 'd', text: 'Finished', done: true, createdAt: 3, project: 'docs' },
    { id: 'foreign', list: 'other', text: 'Private list', done: false, createdAt: 4, project: 'remote' }
  ]
  const before = JSON.stringify(state)
  assert.deepEqual(preferenceChange(state, 'filter-none', 'projects'), { hiddenProjects: ['docs', ''] })
  assert.equal(JSON.stringify(state), before)
  const apply = (action: string, value = '') => {
    const patch = preferenceChange(state, action, value)
    assert.ok(patch)
    state.prefs = { ...state.prefs, ...patch }
    return visibleTodos(state, 0).map(task => task.id)
  }
  assert.deepEqual(apply('filter-project', 'docs'), ['n'])
  assert.deepEqual(apply('filter-all', 'projects'), ['u', 'n'])
  assert.deepEqual(apply('filter-priority', 'urgent'), ['n'])
  assert.deepEqual(apply('filter-all', 'priorities'), ['u', 'n'])
  assert.deepEqual(apply('filter-none', 'priorities'), [])
  assert.deepEqual(apply('filter-all', 'priorities'), ['u', 'n'])
  assert.deepEqual(apply('filter-tag', 'ship'), ['u'])
  assert.deepEqual(apply('filter-tag', 'ship'), ['u', 'n'])
  assert.deepEqual(apply('tag', 'ship'), ['u'])
  assert.deepEqual(apply('tag', 'ship'), ['u', 'n'])
  apply('filter-tags-clear')
  assert.deepEqual(state.prefs.tags, [])
  assert.deepEqual(apply('tab', 'done'), ['d'])
  assert.deepEqual(apply('tab', 'all'), ['u', 'n', 'd'])
  assert.deepEqual(apply('sort', 'newest'), ['n', 'u', 'd'])
  assert.equal(JSON.stringify(state.todos), JSON.stringify(JSON.parse(before).todos))
})

test('unknown menu values never produce preference writes or change unrelated settings', () => {
  const state = initialState()
  for (const action of ['tab', 'sort', 'filter-due', 'filter-priority', 'filter-all', 'filter-none', 'non-action']) {
    for (const value of ['', 'not-a-choice', '__proto__', 'constructor', '<urgent>']) {
      assert.equal(preferenceChange(state, action, value), undefined)
    }
  }
  for (const due of ['any', 'overdue', 'today', 'week', 'none']) {
    assert.deepEqual(preferenceChange(state, 'filter-due', due), { due })
  }
  assert.deepEqual(preferenceChange(state, 'filter-project', ''), { hiddenProjects: [''] })
  assert.deepEqual(state, initialState())
})

test('a displayed case-insensitive task tag can remove its saved filter', () => {
  const state = initialState()
  state.todos = [{ id: 'tagged', text: 'Tagged', done: false, createdAt: 1, tags: ['Focus'] }]
  state.prefs = { ...state.prefs, tags: ['FOCUS'] }
  const choice = taskQuery(state).tags[0]
  assert.equal(choice, 'Focus')
  assert.deepEqual(preferenceChange(state, 'filter-tag', choice), { tags: [] })
  state.prefs = { ...state.prefs, tags: ['Focus', 'other'] }
  assert.deepEqual(preferenceChange(state, 'filter-tag', 'FOCUS'), { tags: ['other'] })
  assert.deepEqual(preferenceChange(state, 'tag', 'focus'), { tags: [] })
})
