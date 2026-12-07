import { assert, test } from 'orca/testing'
import type { ImportResult } from '../protocol.ts'
import { uploadImport } from './panel-import.ts'

const imported: ImportResult = { count: 1, lists: [] }

test('small imports stay inline and do not allocate a transfer', async () => {
  const requests: string[] = []
  const result = await uploadImport({
    source: 'todo',
    chunkSize: 4,
    closed: () => false,
    direct: async source => { requests.push(`direct:${source}`); return { ok: true, ...imported } },
    begin: async () => { throw new Error('begin should not run') },
    append: async () => { throw new Error('append should not run') },
    submit: async () => { throw new Error('submit should not run') },
    release: async () => { throw new Error('release should not run') },
    progress: async () => { throw new Error('progress should not run') },
  })

  assert.deepEqual(result, { ok: true, ...imported })
  assert.deepEqual(requests, ['direct:todo'])
})

test('large imports append ordered chunks, submit, and release', async () => {
  const offsets: number[] = []
  const progress: number[] = []
  const released: string[] = []
  const result = await uploadImport({
    source: 'abcdef',
    chunkSize: 3,
    closed: () => false,
    direct: async () => { throw new Error('direct should not run') },
    begin: async length => { assert.equal(length, 6); return { ok: true, id: 'upload-1', length: 6 } },
    append: async (id, offset, chunk) => {
      assert.equal(id, 'upload-1')
      offsets.push(offset)
      return { ok: true, received: offset + chunk.length }
    },
    submit: async transferId => { assert.equal(transferId, 'upload-1'); return { ok: true, ...imported } },
    release: async id => { released.push(id) },
    progress: async processed => { progress.push(processed) },
  })

  assert.deepEqual(result, { ok: true, ...imported })
  assert.deepEqual(offsets, [0, 3])
  assert.deepEqual(progress, [0, 3])
  assert.deepEqual(released, ['upload-1'])
})

test('invalid acknowledgements fail visibly and release the upload', async () => {
  const released: string[] = []
  const result = await uploadImport({
    source: 'abcd',
    chunkSize: 2,
    closed: () => false,
    direct: async () => { throw new Error('direct should not run') },
    begin: async () => ({ ok: true, id: 'upload-2', length: 4 }),
    append: async () => ({ ok: true, received: 99 }),
    submit: async () => { throw new Error('submit should not run') },
    release: async id => { released.push(id) },
    progress: async () => {},
  })

  assert.deepEqual(result, { ok: false, error: 'Invalid import acknowledgement. Nothing was submitted.' })
  assert.deepEqual(released, ['upload-2'])
})

test('invalid import preparations never append or attempt to release an unknown transfer', async () => {
  for (const [preparation, expectedReleases] of [
    [null, []],
    [{ ok: true }, []],
    [{ ok: true, id: '', length: 4 }, []],
    [{ ok: true, id: 'upload-wrong-length', length: 3 }, ['upload-wrong-length']],
  ]) {
    let appends = 0
    const releases: string[] = []
    const result = await uploadImport({
      source: 'abcd',
      chunkSize: 2,
      closed: () => false,
      direct: async () => { throw new Error('direct should not run') },
      begin: async () => preparation,
      append: async () => { appends++; return { ok: true, received: 2 } },
      submit: async () => { throw new Error('submit should not run') },
      release: async id => { releases.push(id) },
      progress: async () => {},
    })

    assert.deepEqual(result, { ok: false, error: 'Invalid import preparation response.' })
    assert.equal(appends, 0)
    assert.deepEqual(releases, expectedReleases)
  }
})

test('import preparation failures preserve the worker message', async () => {
  const result = await uploadImport({
    source: 'abcd',
    chunkSize: 2,
    closed: () => false,
    direct: async () => { throw new Error('direct should not run') },
    begin: async () => ({ ok: false, error: 'Import storage unavailable.' }),
    append: async () => { throw new Error('append should not run') },
    submit: async () => { throw new Error('submit should not run') },
    release: async () => { throw new Error('release should not run') },
    progress: async () => {},
  })

  assert.deepEqual(result, { ok: false, error: 'Import storage unavailable.' })
})

test('closing after begin stops reads and releases the upload', async () => {
  let closed = false
  let appends = 0
  const released: string[] = []
  await assert.rejects(() => uploadImport({
    source: 'abcd',
    chunkSize: 2,
    closed: () => closed,
    direct: async () => { throw new Error('direct should not run') },
    begin: async () => ({ ok: true, id: 'upload-3', length: 4 }),
    append: async () => { appends++; return { ok: true, received: 2 } },
    submit: async () => { throw new Error('submit should not run') },
    release: async id => { released.push(id) },
    progress: async () => { closed = true },
  }), /Panel closed/)

  assert.equal(appends, 0)
  assert.deepEqual(released, ['upload-3'])
})

test('release failures remain visible after import submission', async () => {
  await assert.rejects(() => uploadImport({
    source: 'abcd',
    chunkSize: 2,
    closed: () => false,
    direct: async () => { throw new Error('direct should not run') },
    begin: async () => ({ ok: true, id: 'upload-4', length: 4 }),
    append: async (_id, offset, chunk) => ({ ok: true, received: offset + chunk.length }),
    submit: async () => ({ ok: true, ...imported }),
    release: async () => { throw new Error('release failed') },
    progress: async () => {},
  }), /release failed/)
})

test('malformed append outcomes cannot submit and still release the transfer', async () => {
  const released: string[] = []
  let submitted = false
  const result = await uploadImport({
    source: 'abcd',
    chunkSize: 2,
    closed: () => false,
    direct: async () => { throw new Error('direct should not run') },
    begin: async () => ({ ok: true, id: 'upload-5', length: 4 }),
    append: async () => ({ ok: 'yes', received: 2 }),
    submit: async () => { submitted = true; return { ok: true, ...imported } },
    release: async id => { released.push(id) },
    progress: async () => {},
  })

  assert.deepEqual(result, { ok: false, error: 'Invalid import acknowledgement. Nothing was submitted.' })
  assert.equal(submitted, false)
  assert.deepEqual(released, ['upload-5'])
})
