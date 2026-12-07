import { assert, test } from 'orca/testing'
import type { JsonValue, StorageApi } from 'orca'
import { collections } from './collections.ts'
import { durableWrites, WRITE_JOURNAL_KEY } from './writes.ts'

function limitedStore(initial: Record<string, JsonValue> = {}) {
  const data = new Map(Object.entries(initial))
  let failSet = (_key: string, _value: JsonValue) => false
  const storage: StorageApi = {
    get: async key => data.get(key) ?? null,
    set: async (key, value) => {
      if (failSet(key, value)) throw new Error('Injected storage failure')
      assert.ok(new TextEncoder().encode(JSON.stringify(value)).length <= 256 * 1024, `Single key too large: ${key}`)
      const next = new Map(data).set(key, value)
      const total = [...next.values()].reduce<number>((size, item) => size + new TextEncoder().encode(JSON.stringify(item)).length, 0)
      if (total > 5 * 1024 * 1024) throw new Error('Plugin storage quota exceeded')
      data.set(key, structuredClone(value))
    },
    delete: async key => { data.delete(key) }, keys: async () => [...data.keys()], onDidChange: () => ({ dispose() {} })
  }
  return { data, storage, fail: (predicate: typeof failSet) => { failSet = predicate } }
}

test('large Unicode collections preserve legacy reads and survive fresh readers and later edits within host limits', async () => {
  const { data, storage } = limitedStore({ todos: [{ id: 'legacy' }], 'unrelated:key': 'preserve' })
  const writes = durableWrites(storage, () => {})
  const large = [{ id: 'large', text: '待办😀\n'.repeat(60_000) }]
  assert.deepEqual(await writes.read('todos'), [{ id: 'legacy' }])
  await writes.write({ todos: large, activity: [{ id: 'event', text: '观察'.repeat(70_000) }] })
  assert.ok(!Array.isArray(data.get('todos')))
  const index = data.get('todos') as Record<string, JsonValue>
  assert.equal(index.format, 'taskharbor.collection')
  data.set('todos', { ...index, format: 'simple-todo.collection' })
  assert.deepEqual(await collections(storage).read('todos'), large)
  const oldParts = [...data.keys()].filter(key => key.startsWith('collection:todos:'))
  assert.deepEqual(await collections(storage).read('todos'), large)
  const edited = [{ ...large[0], text: large[0].text + 'later change' }]
  await durableWrites(storage, () => {}).write({ todos: edited })
  assert.deepEqual(await collections(storage).read('todos'), edited)
  assert.ok(oldParts.every(key => !data.has(key)))
  assert.equal(data.get('unrelated:key'), 'preserve')
  await writes.write({ todos: [] })
  assert.deepEqual(data.get('todos'), [])
  assert.ok([...data.keys()].every(key => !key.startsWith('collection:todos:')))
})

test('interrupted chunk staging and exhausted total quota never replace the committed index', async () => {
  const { data, storage, fail } = limitedStore({ todos: [{ id: 'original' }] })
  const writes = durableWrites(storage, () => {})
  fail(key => key.startsWith('collection:todos:') && key.endsWith(':2'))
  await assert.rejects(() => writes.write({ todos: ['x'.repeat(400_000)] }), /Injected/)
  assert.deepEqual(await writes.read('todos'), [{ id: 'original' }])
  fail(() => false)
  await writes.recover()
  assert.deepEqual([...data.keys()], ['todos'])
  await writes.write({ todos: ['x'.repeat(2_700_000)] })
  const before = structuredClone(data.get('todos'))
  await assert.rejects(() => writes.write({ todos: ['y'.repeat(2_700_000)] }), /quota exceeded/)
  assert.deepEqual(data.get('todos'), before)
  await writes.recover()
  assert.deepEqual(await writes.read('todos'), ['x'.repeat(2_700_000)])
})

test('failed rollback retains both revisions until restart restores the old collection and removes only unused chunks', async () => {
  const { data, storage, fail } = limitedStore({ activity: [] })
  const writes = durableWrites(storage, () => {})
  const old = ['a'.repeat(400_000)]
  await writes.write({ todos: old })
  const before = structuredClone(data.get('todos'))
  fail((key, value) => key === 'activity' || (key === 'todos' && JSON.stringify(value) === JSON.stringify(before)))
  await assert.rejects(() => writes.write({ todos: ['b'.repeat(400_000)], activity: [{ id: 'event' }] }), /recovery failed/)
  assert.ok(data.has(WRITE_JOURNAL_KEY))
  fail(() => false)
  await durableWrites(storage, () => {}).recover()
  assert.deepEqual(await collections(storage).read('todos'), old)
  assert.deepEqual(data.get('activity'), [])
  assert.ok(!data.has(WRITE_JOURNAL_KEY))
  const kept = [...data.keys()].filter(key => key.startsWith('collection:todos:'))
  assert.equal(kept.length, Math.ceil(JSON.stringify(old).length / (32 * 1024)))
})

test('missing chunks and malformed indices fail visibly and do not replace task history with an empty array', async () => {
  const { data, storage } = limitedStore()
  const writes = durableWrites(storage, () => {})
  await writes.write({ todos: ['x'.repeat(400_000)] })
  const index = structuredClone(data.get('todos'))
  const part = [...data.keys()].find(key => key.startsWith('collection:todos:'))!
  data.delete(part)
  await assert.rejects(() => writes.read('todos'), /missing or invalid chunk/)
  await assert.rejects(() => writes.write({ todos: [] }), /missing or invalid chunk/)
  assert.deepEqual(data.get('todos'), index)
  data.set('todos', { format: 'simple-todo.collection', revision: '../invalid', chunks: 1, units: 1 })
  await assert.rejects(() => writes.recover(), /Invalid collection index/)
})
