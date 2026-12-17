import { assert, test } from 'orca/testing'
import { parseQuickEntry, quickDeadlinePast } from './quick-entry.ts'
import { initialState } from './state.ts'
import { panelSession } from './panel-session.ts'
import { prepareTaskFormChange } from './task-form-change.ts'
import { localMinute } from '../core/deadline.ts'

const now = new Date(2026, 11, 16, 23, 55).getTime()
const state = initialState()
const parse = (source: string, at = now) => parseQuickEntry(source, at, state)

test('quick entry parses Chinese and English suffixes using existing task fields', () => {
  const zh = parse('修复登录跳转 明天18:00 #bug !高 @web-app /workspace feature/login ~2h 提前15m')
  assert.equal(zh.form.text, '修复登录跳转 @web-app /workspace feature/login ~2h')
  assert.equal(zh.form.deadline.kind === 'instant' && localMinute(zh.form.deadline.at), '2026-12-17T18:00')
  assert.equal(zh.form.remindBeforeMinutes, 15)
  assert.equal(zh.form.priority, 'high')
  assert.equal(zh.form.tags, 'bug')
  assert.deepEqual(zh.unrecognized, ['@web-app', '/workspace feature/login', '~2h'])
  const en = parse('Fix login next Monday 6:30pm #Bug #bug !medium remind 1h')
  assert.equal(en.form.text, 'Fix login')
  assert.equal(en.form.deadline.kind === 'instant' && localMinute(en.form.deadline.at), '2026-12-21T18:30')
  assert.equal(en.form.remindBeforeMinutes, 60)
  assert.equal(en.form.priority, 'medium')
  assert.equal(en.form.tags, 'Bug')
})

test('quick entry rolls a bare time across midnight and retains explicit past dates', () => {
  const bare = parse('Check cache 00:15')
  assert.equal(bare.form.deadline.kind === 'instant' && localMinute(bare.form.deadline.at), '2026-12-17T00:15')
  const explicit = parse('Review 今天 下午3:20')
  assert.equal(explicit.form.deadline.kind === 'instant' && localMinute(explicit.form.deadline.at), '2026-12-16T15:20')
  assert.equal(quickDeadlinePast(explicit, now), true)
  assert.deepEqual(parse('Review 周日').form.deadline, { kind: 'day', day: '2026-12-20' })
  assert.deepEqual(parse('Review 下周一').form.deadline, { kind: 'day', day: '2026-12-21' })
})

const monday = new Date(2026, 11, 21, 10).getTime()

for (const [at, sunday, nextSunday] of [
  [now, '2026-12-20', '2026-12-27'],
  [monday, '2026-12-27', '2027-01-03']
] as const) {
  for (const [token, day] of [
    ['周天', sunday], ['星期天', sunday], ['下周天', nextSunday], ['下星期天', nextSunday]
  ]) {
    test(`quick entry resolves ${token} to ${day}`, () => {
      assert.deepEqual(parse(`Review ${token}`, at).form.deadline, { kind: 'day', day })
    })
  }
}

