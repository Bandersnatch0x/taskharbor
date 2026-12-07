import { assert, test } from 'orca/testing'
import { TRANSFER_CHUNK_UNITS } from '../core/backup.ts'
import { transferBuffers } from './transfers.ts'

test('large Unicode backups round trip through bounded messages with duplicate delivery and one commit', async () => {
  let sequence = 0
  const buffers = transferBuffers<number>(() => 100, () => `transfer-${++sequence}`)
  const source = ('"\\\n\u0000待办😀').repeat(100_000)
  assert.ok(new TextEncoder().encode(source).length > 1024 * 1024)
  const saved = buffers.download(source)
  const incoming = buffers.upload(source.length)
  let received = ''
  for (let offset = 0; offset < source.length; offset += TRANSFER_CHUNK_UNITS) {
    const part = buffers.read(saved.id, offset)
    assert.deepEqual(buffers.read(saved.id, offset), part)
    const input = { id: incoming.id, offset, chunk: part.chunk }
    assert.ok(new TextEncoder().encode(JSON.stringify({ name: 'import.append', input })).length < 64 * 1024)
    buffers.append(incoming.id, offset, part.chunk)
    assert.equal(buffers.append(incoming.id, offset, part.chunk).received, part.next)
    received += part.chunk
  }
  assert.equal(received, source)
  let calls = 0
  const apply = async (text: string) => { assert.equal(text, source); return ++calls }
  assert.deepEqual(await Promise.all([buffers.commit(incoming.id, apply), buffers.commit(incoming.id, apply)]), [1, 1])
  assert.equal(await buffers.commit(incoming.id, apply), 1)
  assert.equal(calls, 1)
})

test('incomplete, reordered and conflicting chunks never reach import, and expired buffers cannot replay', async () => {
  let now = 0
  let sequence = 0
  const buffers = transferBuffers<void>(() => now, () => `transfer-${++sequence}`)
  const incoming = buffers.upload(6)
  const apply = async () => { throw new Error('Must not import') }
  assert.throws(() => buffers.append(incoming.id, 3, 'def'), /Invalid import chunk/)
  buffers.append(incoming.id, 0, 'abc')
  assert.throws(() => buffers.append(incoming.id, 0, 'xyz'), /Conflicting import chunk/)
  assert.throws(() => buffers.append(incoming.id, 3, 'defg'), /Invalid import chunk/)
  assert.throws(() => buffers.commit(incoming.id, apply), /incomplete/)
  now = 600_001
  assert.throws(() => buffers.commit(incoming.id, apply), /expired/)
  assert.throws(() => buffers.read(incoming.id, 0), /expired/)
  const other = transferBuffers<void>(() => now, () => 'fresh')
  assert.throws(() => other.commit(incoming.id, apply), /restarted/)
})

test('buffers have bounded concurrency, explicit release and immutable export snapshots', () => {
  let sequence = 0
  const buffers = transferBuffers<void>(() => 100, () => `transfer-${++sequence}`)
  const first = buffers.download('first snapshot')
  const second = buffers.download('second snapshot')
  for (let index = 0; index < 4; index++) buffers.download(`other snapshot ${index}`)
  assert.throws(() => buffers.upload(1), /existing backup transfer/)
  buffers.release(second.id)
  buffers.upload(1)
  assert.equal(buffers.read(first.id, 0).chunk, 'first snapshot')
  assert.throws(() => buffers.read(first.id, -1), /Invalid backup chunk/)
  assert.throws(() => buffers.upload(Number.NaN), /Invalid import length/)
})
