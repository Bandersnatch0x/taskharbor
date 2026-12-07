import { assert, test } from 'orca/testing'
import { DEFAULT_PREFS, type Prefs } from '../core/prefs.ts'
import { parseTodos } from '../core/todo-decoder.ts'
import type { Todo } from '../core/types.ts'
import type { OrcaProject } from '../protocol.ts'
import { initialState } from './state.ts'
import {
  countsOf, emptyTaskReason, moveTodo, nudgeTodo, projectChoices, taskQuery, toggled, visibleTodos
} from './task-query.ts'

test('empty reasons identify the unavailable projection stage instead of guessing from view labels', () => {
  const state = initialState()
  assert.equal(emptyTaskReason(state), 'list-empty')
  state.todos = [{ id: 'empty-reason', text: 'Prepare statement', done: false, createdAt: 1 }]
  state.prefs.view = 'done'
  assert.equal(emptyTaskReason(state), 'done-empty')
  state.todos[0].done = true
  state.prefs.view = 'open'
  assert.equal(emptyTaskReason(state), 'open-empty')
  state.prefs.view = 'archived'
  assert.equal(emptyTaskReason(state), 'archive-empty')
  state.todos[0].archivedAt = 2
  state.search = 'does not occur'
  assert.equal(visibleTodos(state, 3).length, 0)
  assert.equal(emptyTaskReason(state), 'filtered')
  state.screen = 'calendar'
  state.calendar.undated = false
  assert.equal(emptyTaskReason(state), 'date-empty')
  state.calendar.undated = true
  assert.equal(emptyTaskReason(state), 'undated-empty')
  state.prefs.scope = 'current'
  assert.equal(emptyTaskReason(state), 'workspace-unverified')
  state.screen = 'tasks'
  state.projects = [{ id: 'p', hostId: 'local', name: 'Audit', path: '/audit', kind: 'git', workspaces: [
    { id: 'w', name: 'Main', path: '/audit/main', kind: 'worktree', branch: 'main', uniqueId: true },
  ] }]
  state.focusedWorkspaceId = 'w'
  assert.equal(emptyTaskReason(state), 'scope-empty')
  const before = JSON.stringify(state)
  emptyTaskReason(state)
  assert.equal(JSON.stringify(state), before)
})

type QueryState = {
  todos: Todo[]
  prefs: Prefs
  projects: OrcaProject[]
  focusedWorkspaceId: string | null
  search: string
  screen: 'tasks' | 'calendar' | 'review'
  calendar: { day: string; undated: boolean }
}

const task = (id: string, fields: Partial<Todo> = {}): Todo => ({ id, text: id, done: false, createdAt: 1, ...fields })
const ids = (todos: readonly Todo[]) => todos.map(todo => todo.id)
const today = '2026-03-04'
const now = new Date(`${today}T12:00`).getTime()

function queryState(patch: Partial<QueryState> = {}): QueryState {
  return {
    todos: [], prefs: structuredClone(DEFAULT_PREFS), projects: [], focusedWorkspaceId: null,
    search: '', screen: 'tasks', calendar: { day: today, undated: false }, ...patch
  }
}

test('duplicate IDs stay distinct when project and tag filters select one record', () => {
  const todos = parseTodos([
    task('duplicate', { text: 'first', project: 'A', tags: ['selected'] }),
    task('duplicate', { text: 'second', project: 'B' })
  ])
  assert.equal(todos.length, 2)
  const state = queryState({ todos })
  state.prefs = { ...state.prefs, scope: 'all', sort: 'manual', hiddenProjects: ['A'] }
  assert.deepEqual(visibleTodos(state, 10).map(row => row.text), ['second'])
  state.prefs = { ...state.prefs, hiddenProjects: [], tags: ['selected'] }
  assert.deepEqual(visibleTodos(state, 10).map(row => row.text), ['first'])
})

