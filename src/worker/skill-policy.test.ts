import { assert, test } from 'orca/testing'
import { reconcile, type LinkFact, type Ownership } from './skill-policy.ts'

const link: LinkFact = { kind: 'missing' }

test('skill policy never takes ownership of an external document', () => {
  assert.deepEqual(reconcile({ kind: 'external', text: 'someone else' }, link, true, 'desired'), { kind: 'leave', warning: true })
  assert.deepEqual(reconcile({ kind: 'external', text: 'desired' }, link, true, 'desired'), { kind: 'leave', warning: false })
  assert.deepEqual(reconcile({ kind: 'external', text: 'someone else' }, link, false, 'desired'), { kind: 'leave', warning: false })
})

test('skill policy publishes, updates, removes and preserves link facts', () => {
  const managed: Ownership = { kind: 'managed', text: 'old' }
  assert.deepEqual(reconcile({ kind: 'absent' }, link, true, 'new'), { kind: 'publish', replace: true, link })
  assert.deepEqual(reconcile(managed, link, true, 'new'), { kind: 'publish', replace: true, link })
  assert.deepEqual(reconcile({ kind: 'managed', text: 'same' }, { kind: 'preserve' }, true, 'same'), { kind: 'publish', replace: false, link: { kind: 'preserve' } })
  assert.deepEqual(reconcile(managed, { kind: 'owned' }, false, 'new'), { kind: 'remove', link: { kind: 'owned' } })
  assert.deepEqual(reconcile({ kind: 'absent' }, { kind: 'blocked', error: new Error('blocked') }, false, 'new'), { kind: 'leave', warning: false })
})
