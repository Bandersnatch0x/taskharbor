import { assert, test } from 'orca/testing'
import { copyPanelText } from './panel-clipboard.ts'

test('a direct clipboard write succeeds without invoking fallback', async () => {
  let fallbackCalls = 0
  assert.equal(await copyPanelText({ direct: async () => {}, fallback: () => { fallbackCalls++; return false }, closed: () => false }), true)
  assert.equal(fallbackCalls, 0)
})

test('a rejected direct write uses the open-panel fallback result', async () => {
  let fallbackCalls = 0
  assert.equal(await copyPanelText({
    direct: async () => { throw new Error('permission') },
    fallback: () => { fallbackCalls++; return true },
    closed: () => false,
  }), true)
  assert.equal(fallbackCalls, 1)
})

test('a failed fallback remains false', async () => {
  assert.equal(await copyPanelText({
    direct: async () => { throw new Error('permission') },
    fallback: () => false,
    closed: () => false,
  }), false)
})

test('a direct failure after shutdown is rethrown without fallback', async () => {
  let fallbackCalls = 0
  const error = new Error('closed')
  await assert.rejects(copyPanelText({
    direct: async () => { throw error },
    fallback: () => { fallbackCalls++; return true },
    closed: () => true,
  }), error)
  assert.equal(fallbackCalls, 0)
})
