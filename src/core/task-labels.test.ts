import { assert, test } from 'orca/testing'
import { taskLabels } from './task-labels.ts'
import type { Todo } from './types.ts'

test('one label catalog preserves project identities and first-occurrence tag spelling', () => {
  const tasks: Todo[] = [
    { id: '1', text: '', createdAt: 1, done: false, project: 'Ship', tags: ['Ship', 'ship', 'beta'] },
    { id: '2', text: '', createdAt: 2, done: true, project: 'ship', tags: ['BETA', 'alpha'] },
    { id: '3', text: '', createdAt: 3, done: false, project: '', tags: ['ALPHA'] },
    { id: '4', text: '', createdAt: 4, done: false }
  ]
  const before = JSON.stringify(tasks)
  const labels = taskLabels(tasks)
  assert.equal(labels.projects.length, 3)
  assert.ok(labels.projects.some(facet => facet.key === 'Ship') && labels.projects.some(facet => facet.key === 'ship'))
  assert.equal(labels.projects.at(-1)?.key, '')
  assert.deepEqual(labels.tags.map(facet => facet.label), ['alpha', 'beta', 'Ship'])
  assert.deepEqual(labels.tags.map(facet => [...facet.tasks].map(row => row.id)), [['2', '3'], ['1', '2'], ['1']])
  assert.deepEqual([...labels.projects[2].tasks].map(row => row.id), ['3', '4'])
  assert.deepEqual(taskLabels([...tasks].reverse()).tags.map(facet => facet.label), ['ALPHA', 'BETA', 'Ship'])
  assert.deepEqual(taskLabels([]), { projects: [], tags: [] })
  labels.projects[0].tasks.add(tasks[3])
  assert.equal(JSON.stringify(tasks), before)
  assert.ok(!taskLabels(tasks).projects[0].tasks.has(tasks[3]))
})
