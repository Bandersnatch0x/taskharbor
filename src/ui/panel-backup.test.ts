import { assert, test } from 'orca/testing'
import { prepareBackupTransfer } from './panel-backup.ts'

test('backup transfer reads sequential chunks and releases its id', async () => {
  const released: string[] = []
  const offsets: number[] = []
  const progress: number[] = []
  const result = await prepareBackupTransfer({
    closed: () => false,
    prepare: async () => ({ ok: true, id: 'backup-1', length: 4 }),
    read: async (id, offset) => {
      assert.equal(id, 'backup-1')
      offsets.push(offset)
      return offset === 0 ? { ok: true, chunk: 'ab', next: 2 } : { ok: true, chunk: 'cd', next: 4 }
    },
    release: async id => { released.push(id) },
    progress: async processed => { progress.push(processed) },
  })

  assert.deepEqual(result, { ok: true, source: 'abcd' })
  assert.deepEqual(offsets, [0, 2])
  assert.deepEqual(progress, [0, 2])
  assert.deepEqual(released, ['backup-1'])
})

test('invalid backup acknowledgements fail visibly and still release the transfer', async () => {
  const released: string[] = []
  const result = await prepareBackupTransfer({
    closed: () => false,
    prepare: async () => ({ ok: true, id: 'backup-2', length: 4 }),
    read: async () => ({ ok: true, chunk: 'ab', next: 3 }),
    release: async id => { released.push(id) },
    progress: async () => {},
  })

  assert.deepEqual(result, { ok: false, error: 'Invalid backup chunk. Prepare the backup again.' })
  assert.deepEqual(released, ['backup-2'])
})

test('invalid preparation responses fail before reading', async () => {
  let reads = 0
  const released: string[] = []
  const result = await prepareBackupTransfer({
    closed: () => false,
    prepare: async () => ({ ok: true, id: 'backup-2b', length: Number.NaN }),
    read: async () => { reads++; return { ok: true, chunk: '{}', next: 2 } },
    release: async id => { released.push(id) },
    progress: async () => {},
  })

  assert.deepEqual(result, { ok: false, error: 'Invalid backup preparation response.' })
  assert.equal(reads, 0)
  assert.deepEqual(released, [])
})

test('invalid chunk shapes fail visibly and still release the transfer', async () => {
  const released: string[] = []
  const result = await prepareBackupTransfer({
    closed: () => false,
    prepare: async () => ({ ok: true, id: 'backup-2c', length: 2 }),
    read: async () => ({ ok: true, chunk: 2, next: 2 }),
    release: async id => { released.push(id) },
    progress: async () => {},
  })

  assert.deepEqual(result, { ok: false, error: 'Invalid backup chunk. Prepare the backup again.' })
  assert.deepEqual(released, ['backup-2c'])
})

test('release failures remain visible after a successful read', async () => {
  await assert.rejects(() => prepareBackupTransfer({
    closed: () => false,
    prepare: async () => ({ ok: true, id: 'backup-2d', length: 2 }),
    read: async () => ({ ok: true, chunk: '{}', next: 2 }),
    release: async () => { throw new Error('release failed') },
    progress: async () => {},
  }), /release failed/)
})

test('closed panels stop a backup read after preparing and still release the transfer', async () => {
  let closed = false
  let reads = 0
  const released: string[] = []
  const result = await prepareBackupTransfer({
    closed: () => closed,
    prepare: async () => ({ ok: true, id: 'backup-3', length: 2 }),
    read: async () => { reads++; return { ok: true, chunk: '{}', next: 2 } },
    release: async id => { released.push(id) },
    progress: async () => { closed = true },
  })

  assert.equal(result, undefined)
  assert.equal(reads, 0)
  assert.deepEqual(released, ['backup-3'])
})
