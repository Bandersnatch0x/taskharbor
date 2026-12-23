import { launchSection, composer } from '../../.scratch/react-render/dialog-markup.js'
// Native checks render the production components; browser checks exercise event and focus ownership.
import { assert, test } from 'orca/testing'
import type { Todo } from '../core/types.ts'
import type { OrcaProject } from '../protocol.ts'
import { addUndoPending, DEFAULT_PREFS, EMPTY_FORM, formOf, initialState, removeUndoPending, type UiState } from './state.ts'
import { panelSession } from './panel-session.ts'
import { matchSlash } from '../core/task-text.ts'
import { targetAttention } from './attention.ts'
import { launchLine } from './launch.ts'
import { addDays, dayOf } from '../core/deadline.ts'
import { ageOf, filterPopover, header, isLong, list, listsPopover, loadState, summary, toast } from '../../.scratch/react-render/view-markup.js'
import { formatMenu } from './format-menu.ts'

const NOW = 10 * 24 * 60 * 60_000
const minutes = (n: number) => NOW - n * 60_000
const KINDS = [{ value: 'claude', label: 'Claude Code' }, { value: 'codex', label: 'Codex' }]

function stateOf(patch: Partial<UiState> = {}): UiState {
  return { ...initialState(), todoLoad: { status: 'ready' }, prefsLoad: { status: 'ready' }, ...patch }
}
const count = (html: string, needle: string) => html.split(needle).length - 1

test('免打扰回执显示原因与三种稍后方式，不被误报成已投递', () => {
  const task: Todo = { id: 'quiet-receipt', text: 'Check the quiet-hour reminder', done: false, createdAt: NOW, deadlineAt: NOW, remindBeforeMinutes: 0 }
  const html = summary(stateOf({ todos: [task], remindersOpen: true, reminders: [
    { id: task.id, at: NOW, version: `${NOW}:0`, state: 'quiet' }
  ] }), NOW)
  assert.ok(html.includes('Desktop notification skipped during quiet hours'))
  assert.ok(!html.includes('Desktop notification delivered'))
  for (const label of ['Snooze 5 min', 'Snooze 30 min', 'Snooze until tomorrow', 'View to-do', 'Dismiss']) {
    assert.ok(html.includes(`>${label}</button>`), label)
  }
})

test('task status filters stay visible as count tabs with the current tab pressed', () => {
  const todos: Todo[] = [
    { id: 'queue', text: 'Await reconciliation', done: false, createdAt: 1 },
    { id: 'recorded', text: 'Reconciled', done: true, createdAt: 2 },
    { id: 'stored-open', text: 'Deferred history', done: false, createdAt: 3, archivedAt: 5 },
    { id: 'stored-done', text: 'Closed history', done: true, createdAt: 4, archivedAt: 5 },
    { id: 'other-list', text: 'Outside this list', done: false, createdAt: 6, list: 'other' },
  ]
  const tabs = [
    { view: 'open', label: 'Open', count: 1 }, { view: 'done', label: 'Done', count: 1 },
    { view: 'all', label: 'All', count: 2 }, { view: 'archived', label: 'Archived', count: 2 },
  ] as const
  for (const selected of tabs) {
    const html = summary(stateOf({ todos, prefs: { ...DEFAULT_PREFS, view: selected.view } }), NOW)
    assert.ok(html.includes('class="status-tabs"'))
    assert.ok(!html.includes('data-act="view-toggle"'))
    for (const tab of tabs) {
      assert.ok(control(html, 'tab', tab.view).includes(`aria-pressed="${tab.view === selected.view}"`))
      assert.ok(html.includes(`>${tab.label}<span class="count">${tab.count}</span>`))
    }
  }
})

test('initial reads show loading and retryable diagnostics instead of an empty ledger', () => {
  const loading = loadState(initialState())
  assert.ok(loading.includes('Loading your task ledger'))
  assert.ok(!loading.includes('data-empty-reason="list-empty"'))
  assert.ok(!loading.includes('Could not load'))
  const failed = loadState(stateOf({ todoLoad: { status: 'error', message: 'Snapshot is unavailable.' } }))
  assert.ok(failed.includes('<strong>Task ledger: </strong>'))
  assert.ok(failed.includes('Snapshot is unavailable.'))
  assert.ok(failed.includes('data-act="retry-load"'))
  const failedPrefs = loadState(stateOf({ todoLoad: { status: 'ready' }, prefsLoad: { status: 'error', message: 'Preferences are unavailable.' } }))
  assert.ok(failedPrefs.includes('<strong>Preferences: </strong>'))
  assert.ok(failedPrefs.includes('Preferences are unavailable.'))
  const ready = loadState(stateOf({ todoLoad: { status: 'ready' }, prefsLoad: { status: 'ready' } }))
  assert.equal(ready, '')
  assert.ok(list(stateOf({ todoLoad: { status: 'ready' }, prefsLoad: { status: 'ready' } }), NOW).includes('data-empty-reason="list-empty"'))
})

test('task counts remain unknown until both snapshots are ready in every render environment', () => {
  for (const field of ['todoLoad', 'prefsLoad'] as const) for (const phase of [
    { status: 'loading' as const }, { status: 'error' as const, message: 'Unavailable' }
  ]) {
    const state = stateOf({ [field]: phase })
    assert.ok(!header(state, NOW).includes('0 open'))
    assert.ok(!summary(state, NOW).includes('class="count"'))
    assert.ok(!listsPopover(state).includes('class="count"'))
  }
  assert.ok(header(stateOf(), NOW).includes('0 open'))
  assert.ok(summary(stateOf(), NOW).includes('class="count">0</span>'))
})

