import { assert, test } from 'orca/testing'
import { listOf, priorityOf, withDone } from './todos.ts'
import type { Todo } from './types.ts'

const task = (extra: Partial<Todo> = {}): Todo => ({
  id: 'task-1', text: 'Prepare release', done: false, createdAt: 10, ...extra
})

test('completion records its actor and reopening invalidates only the finished review turn', () => {
  const linked = task({
    done: true, doneAt: 50, completedBy: 'review',
    agent: {
      terminalId: 'term-1', title: 'Release agent', sentAt: 20, state: 'done',
      started: true, startedAt: 30, settled: true, outcome: 'success', outcomeAt: 40,
      review: { status: 'accepted', at: 40 }
    }
  })

  assert.deepEqual(withDone(task(), true, 50), task({ done: true, doneAt: 50, completedBy: 'manual' }))
  assert.deepEqual(withDone(task(), true, 50, 'auto'), task({ done: true, doneAt: 50, completedBy: 'auto' }))
  assert.deepEqual(withDone(linked, false, 60), task({
    agent: {
      terminalId: 'term-1', title: 'Release agent', sentAt: 20, state: 'done',
      started: true, settled: true, outcome: 'success', outcomeAt: 40
    }
  }))
})

test('task collection defaults and priorities retain their storage-facing meanings', () => {
  assert.equal(listOf(task()), 'default')
  assert.equal(listOf(task({ list: 'work' })), 'work')
  assert.equal(priorityOf(task()), 'none')
  assert.equal(priorityOf(task({ priority: 'urgent' })), 'urgent')
})
