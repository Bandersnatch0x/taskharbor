import { assert, test } from 'orca/testing'
import type { Todo } from '../core/types.ts'
import { DEFAULT_SETTINGS, parseSettings, promptOf, type Settings } from './settings.ts'

const defaults: Settings = { promptPrefix: '', autoComplete: false, archiveAfterDays: 14, dueReminders: true, agentSkill: false }

test('settings start with stable defaults', () => {
  assert.deepEqual(DEFAULT_SETTINGS, defaults)
  assert.deepEqual(parseSettings({}), defaults)
})

test('autoComplete accepts only boolean values', () => {
  for (const [value, expected] of [[true, true], [false, false], [1, false], ['true', false]] as const) {
    const source = Object.freeze({ autoComplete: value })
    assert.deepEqual(parseSettings(source), { ...defaults, autoComplete: expected })
    assert.deepEqual(source, { autoComplete: value })
  }
})

test('dueReminders defaults on and changes only for a boolean', () => {
  for (const [value, expected] of [[false, false], [true, true], [0, true], [null, true]] as const) {
    const source = Object.freeze({ dueReminders: value })
    assert.deepEqual(parseSettings(source), { ...defaults, dueReminders: expected })
    assert.deepEqual(source, { dueReminders: value })
  }
})

test('agentSkill defaults off and requires an explicit boolean true', () => {
  for (const [value, expected] of [[false, false], [true, true], ['false', false], ['true', false], [1, false], [null, false], [undefined, false]] as const) {
    const source = Object.freeze({ agentSkill: value })
    assert.deepEqual(parseSettings(source), { ...defaults, agentSkill: expected })
    assert.deepEqual(source, { agentSkill: value })
  }
})

test('promptPrefix preserves strings and ignores non-string values', () => {
  assert.deepEqual(parseSettings({ promptPrefix: '  Audit batch  ' }), { ...defaults, promptPrefix: '  Audit batch  ' })
  assert.deepEqual(parseSettings({ promptPrefix: 17 }), defaults)
})

test('archive age accepts finite nonnegative days, floors fractions, and otherwise uses the default', () => {
  for (const [input, expected] of [[0, 0], [0.9, 0], [8.8, 8], [3650, 3650]]) {
    assert.deepEqual(parseSettings({ archiveAfterDays: input }), { ...defaults, archiveAfterDays: expected })
  }
  for (const input of [-0.5, Number.NaN, Infinity, -Infinity, '28', null, undefined, {}]) {
    assert.deepEqual(parseSettings({ archiveAfterDays: input }), defaults)
  }
})

test('prompt sections trim optional boundaries while preserving the complete task body', () => {
  const cases: { task: Pick<Todo, 'text' | 'acceptance'>; prefix: string; expected: string }[] = [
    { task: { text: '' }, prefix: '', expected: '' },
    { task: { text: '  Count notes\nretain this spacing  ' }, prefix: '  ', expected: '  Count notes\nretain this spacing  ' },
    { task: { text: 'Inspect totals' }, prefix: '  Audit batch\n ', expected: 'Audit batch\n\nInspect totals' },
    { task: { text: 'Inspect totals', acceptance: ' \n ' }, prefix: '', expected: 'Inspect totals' },
    { task: { text: 'Inspect totals', acceptance: ' - [ ] Match cents ' }, prefix: '', expected: 'Inspect totals\n\n## 验收条件\n- [ ] Match cents' },
    { task: { text: '', acceptance: ' Check rounding ' }, prefix: ' Review ledger ', expected: 'Review ledger\n\n\n\n## 验收条件\nCheck rounding' },
  ]
  for (const { task, prefix, expected } of cases) {
    const before = structuredClone(task)
    const settings = Object.freeze({ ...defaults, promptPrefix: prefix })
    assert.equal(promptOf(Object.freeze(task), settings), expected)
    assert.deepEqual(task, before)
    assert.equal(settings.promptPrefix, prefix)
  }
})
