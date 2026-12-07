import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { createWorker } from '../worker.ts'
import { snapshotValue } from './snapshot-fixture.ts'
import type { Activity } from '../core/activity.ts'
import { patchBetween } from '../core/todo-changes.ts'
import type { ReviewSnapshot } from '../core/review.ts'

test('review snapshot reads more than one activity page and stays immutable while tasks change', async () => {
  const history: Activity[] = Array.from({ length: 130 }, (_, index) => ({ id: `event-${index}`, todoId: 'task', at: 100 + index, kind: 'created', actor: 'user', title: 'Recorded title ' + 'x'.repeat(4500), list: 'default' }))
  const host = mockHost({ storage: { todos: [{ id: 'task', text: 'Before', done: false, createdAt: 1 }], activity: history as never } })
  const worker = await mountWorker(createWorker(async () => ({ environments: [] }), { timers: false, now: () => 1000, inbox: { path: '/fixture/inbox', take: async () => undefined, ack: async () => undefined } }), { host })
  try {
    const response = await worker.request('review.snapshot', { from: 100, to: 300 })
    assert.ok(response.ok)
    assert.ok('transfer' in response)
    const original = { id: 'task', text: 'Before', done: false, createdAt: 1 }
    const changed = await worker.request('todo.change', { changes: [patchBetween(original, { ...original, text: 'After' })!] })
    assert.ok(changed.ok)
    const snapshot = await snapshotValue<ReviewSnapshot>(worker, response)
    assert.equal(snapshot.activity.length, 130)
    assert.equal(snapshot.todos[0].text, 'Before')
    assert.equal(snapshot.at, 1000)
    const invalid = await worker.request('review.snapshot', { from: 300, to: 100 })
    assert.equal(invalid.ok, false)
  } finally { await worker.deactivate() }
})