test('quick entry preserves all weekday mappings in Chinese and English', () => {
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const fromWednesday = ['2026-12-21', '2026-12-22', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']
  const nextWeek = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']
  weekdays.forEach((weekday, i) => {
    const zh = '一二三四五六日'[i]
    for (const token of [`周${zh}`, `星期${zh}`, weekday, weekday.slice(0, 3)]) {
      assert.deepEqual(parse(`Review ${token}`).form.deadline, { kind: 'day', day: fromWednesday[i] }, token)
    }
    for (const token of [`下周${zh}`, `下星期${zh}`, `next ${weekday}`, `next ${weekday.slice(0, 3)}`]) {
      assert.deepEqual(parse(`Review ${token}`).form.deadline, { kind: 'day', day: nextWeek[i] }, token)
    }
  })
})

for (const [at, token, local] of [
  [now, '晚上12:00', '2026-12-17T00:00'],
  [now, '晚上12:30', '2026-12-17T00:30'],
  [monday, '晚上12:30', '2026-12-22T00:30'],
  [new Date(2026, 11, 17, 0, 15).getTime(), '晚上12:30', '2026-12-17T00:30'],
  [now, '2026-12-17 晚上12:00', '2026-12-18T00:00'],
  [now, '明天晚上12:30', '2026-12-18T00:30'],
  [now, '2026-12-31T晚上12:30', '2027-01-01T00:30'],
  [now, '2026-12-15 晚上12', '2026-12-16T00:00']
] as const) {
  test(`quick entry parses ${token} as midnight at ${local}`, () => {
    const { deadline } = parse(`Review ${token}`, at).form
    assert.equal(deadline.kind === 'instant' && localMinute(deadline.at), local)
  })
}

test('quick entry preserves existing noon, midnight and evening aliases', () => {
  for (const [token, time] of [
    ['上午12', '00:00'], ['下午12', '12:00'], ['12am', '00:00'], ['12pm', '12:00'], ['晚上8', '20:00']
  ]) {
    const bare = parse(`Review ${token}`).form.deadline
    assert.equal(bare.kind === 'instant' && localMinute(bare.at), `2026-12-17T${time}`, token)
    const dated = parse(`Review 今天 ${token}`).form.deadline
    assert.equal(dated.kind === 'instant' && localMinute(dated.at), `2026-12-16T${time}`, token)
  }
})

test('quick entry preserves pasted multiline text, embedded markers and unsupported values', () => {
  for (const source of ['Document 2026-12-17 #issue @inbox in this sentence', 'Check @inbox\n#bug 今天18:00', 'Check path/#bug a@inbox']) {
    const result = parse(source)
    assert.equal(result.form.text, source)
    assert.deepEqual(result.form.deadline, { kind: 'none' })
    assert.equal(result.form.tags, '')
    assert.equal(result.references.length, 0)
  }
  const result = parse('Review 明天 !constructor !extreme 提前2天 2026-02-30')
  assert.equal(result.form.text, 'Review !constructor !extreme 提前2天 2026-02-30')
  assert.deepEqual(result.unrecognized, ['!constructor', '!extreme', '提前2天', '2026-02-30'])
})

test('quick entry preserves DST gaps for correction and folds for explicit offset selection', () => {
  const timezone = process.env.TZ
  process.env.TZ = 'America/New_York'
  try {
    assert.deepEqual(parse('Spring 2026-03-08 02:30', now).form.deadline,
      { kind: 'time', local: '2026-03-08T02:30' })
    assert.deepEqual(parse('Fall 2026-11-01T01:30 remind 15m', now).form.deadline,
      { kind: 'time', local: '2026-11-01T01:30' })
  } finally {
    if (timezone === undefined) delete process.env.TZ
    else process.env.TZ = timezone
  }
})

test('quick entry holds candidate identities until explicit selection and saves only the final edit', () => {
  const model = initialState()
  model.projects = ['local', 'ssh:build'].map(hostId => ({
    hostId, id: 'web', name: 'web', path: '/web', kind: 'git', workspaces: [
      { id: 'login', kind: 'worktree', name: 'login', branch: 'feature/login', path: '/login', uniqueId: false }
    ]
  }))
  model.draft = { ...model.draft, text: 'Existing structured draft' }
  let draftWrites = 0
  const session = panelSession(model, () => draftWrites++)
  session.openAdd()
  session.toggleQuick(now)
  session.quickSource('Fix login @web /workspace feature/login')
  assert.equal(model.quick?.references[0].choices.length, 2)
  assert.equal(model.quick?.references[1].choices.length, 2)
  assert.equal(session.form('add')?.binding, undefined)
  assert.equal(session.beginSave('add'), undefined)
  session.quickChoice(0, '1')
  session.quickChoice(1, '1')
  session.change('add', { text: 'Edited login' })
  const save = session.beginSave('add')!
  assert.equal(session.beginSave('add'), undefined)
  assert.equal(session.close('add'), false)
  const plan = prepareTaskFormChange('add', save.value, [], undefined, () => ({ id: 'new', now, list: 'default' }))
  assert.equal(plan.kind === 'change' && plan.change.kind === 'create' && plan.change.todo.text, 'Edited login')
  assert.equal(save.value.binding?.hostId, 'ssh:build')
  assert.equal(save.value.binding?.kind, 'workspace')
  save.finish(true)
  assert.equal(session.beginSave('add'), undefined)
  assert.equal(model.draft.text, 'Existing structured draft')
  assert.equal(draftWrites, 0)
  session.openAdd()
  session.toggleQuick(now)
  session.quickSource('Discard tomorrow')
  session.close('add')
  assert.equal(model.quick, undefined)
  assert.equal(model.draft.text, 'Existing structured draft')
  assert.equal(draftWrites, 0)
})
