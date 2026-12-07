import { assert, test } from 'orca/testing'
import { parseTodos } from './todo-decoder.ts'
import { exportJson, importFile } from './transfer.ts'

const legacy = { id: 'old', text: '人工记录', done: false, createdAt: 1, project: 'web', due: '2026-11-18' }
const workspace = {
  kind: 'workspace', hostId: 'local', projectId: 'p1', projectName: 'web',
  workspaceId: 'p1::/srv/web', workspaceName: 'main'
} as const

test('storage and JSON backup preserve two same-named workspaces on different hosts alongside old to-dos', () => {
  const items = [legacy, { id: 'plain', text: '无绑定', done: false, createdAt: 2 },
    { ...legacy, id: 'local', binding: workspace },
    { ...legacy, id: 'remote', binding: { ...workspace, hostId: 'ssh:build' } },
    { ...legacy, id: 'project', binding: { kind: 'project', hostId: 'local', projectId: 'p1', projectName: 'web' } }]
  const stored = parseTodos(JSON.parse(JSON.stringify(items)))
  assert.deepEqual(stored, items)
  const backup = exportJson(stored, [], 3)
  const imported = importFile(backup, [], [], 'default', () => 'unused', 4, '2026-11-18')
  assert.deepEqual(imported.todos, items)
})

test('invalid references preserve the old task without guessing a project or local host', () => {
  for (const binding of [null, 'web', { ...workspace, hostId: null }, { ...workspace, hostId: '  ' },
    { ...workspace, projectId: '' }, { ...workspace, workspaceId: '' }, { ...workspace, kind: 'worktree' },
    { ...workspace, hostId: undefined, environmentId: 'local' }]) {
    assert.deepEqual(parseTodos([{ ...legacy, binding }]), [legacy])
  }
})