test('toolbar filters ignore stale choices and only use unbound labels in the active list', () => {
  const state = queryState({ todos: [
    task('local', { tags: ['ReLease'], project: 'Website' }), task('unlabeled'),
    task('other', { list: 'separate', tags: ['gone'], project: 'Elsewhere' })
  ] })
  state.prefs = { ...state.prefs, scope: 'all', sort: 'manual', hiddenProjects: ['Elsewhere'], tags: ['gone'] }
  const before = JSON.stringify(state)
  assert.equal(taskQuery(state).filtered, false)
  assert.deepEqual(ids(visibleTodos(state, 10)), ['local', 'unlabeled'])
  assert.equal(JSON.stringify(state), before)
  state.prefs = { ...state.prefs, tags: ['gone', 'release'] }
  const selected = JSON.stringify(state)
  assert.equal(taskQuery(state).filtered, true)
  assert.deepEqual(ids(visibleTodos(state, 10)), ['local'])
  assert.equal(JSON.stringify(state), selected)
  state.prefs = { ...state.prefs, tags: [], hiddenProjects: [''] }
  const cleared = JSON.stringify(state)
  assert.deepEqual(ids(visibleTodos(state, 10)), ['local'])
  assert.equal(JSON.stringify(state), cleared)
})

test('legacy project labels are listed without treating a binding as a text label', () => {
  const bound = task('bound', { project: 'duplicate label', binding: {
    kind: 'project', hostId: 'local', projectId: 'p', projectName: 'Bound project'
  } })
  assert.deepEqual(projectChoices({
    todos: [task('legacy', { project: 'orca' }), bound], projectLabels: ['infra', 'orca', 'web', 'orca']
  }), ['infra', 'orca', 'web'])
})

test('scope selection distinguishes project, workspace and unbound tasks', () => {
  const project: OrcaProject = {
    id: 'web', hostId: 'local', path: '/web', kind: 'git', name: 'web', workspaces: [
      { id: 'web-main', kind: 'worktree', name: 'main', branch: 'main', path: '/web', uniqueId: true },
      { id: 'web-fix', kind: 'worktree', name: 'fix', branch: 'fix', path: '/web-fix', uniqueId: true }
    ]
  }
  const parent = { kind: 'project', hostId: 'local', projectId: 'web', projectName: 'web' } as const
  const child = { ...parent, kind: 'workspace', workspaceId: 'web-fix', workspaceName: 'fix' } as const
  const todos = [
    task('parent', { binding: parent }), task('child', { binding: child }),
    task('remote', { binding: { ...child, hostId: 'ssh:build' } }), task('label', { project: 'web' })
  ]
  const select = (scope: string, focusedWorkspaceId: string | null = null, projects = [project]) => ids(visibleTodos(
    queryState({ todos, projects, focusedWorkspaceId, prefs: { ...structuredClone(DEFAULT_PREFS), scope } }), now
  ))
  assert.deepEqual(select('["local","web"]'), ['parent', 'child'])
  assert.deepEqual(select('only:["local","web"]'), ['parent'])
  assert.deepEqual(select('["ssh:build","web","web-fix"]'), ['remote'])
  assert.deepEqual(select('unbound'), ['label'])
  assert.deepEqual(select('current'), [])
  assert.deepEqual(select('current', 'web-fix'), ['child'])
  assert.deepEqual(select('current', 'web-fix', []), [])
  assert.deepEqual(select('current', 'web-fix', [{ ...project, workspaces: project.workspaces.map(workspace => ({ ...workspace, uniqueId: false })) }]), [])
})

test('list, status and order projections leave stored task order untouched', () => {
  const records: Todo[] = [
    task('normal', { createdAt: 2 }), task('finished', { done: true, createdAt: 9 }),
    task('urgent', { createdAt: 4, priority: 'urgent' }), task('earlier', { createdAt: 1, due: today }),
    task('archived', { done: true, createdAt: 5, archivedAt: 6 }), task('other', { list: 'other', createdAt: 3 })
  ]
  const original = JSON.stringify(records)
  const cases: [Partial<Prefs>, string[]][] = [
    [{ view: 'open', sort: 'priority' }, ['urgent', 'earlier', 'normal']],
    [{ view: 'all', sort: 'newest' }, ['urgent', 'normal', 'earlier', 'finished']],
    [{ view: 'open', sort: 'oldest' }, ['earlier', 'normal', 'urgent']],
    [{ view: 'all', sort: 'manual' }, ['normal', 'urgent', 'earlier', 'finished']],
    [{ view: 'done' }, ['finished']], [{ view: 'archived' }, ['archived']], [{ list: 'other' }, ['other']]
  ]
  for (const [prefs, expected] of cases) {
    assert.deepEqual(ids(visibleTodos(queryState({ todos: records, prefs: { ...structuredClone(DEFAULT_PREFS), ...prefs } }), now)), expected)
  }
  assert.deepEqual(visibleTodos(queryState({ todos: records, screen: 'review' }), now), [])
  assert.equal(JSON.stringify(records), original)
  assert.deepEqual(countsOf(records, now), { open: 4, done: 1, urgent: 1, overdue: 0, dueSoon: 0, archived: 1 })
})

