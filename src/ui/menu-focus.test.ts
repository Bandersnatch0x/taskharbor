import { assert, test } from 'orca/testing'
import { menuFocusIndex } from './menu-focus.ts'

test('task-menu navigation wraps, homes and ends within enabled items', () => {
  assert.equal(menuFocusIndex(6, 0, 'ArrowDown'), 1)
  assert.equal(menuFocusIndex(6, 5, 'ArrowDown'), 0)
  assert.equal(menuFocusIndex(6, 0, 'ArrowUp'), 5)
  assert.equal(menuFocusIndex(6, 5, 'ArrowUp'), 4)
  assert.equal(menuFocusIndex(6, 3, 'Home'), 0)
  assert.equal(menuFocusIndex(6, 3, 'End'), 5)
  assert.equal(menuFocusIndex(6, -1, 'ArrowDown'), 0)
  assert.equal(menuFocusIndex(6, -1, 'ArrowUp'), 5)
  assert.equal(menuFocusIndex(0, -1, 'ArrowDown'), undefined)
})
