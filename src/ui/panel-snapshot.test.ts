import { assert, test } from 'orca/testing'
import { createSnapshotReader } from './panel-snapshot.ts'

test('snapshot reader returns inline values and releases streamed transfers', async () => {
  const released: string[] = []
  const reads: number[] = []
  const reader = createSnapshotReader({
    closed: () => false,
    interval: 0,
    wait: async () => {},
    release: async id => { released.push(id) },
    read: async (id, offset) => {
      reads.push(offset)
      return { chunk: JSON.stringify({ id }), next: JSON.stringify({ id }).length }
    }
  })

  assert.deepEqual(await reader(async () => ({ value: { ready: true } })), { ready: true })
  assert.deepEqual(await reader(async () => ({ transfer: { id: 't1', length: JSON.stringify({ id: 't1' }).length } })), { id: 't1' })
  assert.deepEqual(reads, [0])
  assert.deepEqual(released, ['t1'])
})

test('a stale queued snapshot releases its transfer before reading chunks', async () => {
  let current = true
  const released: string[] = []
  let reads = 0
  const reader = createSnapshotReader({
    closed: () => false,
    interval: 0,
    wait: async () => {},
    release: async id => { released.push(id) },
    read: async () => { reads++; return { chunk: '{}', next: 2 } }
  })
  let error: unknown
  try {
    const pending = reader(async () => ({ transfer: { id: 'stale', length: 2 } }), () => current)
    current = false
    await pending
  } catch (caught) { error = caught }
  assert.equal((error as Error).message, 'Snapshot superseded by a newer read.')
  assert.equal(reads, 0)
  assert.deepEqual(released, ['stale'])
})