test('facets, due windows and search intersect within the selected list', () => {
  const records: Todo[] = [
    task('past', { createdAt: 1, project: 'Finance', tags: ['Audit'], due: '2026-03-03' }),
    task('today', { createdAt: 2, project: 'Finance', tags: ['Evidence'], due: today, priority: 'high' }),
    task('next', { createdAt: 3, tags: ['Audit'], due: '2026-03-07' }),
    task('later', { createdAt: 4, due: '2026-04-01' }), task('free', { createdAt: 5 }),
    task('another-list', { list: 'separate', project: 'Finance', tags: ['Audit'] })
  ]
  const cases: [Partial<Prefs>, string, string[]][] = [
    [{ tags: ['AUDIT'] }, '', ['past', 'next']], [{ tags: ['Audit', 'Evidence'] }, '', ['past', 'today', 'next']],
    [{ hiddenProjects: ['Finance'] }, '', ['next', 'later', 'free']], [{ hiddenPriorities: ['none'] }, '', ['today']],
    [{ due: 'overdue' }, '', ['past']], [{ due: 'today' }, '', ['today']], [{ due: 'week' }, '', ['past', 'today', 'next']],
    [{ due: 'none' }, '', ['free']], [{ sort: 'due' }, '', ['past', 'today', 'next', 'later', 'free']],
    [{ tags: ['missing'] }, '', records.slice(0, 5).map(row => row.id)], [{}, '#evidence', ['today']],
    [{ tags: ['Audit'], due: 'week', hiddenProjects: ['Finance'] }, 'NEXT', ['next']], [{}, 'finance', ['past', 'today']]
  ]
  for (const [prefs, search, expected] of cases) {
    assert.deepEqual(ids(visibleTodos(queryState({ todos: records, search, prefs: { ...structuredClone(DEFAULT_PREFS), sort: 'manual', ...prefs } }), now)), expected)
  }
  assert.equal(taskQuery(queryState({ todos: records, prefs: { ...structuredClone(DEFAULT_PREFS), tags: ['missing'] } })).filtered, false)
  assert.equal(taskQuery(queryState({ todos: records, prefs: { ...structuredClone(DEFAULT_PREFS), hiddenProjects: ['Finance'] } })).filtered, true)
  assert.deepEqual(toggled(toggled(['Audit'], 'Focus'), 'Audit'), ['Focus'])
})

test('visible-slot movement preserves hidden rows and all unaffected references', () => {
  const records = Array.from({ length: 7 }, (_, index) => task(`slot-${index}`, { createdAt: index }))
  const shown = records.filter((_row, index) => index % 2 === 0)
  for (const moving of shown) for (const target of shown) for (const edge of ['before', 'after'] as const) {
    const moved = moveTodo(records, shown, moving.id, target.id, edge)
    assert.equal(moved.length, records.length)
    assert.equal(new Set(moved.map(row => row.id)).size, moved.length)
    assert.deepEqual(moved.filter((_row, index) => index % 2 === 1), [records[1], records[3], records[5]])
    moved.forEach((row, index) => { if (!shown.includes(row)) assert.equal(row, records[index]) })
    const visible = moved.filter((_row, index) => index % 2 === 0)
    const unaffected = shown.filter(row => row !== moving)
    assert.deepEqual(visible.filter(row => row !== moving), unaffected)
    visible.filter(row => row !== moving).forEach((row, index) => assert.equal(row, unaffected[index]))
    if (moving !== target) assert.equal(visible.indexOf(moving), visible.indexOf(target) + (edge === 'before' ? -1 : 1))
  }
  assert.deepEqual(ids(moveTodo(records, [...shown].reverse(), 'slot-0', 'slot-6', 'before')), ['slot-0', 'slot-1', 'slot-6', 'slot-3', 'slot-4', 'slot-5', 'slot-2'])
  assert.deepEqual(moveTodo(records, shown, 'missing', 'slot-0', 'before'), records)
  assert.deepEqual(moveTodo(records, [{ ...shown[0], done: true }, shown[1]], shown[0].id, shown[1].id, 'after'), records)
  const stale = { ...shown[0], id: 'stale' }
  const ambiguous = moveTodo(records, [shown[0], stale], shown[0].id, stale.id, 'after')
  assert.equal(ambiguous.length, records.length)
  ambiguous.forEach((row, index) => assert.equal(row, records[index]))
})

