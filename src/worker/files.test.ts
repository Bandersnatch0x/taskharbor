import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assert, test } from 'orca/testing'
import { inboxFileAt } from './files.ts'

const newHome = (): Promise<string> => mkdtemp(join(tmpdir(), 'taskharbor-'))

test('claimed and fresh inbox batches survive reopening and can only be acknowledged by their own receipt', async () => {
  const home = await newHome()
  const path = join(home, 'inbox.md')
  try {
    await writeFile(`${path}.taken`, 'previous unacknowledged batch', 'utf8')
    await writeFile(path, 'new arrival', 'utf8')
    const pending = await inboxFileAt(path).take()
    assert.ok(pending)
    assert.equal(pending.text, 'previous unacknowledged batch')
    assert.deepEqual(await inboxFileAt(path).take(), pending)
    assert.equal(await readFile(path, 'utf8'), 'new arrival')
    await assert.rejects(() => inboxFileAt(path).ack('another-batch'), /receipt changed/)
    assert.deepEqual(await inboxFileAt(path).take(), pending)
    await inboxFileAt(path).ack(pending.id)
    const arrived = await inboxFileAt(path).take()
    assert.ok(arrived)
    assert.equal(arrived.text, 'new arrival')
    assert.notEqual(arrived.id, pending.id)
    await assert.rejects(() => inboxFileAt(path).ack(pending.id), /receipt changed/)
    assert.deepEqual(await inboxFileAt(path).take(), arrived)
    await inboxFileAt(path).ack(arrived.id)
    assert.equal(await inboxFileAt(path).take(), undefined)
  } finally { await rm(home, { recursive: true, force: true }) }
})
