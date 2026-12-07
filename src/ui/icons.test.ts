import { assert, test } from 'orca/testing'
import { drawings, icon } from './icons.ts'

test('every shipped glyph is decorative and cannot become a keyboard stop', () => {
  assert.equal(Object.keys(drawings).length, 30)
  for (const path of Object.values(drawings)) {
    assert.ok(path.startsWith('<') && path.endsWith('/>'))
    assert.ok(!path.includes('<script') && !path.includes('onload='))
  }
  assert.ok(icon('plus').includes('aria-hidden="true" focusable="false"'))
  assert.ok(icon('plus').includes('viewBox="0 0 24 24"'))
  assert.ok(icon('plus').includes('stroke="currentColor"'))
})

test('icon classes preserve styling and escape attribute delimiters', () => {
  const markup = icon('plus', 'lead" onload="alert(1)')
  assert.ok(markup.includes('class="icon lead&quot; onload=&quot;alert(1)"'))
  assert.ok(!markup.includes(' onload="'))
  assert.ok(icon('plus').includes('class="icon '))
})