test('search normalizes once and never joins separate task fields', () => {
  const state = queryState({ todos: [task('body', { text: 'Token\nNotes' }), task('project', { project: 'Token' }), task('tag', { tags: ['ToKeN'] })] })
  state.prefs = { ...state.prefs, sort: 'manual' }
  for (const search of ['token', ' TOKEN ', '#Token']) {
    state.search = search
    assert.deepEqual(ids(visibleTodos(state, 10)), ['body', 'project', 'tag'])
  }
  for (const search of ['##token', 'bodyproject', 'not present']) {
    state.search = search
    assert.deepEqual(visibleTodos(state, 10), [])
  }
  state.search = ' # '
  assert.equal(visibleTodos(state, 10).length, 3)
  state.search = 'token\nnotes'
  assert.deepEqual(ids(visibleTodos(state, 10)), ['body'])
  state.todos = [task('separate-fields', { text: 'left', project: 'right', tags: ['end'] })]
  for (const search of ['leftright', 'left right', 'rightend', 'right end']) {
    state.search = search
    assert.deepEqual(visibleTodos(state, 10), [])
  }
})

test('keyboard reorder preserves membership, hidden slots and peer order across visibility/status combinations', () => {
  let cases = 0
  for (let completed = 0; completed < 16; completed++) {
    const stored = Array.from({ length: 4 }, (_, index) => task(String(index), { done: Boolean(completed & (1 << index)) }))
    for (let visibility = 0; visibility < 16; visibility++) {
      const shown = stored.filter((_, index) => visibility & (1 << index))
      for (const id of ['0', '1', '2', '3', 'absent']) for (const direction of ['up', 'down'] as const) {
        const actual = nudgeTodo(stored, shown, id, direction)
        assert.deepEqual(actual.map(row => row.id).sort(), ['0', '1', '2', '3'])
        actual.forEach(row => assert.equal(row, stored[Number(row.id)]))
        stored.forEach((row, index) => { if (!shown.includes(row)) assert.equal(actual[index], row) })
        const moving = shown.find(row => row.id === id)
        if (!moving) assert.deepEqual(actual, stored)
        else {
          const peers = shown.filter(row => row.done === moving.done).map(row => row.id)
          const reordered = actual.filter(row => shown.includes(row) && row.done === moving.done).map(row => row.id)
          const rank = peers.indexOf(id)
          const expected = Math.min(peers.length - 1, Math.max(0, rank + (direction === 'up' ? -1 : 1)))
          assert.equal(reordered.indexOf(id), expected)
          assert.deepEqual(actual.filter(row => shown.includes(row) && row.id !== id), shown.filter(row => row.id !== id))
          if (rank === expected) assert.deepEqual(actual, stored)
        }
        cases++
      }
      assert.deepEqual(stored.map(row => row.id), ['0', '1', '2', '3'])
    }
  }
  assert.equal(cases, 2560)
})

test('keyboard movement follows rendered order and stays within the task status group', () => {
  const stored = [task('a'), task('hidden'), task('b'), task('c')]
  const shown = [stored[3], stored[2], stored[0]]
  assert.deepEqual(ids(nudgeTodo(stored, shown, 'a', 'up')), ['c', 'hidden', 'a', 'b'])
  assert.deepEqual(ids(nudgeTodo(stored, shown, 'c', 'down')), ['b', 'hidden', 'c', 'a'])
  assert.deepEqual(nudgeTodo(stored, shown, 'c', 'up'), stored)
  assert.deepEqual(nudgeTodo(stored, shown, 'a', 'down'), stored)
})

test('ambiguous task IDs make reordering a reference-preserving no-op', () => {
  const duplicate = task('same', { text: 'first' })
  const duplicateAgain = task('same', { text: 'second' })
  const target = task('target')
  const records = [duplicate, duplicateAgain, target]

  for (const actual of [
    nudgeTodo(records, records, 'same', 'down'),
    nudgeTodo(records, [duplicate, target], 'same', 'down'),
    nudgeTodo(records, [duplicate, duplicateAgain, target], 'target', 'up')
  ]) {
    assert.equal(actual.length, records.length)
    actual.forEach((row, index) => assert.equal(row, records[index]))
  }
})
