import { assert, test } from 'orca/testing'
import { exportFileName } from './export-name.ts'

test('export names retain readable Unicode titles and stay valid file names', () => {
  assert.equal(exportFileName('Sprint / 2026: Release'), 'sprint-2026-release.md')
  assert.equal(exportFileName('我的任务 / 计划'), '我的任务-计划.md')
  assert.equal(exportFileName('Café   Notes'), 'café-notes.md')
  assert.equal(exportFileName(' /:*?"<>| '), 'to-dos.md')
})

test('export names avoid Windows device names and trailing path punctuation', () => {
  assert.equal(exportFileName('CON'), 'taskharbor-con.md')
  assert.equal(exportFileName('NUL.txt'), 'taskharbor-nul.txt.md')
  assert.equal(exportFileName('COM1'), 'taskharbor-com1.md')
  assert.equal(exportFileName('LPT1'), 'taskharbor-lpt1.md')
  assert.equal(exportFileName('report...'), 'report.md')
  assert.equal(exportFileName('ＡＢＣ'), 'abc.md')
  assert.equal(exportFileName('A\u0000B\u001fC'), 'a-b-c.md')
})
