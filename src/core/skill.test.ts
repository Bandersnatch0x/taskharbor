import { assert, test } from 'orca/testing'
import { parseChecklist } from './transfer.ts'
import { SKILL_NAME, skillText } from './skill.ts'

test('the distributed skill has a valid intake example and describes append-only permissions', async () => {
  const document = await skillText()
  assert.ok(document.startsWith(`---\nname: ${SKILL_NAME}\n`))
  assert.ok(document.includes('~/.taskharbor/inbox.md'))
  assert.match(document, /append mode/)
  assert.match(document, /does not confirm/)
  const entries = parseChecklist(document.split('```markdown\n')[1]?.split('```')[0] ?? '', '2026-11-28')
  assert.deepEqual(entries, [{
    text: 'Verify the release package', done: false, project: 'release-tools',
    tags: ['release'], due: '2026-12-05', priority: 'high'
  }])
})
