import { assert, type TestWorker } from 'orca/testing'
import type { Snapshot } from '../core/backup.ts'
import { readSnapshot } from '../core/snapshot.ts'

export async function snapshotValue<Value>(worker: TestWorker, snapshot: Snapshot<Value>): Promise<Value> {
  return readSnapshot(snapshot, async (id, offset) => {
    const part = await worker.request('backup.read', { id, offset })
    assert.ok(part.ok)
    return part
  }, async id => { assert.ok((await worker.request('transfer.release', { id })).ok) })
}

export async function readTodos(worker: TestWorker) {
  return snapshotValue(worker, await worker.request('todo.snapshot'))
}
