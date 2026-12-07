import { assert, test } from 'orca/testing'
import type { Todo } from '../core/types.ts'
import { autoArchive } from './chores.ts'

test('归档按完成时间含阈值转换，停用及重复扫描保持引用且不更改输入', () => {
  const now = Date.parse('2026-11-30T12:00')
  const cutoff = now - 14 * 86_400_000
  const base = { text: '保留正文', done: true, createdAt: 1 }
  const rows: Todo[] = [
    { ...base, id: 'past', doneAt: cutoff - 1 },
    { ...base, id: 'edge', doneAt: cutoff },
    { ...base, id: 'recent', doneAt: cutoff + 1 },
    { ...base, id: 'open', done: false, doneAt: cutoff - 1 },
    { ...base, id: 'undated' },
    { ...base, id: 'archived', doneAt: cutoff - 1, archivedAt: 7 }
  ]
  const before = JSON.stringify(rows)
  for (const [days, changedIds] of [[0, []], [-1, []], [14, ['past', 'edge']]] as const) {
    const archived = autoArchive(rows, days, now)
    assert.deepEqual(archived, rows.map(row => changedIds.some(id => id === row.id) ? { ...row, archivedAt: now } : row))
    assert.equal(archived === rows, changedIds.length === 0)
    archived.forEach((row, index) => {
      assert.equal(row === rows[index], !changedIds.some(id => id === row.id))
    })
    assert.equal(autoArchive(archived, days, now), archived)
    assert.equal(JSON.stringify(rows), before)
  }
})
