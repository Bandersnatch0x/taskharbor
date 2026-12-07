import type { Snapshot } from '../core/backup.ts'
import { readSnapshot } from '../core/snapshot.ts'

interface SnapshotReaderOptions {
  closed: () => boolean
  release: (id: string) => Promise<void>
  read: (id: string, offset: number) => Promise<{ chunk: string; next: number }>
  wait: (milliseconds: number) => Promise<void>
  interval: number
}

/** Serializes streamed panel reads and owns transfer cleanup when a view closes or becomes stale. */
export function createSnapshotReader(options: SnapshotReaderOptions) {
  let queue: Promise<unknown> = Promise.resolve()

  return async function snapshotRequest<Value>(
    load: () => Promise<Snapshot<Value>>,
    current: () => boolean = () => true
  ): Promise<Value> {
    if (options.closed()) throw new Error('Panel closed')
    const snapshot = await load()
    if (options.closed()) {
      if ('transfer' in snapshot) await options.release(snapshot.transfer.id)
      throw new Error('Panel closed')
    }
    if ('value' in snapshot) return snapshot.value

    const pending = queue.then(async () => {
      if (options.closed() || !current()) {
        await options.release(snapshot.transfer.id)
        throw new Error('Snapshot superseded by a newer read.')
      }
      return readSnapshot<Value>(snapshot, async (id, offset) => {
        await options.wait(options.interval)
        if (options.closed() || !current()) throw new Error('Snapshot superseded by a newer read.')
        return options.read(id, offset)
      }, options.release)
    })
    queue = pending.catch(() => undefined)
    return pending
  }
}
