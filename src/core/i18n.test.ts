import { assert, test } from 'orca/testing'
import { effectiveLanguage, translator } from './i18n.ts'
import { parsePrefs, mergePrefs } from './prefs.ts'

test('locale follows supported system languages, persists explicit overrides and preserves old list names', () => {
  assert.equal(effectiveLanguage('auto', 'zh-TW'), 'zh-CN')
  assert.equal(effectiveLanguage('auto', 'fr-FR'), 'en')
  assert.equal(effectiveLanguage('en', 'zh-CN'), 'en')
  const before = parsePrefs({ title: 'Personal list' })
  assert.equal(before.lists[0].title, 'Personal list')
  const next = mergePrefs(before, before, { ...before, language: 'zh-CN' })
  assert.equal(parsePrefs(next).language, 'zh-CN')
  assert.equal(next.lists[0].title, 'Personal list')
  assert.equal(parsePrefs({ language: 'unknown' }).language, 'auto')
})

test('translation interpolates user content without translating its contents or losing count parameters', () => {
  const t = translator('zh-CN')
  assert.equal(t('{count} open', { count: 3 }), '3 项未完成')
  assert.equal(t('New Agent conversation for "{title}"', { title: 'Save <draft>' }), '为“Save <draft>”新建 Agent 对话')
  assert.equal(t('Host diagnostic: timeout'), 'Host diagnostic: timeout')
  assert.equal(translator('en')('Save'), 'Save')
  assert.equal(t('Sort'), '排序')
  assert.equal(t('Task counts'), '任务计数')
  assert.equal(translator('en')('Sort'), 'Sort')
})