test('pending review collects unique actionable turns across lists and shows each card source', () => {
  const first: Todo = { id: 'first-turn', text: 'Reconcile the first ledger', done: false, createdAt: 1,
    completionPolicy: 'review_required', agent: { terminalId: 'term_1', title: 'Agent', sentAt: 7, startedAt: 20,
      state: 'done', outcome: 'success', outcomeAt: 30, settled: true, review: { status: 'pending', at: 30 } } }
  const second = { ...first, id: 'second-turn', text: 'Reconcile the second ledger', list: 'second' }
  const state = stateOf({ screen: 'review-queue', search: 'unmatched', prefs: { ...DEFAULT_PREFS, language: 'en',
    lists: [...DEFAULT_PREFS.lists, { id: 'second', title: 'Second ledger' }], view: 'done', scope: 'current' },
    todos: [first, second, { ...first, id: 'completed-turn', done: true, list: 'second' },
      { ...first, id: 'completed-turn', text: 'Pending turn with an ID shared by a completed task' },
      { ...first, id: 'archived-turn', archivedAt: 32 },
      { ...first, id: 'stale-turn', agent: { ...first.agent!, review: { status: 'pending', at: 29 } } },
      { ...first, id: 'unsettled-turn', agent: { ...first.agent!, settled: false } }] })
  const html = list(state, NOW)
  assert.deepEqual([...html.matchAll(/<li\b[^>]*data-id="([^"]+)"/g)].map(match => match[1]), ['first-turn', 'second-turn'])
  for (const [id, title] of [[first.id, DEFAULT_PREFS.lists[0].title], [second.id, 'Second ledger']]) {
    const card = html.match(new RegExp(`<li\\b[^>]*data-id="${id}"[\\s\\S]*?</li>`))?.[0] ?? ''
    assert.ok(card.includes(`List: ${title}`), card)
    assert.ok(control(card, 'review-accept').includes('data-review-at="30"'))
    assert.ok(control(card, 'review-changes').includes('data-sent-at="7"'))
  }
})

test('Project-only Todo labels show the workspace state once on the card', () => {
  const project: OrcaProject = { hostId: 'local', id: 'notes', name: 'Notes', kind: 'folder', path: '/notes', workspaces: [] }
  const todo: Todo = { id: 'project-only', text: 'Use the Project folder', done: false, createdAt: 1,
    binding: { kind: 'project', hostId: 'local', projectId: project.id, projectName: project.name } }
  const html = list(stateOf({ projects: [project], todos: [todo], prefs: { ...DEFAULT_PREFS, language: 'en', scope: 'all' } }), NOW)
  const card = html.match(/<li\b[^>]*data-id="project-only"[\s\S]*?<\/li>/)?.[0] ?? ''
  const expected = 'Notes · local · No workspace selected'
  assert.equal(count(html, '<h3>' + expected + '</h3>'), 1)
  assert.equal(count(card, expected), 1)
  assert.equal(count(card, 'No workspace selected'), 1)
})

test('flat Todo cards expose only the existing toolbar landmark', () => {
  const todo: Todo = { id: 'flat-landmark', text: 'Keep one card landmark', done: false, createdAt: 1,
    completionPolicy: 'review_required', agent: { terminalId: 'term_1', title: 'Agent', sentAt: 7, startedAt: 20,
      state: 'done', outcome: 'success', outcomeAt: 30, settled: true, review: { status: 'pending', at: 30 } } }
  const views = [
    stateOf({ todos: [todo], prefs: { ...DEFAULT_PREFS, sort: 'manual' } }),
    stateOf({ todos: [todo], screen: 'review-queue' }),
  ]
  for (const state of views) {
    const html = list(state, NOW)
    const card = html.match(/<li\b[^>]*data-id="flat-landmark"[\s\S]*?<\/li>/)?.[0] ?? ''
    assert.ok(card)
    assert.equal(count(card, '<div class="record-heading"'), 1)
    assert.equal(count(card, '<header class="record-toolbar"'), 1)
    assert.equal(count(card, '<header'), 1)
  }
})

test('the pending review toggle leaves the current draft and task scope intact', () => {
  const state = stateOf({ prefs: { ...DEFAULT_PREFS, language: 'en', scope: 'current' } })
  const session = panelSession(state, () => {})
  assert.ok(session.openAdd())
  session.change('add', { text: 'Keep this draft', tags: 'ledger' })
  const draft = { ...state.draft }
  session.close('add')
  const initial = control(header(state, NOW), 'screen', 'review-queue')
  assert.match(initial, /^<button\b.*type="button".*aria-pressed="false"/)
  session.screen('review-queue')
  const active = header(state, NOW)
  assert.ok(control(active, 'screen', 'review-queue').includes('aria-pressed="true"'))
  assert.ok(control(active, 'screen', 'tasks').includes('aria-pressed="false"'))
  assert.ok(active.includes('>Pending review</button>'))
  assert.ok(header({ ...state, prefs: { ...state.prefs, language: 'zh-CN' } }, NOW).includes('>待验收</button>'))
  session.screen('tasks')
  assert.equal(state.prefs.scope, 'current')
  assert.ok(session.openAdd())
  assert.deepEqual(state.draft, draft)
})

test('scope controls expose their selected value and review owns a full-row scope host', () => {
  const defaultState = stateOf({ prefs: { ...DEFAULT_PREFS, scope: 'all' } })
  const taskScope = summary(defaultState, NOW)
  assert.ok(taskScope.includes('aria-label="Workspace scope: All workspaces"'))
  const review = list({ ...defaultState, screen: 'review' }, NOW)
  assert.match(review, /class="review-toolbar"[\s\S]*?<div class="review-scope"[\s\S]*?class="scope-bar/)
})

test('add and edit workspace menus select by host identity rather than a shared project name', () => {
  const projects: OrcaProject[] = ['local', 'ssh:build'].map(hostId => ({
    id: 'shared-project', hostId, name: 'Reconciliation', kind: 'git', path: '/fixtures/reconciliation',
    workspaces: [{ id: 'same-workspace', path: '/fixtures/reconciliation/branch', name: hostId === 'local' ? 'local-ledger' : 'paired-ledger', branch: 'audit', kind: 'worktree', uniqueId: false }],
  }))
  for (const hostId of ['local', 'ssh:build']) {
    const chosen = hostId === 'local' ? 'local-ledger' : 'paired-ledger'
    const excluded = hostId === 'local' ? 'paired-ledger' : 'local-ledger'
    const task: Todo = { id: 'workspace-choice', text: 'Select the correct ledger', done: false, createdAt: 1,
      binding: { kind: 'workspace', hostId, projectId: 'shared-project', projectName: 'Reconciliation', workspaceId: 'same-workspace', workspaceName: chosen } }
    const form = formOf(task)
    for (const scope of ['add', 'edit'] as const) {
      const state = stateOf({ projects, todos: [task], adding: scope === 'add', draft: form,
        row: scope === 'edit' ? { kind: 'edit', id: task.id, before: task, form } : null,
        popover: 'pick-workspace', pickScope: scope })
      const html = composer(state)
      const menu = /<div class="popover picker-popover"[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/label>/.exec(html)?.[1]
      assert.ok(menu, `Missing open ${scope} workspace menu for ${hostId}`)
      assert.ok(menu.includes(chosen) && !menu.includes(excluded), menu)
      assert.ok(menu.includes('role="menuitemradio"') && menu.includes('aria-checked="true"'))
      assert.ok(control(html, 'pick-workspace-toggle').includes('aria-expanded="true"'))
      const closed = composer({ ...state, popover: null })
      assert.ok(closed.includes(chosen) && closed.includes(hostId) && !closed.includes('/fixtures/reconciliation'))
      assert.ok(closed.includes('aria-label="Project: Reconciliation'))
      assert.ok(closed.includes(`aria-label="Workspace: ${chosen}`))
    }
    if (hostId === 'ssh:build') assert.ok(list(stateOf({ projects, todos: [task] }), NOW).includes('Reconciliation / paired-ledger · ssh:build'))
  }
})

test('only the current settled turn offers acceptance, with its rendered link and time', () => {
  const agent = {
    terminalId: 'term_1', environmentId: 'env-1', title: 'Fix', sentAt: 7, started: true, startedAt: 20,
    state: 'done', outcome: 'success', outcomeAt: 30, settled: true, review: { status: 'pending', at: 30 }
  } as const
  const todo: Todo = { id: 'settled-turn', text: 'Review the reconciled balance', done: false, createdAt: 1, completionPolicy: 'review_required', agent }
  const row = (todo: Todo) => list(stateOf({ todos: [todo], row: { kind: 'menu', id: todo.id } }), NOW)
  const ready = row(todo)
  assert.ok(ready.includes('Needs review') && ready.includes('Result: success'))
  assert.ok(ready.includes('agent-review-pending') && ready.includes('agent-result-success'))
  assert.ok(ready.includes('data-act="review-accept"') && ready.includes('data-act="review-changes"'))
  const changes = row({ ...todo, agent: { ...agent, review: { status: 'changes_requested', at: 30 } } })
  assert.ok(changes.includes('Needs changes') && !changes.includes('data-act="review-accept"'))
  assert.ok(changes.includes('agent-review-changes'))
  assert.ok(ready.includes('data-terminal-id="term_1"') && ready.includes('data-environment-id="env-1"'))
  assert.ok(ready.includes('data-sent-at="7"') && ready.includes('data-review-at="30"'))
  assert.ok(!ready.includes('data-act="done"'))
  assert.ok(!ready.includes('acceptance-summary'))
  const criteria = row({ ...todo, acceptance: '- [ ] Check <safe>' })
  assert.match(criteria, /<details class="acceptance-summary">/)
  assert.ok(criteria.includes('Check &lt;safe&gt;') && !criteria.includes('Check <safe>'))
  for (const current of [{ ...agent, outcomeAt: 31 }, { ...agent, settled: false }, { ...agent, outcome: 'failure' as const }]) {
    const html = row({ ...todo, agent: current })
    assert.ok(!html.includes('data-act="review-accept"') && !html.includes('data-act="done"'))
  }
  assert.ok(row({ ...todo, agent: { ...agent, outcome: 'failure' } }).includes('agent-result-failure'))
})

test('review submission stays tied to its round and prevents duplicate decisions while pending', () => {
  const agent = { terminalId: 'term', title: 'Fix', sentAt: 7, started: true, startedAt: 20, state: 'done', outcome: 'success', outcomeAt: 30, settled: true, review: { status: 'pending', at: 30 } } as const
  const todo: Todo = { id: 'review-busy', text: 'Review one result', done: false, createdAt: 1, completionPolicy: 'review_required', agent }
  const pending = list(stateOf({ todos: [todo], reviewSubmitting: [JSON.stringify([todo.id, agent.sentAt, agent.review.at])] }), NOW)
  assert.ok(pending.includes('Submitting review…'))
  const decisions = [...pending.matchAll(/<button\b[^>]*data-act="review-(?:accept|changes)"[^>]*>/g)].map(([button]) => button)
  assert.equal(decisions.length, 2)
  assert.ok(decisions.every(button => /\sdisabled(?:=""|(?=\s|>))/.test(button)))
  const nextRound = list(stateOf({ todos: [{ ...todo, agent: { ...agent, sentAt: 8, outcomeAt: 31, review: { status: 'pending', at: 31 } } }], reviewSubmitting: [JSON.stringify([todo.id, agent.sentAt, agent.review.at])] }), NOW)
  assert.ok(nextRound.includes('data-act="review-accept"') && !nextRound.includes('Submitting review…'))
})

test('an urgent task edits in its own dialog rather than inside the task row', () => {
  const task: Todo = { id: 'dialog-edit', text: 'Inspect the balance\nCheck supporting notes', done: false, createdAt: 1, priority: 'urgent' }
  const state = stateOf({ todos: [task], row: { kind: 'edit', id: task.id, before: task, form: formOf(task) } })
  const editing = composer(state)
  assert.ok(editing.includes('<dialog class="task-dialog composer"') && editing.includes('data-dialog-kind="edit"'))
  assert.ok(!list(state, NOW).includes('data-input="text"'))
  assert.ok(editing.includes('data-input="text" data-scope="edit"'))
  assert.match(control(editing, 'pick-priority-toggle'), /aria-label="Priority: Urgent"/)
  assert.ok(editing.includes('>Save</button>'))

})

test('a row deletion confirmation retains the task identity being confirmed', () => {
  const task: Todo = { id: 'delete-record', text: 'Discard a duplicate entry', done: false, createdAt: 1 }
  const html = list(stateOf({ todos: [task], row: { kind: 'delete', id: task.id, before: task } }), NOW)
  assert.ok(html.includes('Delete this to-do?') && html.includes('Discard a duplicate entry'))
  assert.ok(control(html, 'delete-yes').includes('data-id="delete-record"'))
  control(html, 'row-close')
})

test('workspace navigation requires a listed unique target while an unlisted binding keeps its label', () => {
  const projects: OrcaProject[] = [{ id: 'audit-project', hostId: 'local', name: 'Audit', path: '/fixtures/audit', kind: 'git',
    workspaces: [{ id: 'audit-branch', kind: 'worktree', name: 'Evidence', branch: 'evidence', path: '/fixtures/audit/evidence', uniqueId: true }] }]
  const todo: Todo = { id: 'bound-record', text: 'Verify the evidence', done: false, createdAt: 1,
    binding: { kind: 'workspace', hostId: 'local', projectId: 'audit-project', projectName: 'Audit', workspaceId: 'audit-branch', workspaceName: 'Evidence' } }
  const bound = list(stateOf({ projects, todos: [todo] }), NOW)
  assert.ok(control(bound, 'jump').includes('data-id="bound-record"') && bound.includes('Audit / Evidence'))
  const offline = list(stateOf({ todos: [todo], projects: [] }), NOW)
  assert.ok(offline.includes('Audit / Evidence · local · not listed') && !offline.includes('data-act="jump"'))
})

test('both card decisions retain the same rendered chat identity and round', () => {
  const todo: Todo = { id: 'round', text: 'Review', createdAt: 1, done: false, completionPolicy: 'review_required', agent: {
    sessionId: 'chat', hostId: 'ssh:build', workspaceId: 'workspace', environmentId: 'paired', title: 'Agent <title>',
    sentAt: 10, started: true, startedAt: 20, state: 'done', settled: true, outcome: 'success', outcomeAt: 30, review: { status: 'pending', at: 30 },
  } }
  const html = list(stateOf({ todos: [todo] }), NOW)
  const decisions = html.match(/<button[^>]+data-act="review-(?:accept|changes)"[^>]*>/g) ?? []
  assert.equal(decisions.length, 2)
  for (const button of decisions) {
    for (const attribute of ['data-session-id="chat"', 'data-host-id="ssh:build"', 'data-workspace-id="workspace"',
      'data-environment-id="paired"', 'data-sent-at="10"', 'data-review-at="30"']) assert.ok(button.includes(attribute), button)
    assert.ok(!button.includes('data-terminal-id'))
  }
  assert.ok(html.includes('Agent &lt;title&gt;') && !html.includes('Agent <title>'))
})

test('archival keeps stable workspace navigation while locking task content and deadline', () => {
  const projects: OrcaProject[] = [{ id: 'archive-project', hostId: 'local', name: 'Archive', path: '/fixtures/archive', kind: 'git',
    workspaces: [{ id: 'retained-branch', kind: 'worktree', name: 'Retained', branch: 'retained', path: '/fixtures/archive/retained', uniqueId: true }] }]
  const todo: Todo = { id: 'archive-readonly', text: 'Historical check\n- [ ] Read only', done: false, createdAt: 1, archivedAt: 2, due: dayOf(NOW), binding: {
    kind: 'workspace', hostId: 'local', projectId: 'archive-project', projectName: 'Archive', workspaceId: 'retained-branch', workspaceName: 'Retained',
  } }
  const html = list(stateOf({ projects, todos: [todo], prefs: { ...DEFAULT_PREFS, view: 'archived' } }), NOW)
  assert.ok(control(html, 'jump').includes('data-id="archive-readonly"'))
  assert.ok(html.includes('<span class="meta-item due">'))
  assert.match(html, /<input(?=[^>]*data-act="box")(?=[^>]*\sdisabled(?:=""|(?=[\s>])))[^>]*>/)
  for (const action of ['done', 'edit', 'edit-deadline', 'launch']) assert.ok(!html.includes(`data-act="${action}"`), action)
  assert.ok(!html.includes('draggable="true"'))
})

test('target attention spans hidden lists and history, preserves identity, and does not offer unverified cleanup', () => {
  const binding = { kind: 'workspace' as const, hostId: 'ssh:build', projectId: 'p', projectName: '<Web>', workspaceId: 'gone', workspaceName: 'Old' }
  const removed: Todo = { id: 'removed', text: 'Archived work', done: true, archivedAt: 3, createdAt: 1, list: 'archive', removedTarget: { binding, path: '/old/<path>', at: 2, status: 'pending' } }
  const pending: Todo = { id: 'pending', text: 'Unverified work', done: false, createdAt: 1, binding }
  const state = stateOf({ todos: [removed, pending], targetsOpen: true, prefs: { ...DEFAULT_PREFS, view: 'open', scope: 'current' } })
  const html = targetAttention(state)
  assert.ok(html.includes('Targets need attention (2)') && html.includes('archive · Archived'))
  assert.ok(html.includes('&lt;Web&gt; › Old · ssh:build') && html.includes('/old/&lt;path&gt;'))
  assert.ok(html.includes('Binding kept.') && html.includes('data-act="target-keep" data-id="removed"'))
  assert.ok(!html.includes('data-act="target-delete" data-id="pending"'))
  assert.ok(!targetAttention({ ...state, todos: [{ ...removed, removedTarget: { ...removed.removedTarget!, status: 'kept' } }] }))
})

test('an edit stays visible when its task is filtered out, moved to another list, or deleted', () => {
  const before: Todo = { id: 'captured-edit', text: 'Persisted text', done: false, createdAt: 1 }
  const editing = { kind: 'edit' as const, id: before.id, before, form: { ...formOf(before), text: 'Unsaved draft' } }
  for (const state of [
    stateOf({ todos: [{ ...before, list: 'other' }], row: editing }),
    stateOf({ todos: [], row: editing }),
    stateOf({ todos: [before], search: 'no-match', row: editing }),
    stateOf({ todos: [before], row: editing })
  ]) {
    const html = composer(state)
    assert.ok(html.includes('Unsaved draft'))
    assert.equal(count(html, 'data-input="text" data-scope="edit"'), 1)
    assert.ok(!list(state, NOW).includes('Unsaved draft'))
  }
})


test('new conversations require explicit identity and preview escaped prompt and actual session receipts', () => {
  const task: Todo = { id: 'launch-preview', text: 'Reconcile the statement', done: false, createdAt: 1 }
  const state = stateOf({ todos: [task], launches: [] })
  const action = { kind: 'launch' as const, id: task.id, form: formOf(task), agent: 'codex', busy: false }
  const empty = launchSection(state, action, KINDS)
  assert.ok(empty.includes('Choose Project…'))
  assert.match(empty, /<button(?=[^>]*data-act="launch-preview")(?=[^>]*disabled="")[^>]*>Review launch<\/button>/)
  assert.ok(!empty.includes('send-target') && !empty.includes('running agents'))
  const binding = { kind: 'workspace' as const, hostId: 'ssh:build', projectId: 'p', projectName: 'Web', workspaceId: 'w', workspaceName: 'Fix' }
  const target = { binding, path: '/repo/fix', environment: 'local', worktree: 'identity:verified' }
  const preview = { id: 'operation', todoId: action.id, agent: 'codex', text: '<body>', prompt: 'Prefix\n<body>', target }
  const html = launchSection(state, { ...action, preview }, KINDS)
  assert.ok(html.includes('ssh:build') && html.includes('/repo/fix') && html.includes('Prefix\n&lt;body&gt;'))
  assert.ok(html.includes('Start new session') && !html.includes('<body>'))
  const receipt = { id: preview.id, at: 5, agent: 'codex', target, outcome: { kind: 'structured' as const, handle: 'agent-real', sessionId: 'chat-real' }, promptOutcome: 'journaled' as const, detail: 'Created a chat.' }
  const linked = launchLine(state, { ...task, launch: receipt })
  assert.ok(linked.includes('Chat session: chat-real') && !linked.includes('Terminal handle:'))
})


test('the slash menu lists the matching commands and marks the current one', () => {
  const html = formatMenu(matchSlash('list'), 1)
  assert.equal(count(html, 'class="menu-item slash-item"'), 3)
  assert.ok(html.includes('data-slash="1" role="option" aria-selected="true"'))
  assert.ok(html.includes('Ordered steps') && html.includes('- [ ]'))
  assert.ok(formatMenu([], 0).includes('No matching formats'))
})


function control(html: string, action: string, value?: string): string {
  const found = [...html.matchAll(/<button\b[^>]*>/g)].map(match => match[0]).find(tag =>
    tag.includes(`data-act="${action}"`) && (value === undefined || tag.includes(`data-value="${value}"`)))
  assert.ok(found, `Missing ${action}:${value ?? ''}`)
  return found
}

test('relative ages honor unit boundaries and switch to a calendar date after the preview window', () => {
  const windows: [number, string][] = [[-1, 'now'], [0, 'now'], [1, '1m ago'], [59, '59m ago'], [60, '1h ago'], [1439, '23h ago'], [1440, '1d ago'], [43199, '29d ago']]
  for (const [elapsed, label] of windows) assert.equal(ageOf(minutes(elapsed), NOW, 'en'), label)
  assert.equal(ageOf(minutes(43200), NOW, 'en'), new Date(minutes(43200)).toLocaleDateString('en'))
})

test('navigation reflects derived counts, filter state and editable titles without treating names as markup', () => {
  const tasks: Todo[] = [
    { id: 'waiting', text: 'Awaiting response', done: false, createdAt: NOW, priority: 'urgent' },
    { id: 'late', text: 'Resolve late entry', done: false, createdAt: NOW, due: addDays(dayOf(NOW), -1) },
    { id: 'finished', text: 'Recorded', done: true, createdAt: NOW },
    { id: 'stored', text: 'Historical', done: false, createdAt: NOW, archivedAt: NOW },
  ]
  const state = stateOf({ todos: tasks, prefs: { ...DEFAULT_PREFS, lists: [{ id: 'default', title: 'Research <draft>' }] } })
  const html = header(state, NOW)
  for (const text of ['2 open', '1 urgent', 'Research &lt;draft&gt;']) assert.ok(html.includes(text), text)
  assert.ok(!html.includes('1 overdue'))
  assert.ok(!html.includes('Research <draft>'))
  assert.ok(control(html, 'search-toggle').includes('aria-expanded="false"'))
  assert.ok(control(header({ ...state, searching: true }, NOW), 'search-toggle').includes('aria-label="Close search"'))
  const renamed = header({ ...state, renaming: true }, NOW)
  assert.match(renamed, /<input[^>]*aria-label="List name"[^>]*value="Research &lt;draft&gt;"/)
  assert.ok(control(renamed, 'lists-toggle').includes('title="Lists"'))
  const filtered = header({ ...state, prefs: { ...state.prefs, hiddenPriorities: ['urgent'] } }, NOW)
  assert.ok(control(filtered, 'filter-toggle').includes('data-on="true"'))
  assert.ok(!control(html, 'filter-toggle').includes('data-on="true"'))
  assert.ok(control(html, 'add-toggle').includes('aria-label="New to-do"'))
  assert.ok(control(header({ ...state, adding: true }, NOW), 'add-toggle').includes('aria-label="Close"'))
})

test('list menus derive per-list active counts and freeze destructive confirmations separately', () => {
  const state = stateOf({ prefs: { ...DEFAULT_PREFS, list: 'notes', lists: [...DEFAULT_PREFS.lists, { id: 'notes', title: 'Notes <private>' }] }, todos: [
    { id: 'inbox-open', text: 'Inbox item', done: false, createdAt: 1 },
    { id: 'notes-open', text: 'Notes item', done: false, createdAt: 2, list: 'notes' },
    { id: 'notes-done', text: 'Done item', done: true, createdAt: 3, list: 'notes' },
    { id: 'notes-archived', text: 'Archive item', done: false, createdAt: 4, list: 'notes', archivedAt: 5 },
  ] })
  const menu = listsPopover(state)
  assert.ok(control(menu, 'list-pick', 'notes').includes('aria-checked="true"'))
  assert.ok(control(menu, 'list-pick', 'default').includes('aria-checked="false"'))
  assert.equal(count(menu, 'class="count">1</span>'), 2)
  for (const action of ['list-new', 'title-edit', 'list-delete']) control(menu, action)
  const navigation = header(state, NOW)
  for (const action of ['export-markdown', 'export-json', 'import', 'copy-inbox']) {
    control(navigation, action)
    assert.ok(!menu.includes(`data-act="${action}"`))
  }
  const busy = header({ ...state, transfer: { kind: 'backup', processed: 0, total: 16 } }, NOW)
  assert.ok(control(busy, 'import').includes('disabled'))
  assert.ok(control(busy, 'export-json').includes('disabled'))
  assert.ok(!control(busy, 'export-markdown').includes('disabled'))
  assert.ok(control(header({ ...state, preparedBackup: '{}' }, NOW), 'export-json').includes('disabled'))
  assert.ok(menu.includes('Notes &lt;private&gt;'))
  state.confirmList = { id: 'notes', title: 'Notes <private>', todos: [...state.todos] }
  const confirmation = listsPopover(state)
  assert.ok(confirmation.includes('its 4 to-do(s)'))
  control(confirmation, 'list-delete-yes'); control(confirmation, 'list-delete-no')
  assert.ok(!listsPopover(stateOf()).includes('data-act="list-delete"'))
})

test('filter controls express inclusion, exclusion and case-insensitive tag membership', () => {
  const state = stateOf({ todos: [
    { id: 'design', text: 'Design', done: false, createdAt: 1, project: 'Design', tags: ['Focus', 'UI'] },
    { id: 'none', text: 'Unlabeled', done: false, createdAt: 2 },
  ], prefs: { ...DEFAULT_PREFS, hiddenProjects: ['Design'], hiddenPriorities: ['low'], tags: ['FOCUS'], due: 'week' } })
  const html = filterPopover(state)
  for (const [action, value, checked] of [
    ['filter-project', 'Design', false], ['filter-project', '', true], ['filter-priority', 'low', false],
    ['filter-tag', 'Focus', true], ['filter-tag', 'UI', false], ['filter-due', 'week', true],
  ] as const) {
    const field = [...html.matchAll(/<input\b[^>]*>/g)].map(match => match[0]).find(tag => tag.includes('data-act="' + action + '"') && tag.includes('data-value="' + value + '"'))
    assert.ok(field, 'Missing filter field ' + action + ':' + value)
    assert.equal(/\schecked(?:="")?/.test(field), checked)
  }
  assert.equal(count(html, 'data-act="filter-priority"'), 5)
  assert.equal(count(html, 'data-act="filter-due"'), 5)
  const empty = filterPopover(stateOf({ todos: [] }))
  assert.ok(!empty.includes('data-act="filter-project"') && !empty.includes('data-act="filter-tag"'))
  assert.equal(count(empty, 'data-act="filter-priority"'), 5)
})

test('summary actions use visible completed records and keep archived records out of bulk clearing', () => {
  const todos: Todo[] = [
    { id: 'bulk-open', text: 'Still pending', done: false, createdAt: 1 },
    { id: 'bulk-done', text: 'Ready to clear', done: true, createdAt: 2 },
    { id: 'bulk-archive', text: 'Retained history', done: true, createdAt: 3, archivedAt: 4 },
    { id: 'bulk-other-list', text: 'Outside this bulk scope', done: true, createdAt: 5, list: 'other' },
  ]
  const state = stateOf({ todos, prefs: { ...DEFAULT_PREFS, view: 'all' } })
  control(summary(state, NOW), 'clear-ask'); control(summary(state, NOW), 'archive-done')
  assert.ok(summary({ ...state, confirmClear: true }, NOW).includes('Delete 1 done?'))
  const preview = summary(state, NOW)
  assert.ok(preview.includes('Ready to clear') && !preview.includes('Retained history') && !preview.includes('Outside this bulk scope'))
  assert.ok(!summary({ ...state, search: 'Still pending' }, NOW).includes('data-act="clear-ask"'))
  assert.ok(!summary({ ...state, prefs: { ...state.prefs, view: 'archived' } }, NOW).includes('data-act="clear-ask"'))
  const sorts = summary({ ...state, popover: 'pick-sort', prefs: { ...state.prefs, sort: 'newest' } }, NOW)
  assert.ok(sorts.includes('data-act="pick-sort-toggle"'))
  assert.match(sorts, /role="menuitemradio" aria-checked="true"[^>]*data-act="sort" data-value="newest"/)
  for (const sort of ['newest', 'oldest', 'manual', 'priority', 'due']) assert.ok(sorts.includes('data-act="sort" data-value="' + sort + '"'))
})

test('forms separate title, body and explicit custom project while preserving missing selections', () => {
  const base = stateOf({ adding: true, draft: { ...EMPTY_FORM, text: 'Title <safe>\nBody detail', project: 'No longer listed', custom: true, customProject: 'Typed project', tags: 'Audit' } })
  const html = composer(base)
  assert.match(html, /data-input="task-title"[^>]*value="Title &lt;safe&gt;"/)
  assert.ok(html.includes('Body detail</textarea>') && html.includes('value="Typed project"'))
  assert.ok(html.includes('data-scope="add"') && html.includes('data-act="form-cancel"'))
  const missing = composer({ ...base, draft: { ...base.draft, custom: false } })
  assert.ok(missing.includes('No longer listed'))
  assert.equal(composer(stateOf()), '')
  const blank = composer({ ...base, draft: { ...EMPTY_FORM } })
  assert.match(blank, /<button(?=[^>]*data-act="form-submit")(?=[^>]*disabled="")[^>]*>Add<\/button>/)
})

test('card state controls and escaping hold across active, completed and archived tasks', () => {
  for (const status of ['active', 'completed', 'archived'] as const) {
    const task: Todo = { id: 'unsafe"id', text: 'Review **record**\n<img src=x onerror=bad()>', done: status === 'completed', createdAt: NOW, priority: 'high', ...(status === 'archived' ? { archivedAt: NOW } : {}) }
    const state = stateOf({ todos: [task], prefs: { ...DEFAULT_PREFS, view: status === 'archived' ? 'archived' : 'all' }, row: { kind: 'menu', id: task.id } })
    const html = list(state, NOW)
    assert.ok(html.includes('<strong>record</strong>') && html.includes('&lt;img'))
    assert.ok(!html.includes('<img src=x'))
    assert.ok(html.includes('data-id="unsafe&quot;id"'))
    if (status === 'archived') {
      control(html, 'restore'); control(html, 'delete')
      assert.ok(!html.includes('data-act="done"') && !html.includes('data-act="edit"') && !html.includes('draggable'))
    } else {
      assert.ok(control(html, 'done').includes(status === 'completed' ? 'Reopen' : 'Mark done'))
      for (const action of ['edit', 'move-up', 'move-down', 'archive', 'delete']) control(html, action)
      assert.ok(html.includes('role="menu"') && html.includes('draggable="true"'))
    }
  }
})

test('task cards put the title and completion control before the action row', () => {
  const task: Todo = { id: 'hierarchy', text: 'Review the task\nKeep the body visible\n- [ ] First item\n- [ ] Second item', done: false, createdAt: NOW }
  const html = list(stateOf({ todos: [task] }), NOW)
  const title = html.indexOf('class="md record-content"')
  const done = html.indexOf('data-act="done"')
  const actions = html.indexOf('class="record-toolbar"')
  assert.ok(title >= 0 && done >= 0 && actions >= 0, html)
  assert.ok(title < actions && done < actions)
  assert.ok(html.includes('Keep the body visible'))
  assert.ok(html.includes('data-box="0"') && html.includes('data-box="1"'))
  assert.equal((html.match(/data-box="0"/g) ?? []).length, 1)
})

test('group deadline controls omit zero counts while retaining non-zero filters', () => {
  const binding = { kind: 'workspace' as const, hostId: 'local', projectId: 'p', projectName: 'Project', workspaceId: 'w', workspaceName: 'Workspace' }
  const task: Todo = { id: 'grouped', text: 'Grouped task', done: false, createdAt: 1, due: '1970-01-11', binding }
  const html = list(stateOf({ todos: [task] }), NOW)
  assert.equal((html.match(/data-act="group-due"/g) ?? []).length, 1)
  assert.ok(html.includes('1 due today'))
  assert.ok(!html.includes('0 overdue') && !html.includes('0 due today'))
})

test('metadata combines progress and Agent facts without promoting an idle observation into a completed run', () => {
  const task: Todo = { id: 'metadata', text: 'Checklist\n- [x] Received\n- [ ] Check\n- [ ] Close', done: false, createdAt: NOW,
    tags: ['Audit<external>'], project: 'Text label', due: addDays(dayOf(NOW), 1), origin: 'agent',
    agent: { terminalId: 'metadata-terminal', title: 'Observed <agent>', sentAt: 1, state: 'done' } }
  const html = list(stateOf({ todos: [task] }), NOW)
  for (const label of ['Audit&lt;external&gt;', '1 of 3 done', '1/3', 'Tomorrow', 'from an agent', 'Text label']) assert.ok(html.includes(label), label)
  assert.match(html, /<progress(?=[^>]*value="1")(?=[^>]*max="3")(?=[^>]*aria-label="Checklist progress")[^>]*>/)
  for (const area of ['task-status', 'task-context', 'task-audit']) assert.ok(html.includes(area))
  assert.ok(!html.includes('agent-state-label">finished'))
  const running = list(stateOf({ todos: [{ ...task, agent: { ...task.agent!, state: 'working', started: true } }] }), NOW)
  assert.ok(running.includes('agent-working') && running.includes('agent-state-label">working'))
})

test('folding thresholds and empty messages are explicit across record and filter boundaries', () => {
  for (const [text, expected] of [['x'.repeat(480), false], ['x'.repeat(481), true], [Array(8).fill('line').join('\n'), false], [Array(9).fill('line').join('\n'), true]] as const) assert.equal(isLong(text), expected)
  const task: Todo = { id: 'long', text: 'content '.repeat(90), done: false, createdAt: NOW }
  assert.ok(list(stateOf({ todos: [task] }), NOW).includes('class="md record-content folded"'))
  assert.ok(list(stateOf({ todos: [task], expanded: [task.id] }), NOW).includes('Show less'))
  for (const [state, label] of [
    [stateOf({ todos: [] }), 'Start your task ledger'],
    [stateOf({ todos: [{ ...task, done: true }] }), 'Your queue is clear'],
    [stateOf({ todos: [task], prefs: { ...DEFAULT_PREFS, view: 'done' } }), 'Completed work will appear here'],
    [stateOf({ todos: [task], prefs: { ...DEFAULT_PREFS, view: 'archived' } }), 'No records in the archive'],
    [stateOf({ todos: [task], search: 'absent phrase' }), 'Nothing in this selection'],
  ] as const) assert.ok(list(state, NOW).includes(label), label)
})

test('notifications expose safe text, explicit dismissal and only worker-issued undo', () => {
  const state = stateOf()
  assert.equal(toast(state), '')
  state.toast = { tone: 'danger', text: '<untrusted>' }
  const error = toast(state)
  assert.ok(error.includes('&lt;untrusted&gt;') && error.includes('role="status"'))
  control(error, 'toast-close')
  assert.ok(!error.includes('data-act="undo"'))
  state.toast = { tone: 'danger', text: 'A newer error arrived.' }
  state.undoReceipts = [
    { token: 'conditional-receipt', count: 2, tone: 'neutral', expiresAt: Date.now() + 9000, text: 'Deleted {count} done to-dos.', values: { count: 2 } },
    { token: 'second-receipt', count: 1, tone: 'neutral', expiresAt: Date.now() + 9000, text: 'Deleted "{title}".', values: { title: 'Second' } }
  ]
  state.undoPending = ['other-receipt']
  const feedbackWithUndo = toast(state)
  assert.ok(feedbackWithUndo.includes('A newer error arrived.'))
  assert.ok(!control(feedbackWithUndo, 'undo', 'conditional-receipt').includes('disabled'))
  assert.ok(!control(feedbackWithUndo, 'undo', 'second-receipt').includes('disabled'))
  assert.ok(feedbackWithUndo.includes('>9') && feedbackWithUndo.includes('s</small>'))
  state.undoPending = ['conditional-receipt']
  assert.ok(control(toast(state), 'undo', 'conditional-receipt').includes('disabled'))
  assert.ok(!control(toast(state), 'undo', 'second-receipt').includes('disabled'))
})

test('an undoable import renders its visible message once per token, not once per state owner', () => {
  const state = stateOf()
  const values = { count: 2 }
  state.toast = { tone: 'neutral', text: 'Imported {count} to-dos.', values, undoToken: 'first' }
  state.undoReceipts = [{ token: 'first', count: 2, tone: 'neutral', text: state.toast.text, values, expiresAt: Date.now() + 9000 }]
  const visibleMessages = (html: string) => html.match(/class="grow">Imported 2 to-dos\.<\/span>/g)?.length ?? 0
  assert.equal(visibleMessages(toast(state)), 1)
  state.undoReceipts = [...state.undoReceipts, { ...state.undoReceipts[0], token: 'second' }]
  const stacked = toast(state)
  assert.equal(visibleMessages(stacked), 2)
  assert.equal((stacked.match(/role="status"/g) ?? []).length, 2)
  assert.ok(!stacked.replace(/<[^>]*>/g, '').includes('operation'))
  state.toast = { tone: 'neutral', text: 'Imported {count} to-dos.', values }
  assert.equal(visibleMessages(toast(state)), 3)
})

test('concurrent undo receipts keep separate pending tokens and reject duplicate submits', () => {
  let pending = addUndoPending([], 'first-receipt')
  pending = addUndoPending(pending, 'second-receipt')
  pending = addUndoPending(pending, 'first-receipt')
  assert.deepEqual(pending, ['first-receipt', 'second-receipt'])
  assert.deepEqual(removeUndoPending(pending, 'first-receipt'), ['second-receipt'])
})
