// Against a real folder standing in for the home folder: links and renames are the point.
import { mkdir, mkdtemp, readFile, readlink, lstat, writeFile, symlink, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assert, test } from 'orca/testing'
import { syncSkill } from './skill.ts'
import { mock } from 'node:test'
import fs from 'node:fs/promises'
import { syncBuiltinESMExports } from 'node:module'

const newHome = (): Promise<string> => mkdtemp(join(tmpdir(), 'taskharbor-'))
const skillFile = (home: string): string => join(home, '.agents', 'skills', 'taskharbor', 'SKILL.md')
const claudeLink = (home: string): string => join(home, '.claude', 'skills', 'taskharbor')

test('filesystem errors never authorize replacing or removing a skill', async () => {
  const home = await newHome()
  await syncSkill(home, 'owned', true, null)
  for (const code of ['EACCES', 'EIO']) {
    const realRead = fs.readFile
    const read = mock.method(fs, 'readFile', async (...args: Parameters<typeof realRead>) => {
      if (args[0] === skillFile(home)) throw Object.assign(new Error(code), { code })
      return realRead(...args)
    })
    syncBuiltinESMExports()
    try {
      await assert.rejects(() => syncSkill(home, 'replacement', true, 'owned'), new RegExp(code))
      await assert.rejects(() => syncSkill(home, '', false, 'owned'), new RegExp(code))
    } finally { read.mock.restore(); syncBuiltinESMExports() }
    assert.equal(await readFile(skillFile(home), 'utf8'), 'owned')
  }
  const realStat = fs.lstat
  const empty = await newHome()
  const stat = mock.method(fs, 'lstat', async (...args: Parameters<typeof realStat>) => {
    if (args[0] === join(home, '.claude', 'skills') || args[0] === join(empty, '.claude', 'skills')) throw Object.assign(new Error('EIO'), { code: 'EIO' })
    return realStat(...args)
  })
  syncBuiltinESMExports()
  try {
    await assert.rejects(() => syncSkill(home, 'new-content', true, 'owned'), /EIO/)
    assert.equal(await readFile(skillFile(home), 'utf8'), 'owned')
    await assert.rejects(() => syncSkill(empty, 'new-content', true, null), /EIO/)
    await assert.rejects(readFile(skillFile(empty), 'utf8'), /ENOENT/)
  }
  finally { stat.mock.restore(); syncBuiltinESMExports() }
})

test('directory cleanup failure after uninstall reports the already-cleared ownership receipt', async () => {
  const home = await newHome()
  const installed = await syncSkill(home, 'managed-content', true, null)
  const realRemoveDirectory = fs.rmdir
  const remove = mock.method(fs, 'rmdir', async (...args: Parameters<typeof realRemoveDirectory>) => {
    if (args[0] === join(home, '.agents', 'skills', 'taskharbor')) throw Object.assign(new Error('cleanup denied'), { code: 'EACCES' })
    return realRemoveDirectory(...args)
  })
  syncBuiltinESMExports()
  try {
    const result = await syncSkill(home, 'managed-content', false, installed.written)
    assert.equal(result.written, null)
    assert.ok(result.notes.some(note => note.includes('cleanup denied')))
    await assert.rejects(readFile(skillFile(home), 'utf8'), /ENOENT/)
  } finally { remove.mock.restore(); syncBuiltinESMExports() }
})

test('ownership, enablement and bridge facts determine only permitted filesystem changes', async () => {
  const documents = [
    { body: null, receipt: null, owned: true },
    { body: 'retired revision', receipt: 'retired revision', owned: true },
    { body: 'desired revision', receipt: 'desired revision', owned: true },
    { body: 'foreign revision', receipt: null, owned: false },
    { body: 'foreign revision', receipt: 'retired revision', owned: false },
    { body: 'desired revision', receipt: null, owned: false }
  ]
  for (const document of documents) for (const enabled of [false, true]) {
    for (const bridge of ['no-agent', 'empty', 'owned-link', 'foreign-folder', 'foreign-link']) {
      const home = await newHome()
      try {
        if (document.body !== null) {
          await mkdir(join(home, '.agents', 'skills', 'taskharbor'), { recursive: true })
          await writeFile(skillFile(home), document.body, 'utf8')
        }
        if (bridge !== 'no-agent') await mkdir(join(home, '.claude', 'skills'), { recursive: true })
        const target = join(home, 'foreign-target')
        if (bridge === 'owned-link') await symlink(join('..', '..', '.agents', 'skills', 'taskharbor'), claudeLink(home), 'dir')
        if (bridge.startsWith('foreign-')) {
          const folder = bridge === 'foreign-link' ? target : claudeLink(home)
          await mkdir(folder, { recursive: true })
          await writeFile(join(folder, 'SKILL.md'), 'bridge owned elsewhere', 'utf8')
          if (bridge === 'foreign-link') await symlink(target, claudeLink(home), 'dir')
        }
        const result = await syncSkill(home, 'desired revision', enabled, document.receipt)
        const accepted = document.owned && enabled
        assert.equal(result.written, accepted ? 'desired revision' : null)
        assert.equal(result.notes.length, !document.owned && enabled && document.body !== 'desired revision' ? 1 : 0)
        const expected = document.owned ? enabled ? 'desired revision' : null : document.body
        if (expected === null) await assert.rejects(() => readFile(skillFile(home), 'utf8'), /ENOENT/)
        else assert.equal(await readFile(skillFile(home), 'utf8'), expected)
        if (bridge === 'no-agent') await assert.rejects(() => lstat(join(home, '.claude')), /ENOENT/)
        else if (bridge.startsWith('foreign-')) {
          assert.equal(await readFile(join(claudeLink(home), 'SKILL.md'), 'utf8'), 'bridge owned elsewhere')
          if (bridge === 'foreign-link') assert.equal(await readlink(claudeLink(home)), target)
        } else if (accepted) {
          assert.equal(await readFile(join(claudeLink(home), 'SKILL.md'), 'utf8'), 'desired revision')
          assert.equal(await readlink(claudeLink(home)), join('..', '..', '.agents', 'skills', 'taskharbor'))
          assert.deepEqual(await syncSkill(home, 'desired revision', true, result.written), result)
          assert.deepEqual(await syncSkill(home, 'desired revision', false, result.written), { written: null, notes: [] })
          await assert.rejects(() => lstat(claudeLink(home)), /ENOENT/)
          await assert.rejects(() => lstat(join(home, '.agents', 'skills', 'taskharbor')), /ENOENT/)
          assert.equal((await lstat(join(home, '.claude', 'skills'))).isSymbolicLink(), false)
        } else if (bridge === 'owned-link' && (!document.owned || document.body === null)) {
          assert.equal(await readlink(claudeLink(home)), join('..', '..', '.agents', 'skills', 'taskharbor'))
        } else await assert.rejects(() => lstat(claudeLink(home)), /ENOENT/)
      } finally { await rm(home, { recursive: true, force: true }) }
    }
  }
})

test('an unchanged managed document needs no replacement while retaining its receipt', async () => {
  const home = await newHome()
  try {
    const installed = await syncSkill(home, 'managed-content', true, null)
    const realRename = fs.rename
    const rename = mock.method(fs, 'rename', async (...args: Parameters<typeof realRename>) => {
      if (args[1] === skillFile(home)) throw new Error('unchanged document must not be replaced')
      return realRename(...args)
    })
    syncBuiltinESMExports()
    try {
      assert.deepEqual(await syncSkill(home, 'managed-content', true, installed.written), { written: 'managed-content', notes: [] })
      assert.equal(await readFile(skillFile(home), 'utf8'), 'managed-content')
    } finally { rename.mock.restore(); syncBuiltinESMExports() }
  } finally { await rm(home, { recursive: true, force: true }) }
})

test('a blocked bridge preserves the receipt for the filesystem phase that actually completed', async () => {
  const home = await newHome()
  try {
    await mkdir(join(home, '.claude'), { recursive: true })
    await writeFile(join(home, '.claude', 'skills'), 'not a directory', 'utf8')
    const installed = await syncSkill(home, 'document phase committed', true, null)
    assert.equal(installed.written, 'document phase committed')
    assert.match(installed.notes[0], /could not link the agent skill/)
    assert.equal(await readFile(skillFile(home), 'utf8'), installed.written)
    await rm(join(home, '.claude', 'skills'), { force: true })
    await mkdir(join(home, '.claude', 'skills'), { recursive: true })
    assert.deepEqual(await syncSkill(home, installed.written, true, installed.written), { written: installed.written, notes: [] })
    const realReadlink = fs.readlink
    const link = mock.method(fs, 'readlink', async (...args: Parameters<typeof realReadlink>) => {
      if (args[0] === claudeLink(home)) throw Object.assign(new Error('fixture link I/O failure'), { code: 'EIO' })
      return realReadlink(...args)
    })
    syncBuiltinESMExports()
    try {
      const removed = await syncSkill(home, '', false, installed.written)
      assert.equal(removed.written, installed.written)
      assert.match(removed.notes[0], /could not remove the agent skill.*fixture link I\/O failure/)
      assert.equal(await readFile(skillFile(home), 'utf8'), installed.written)
    } finally { link.mock.restore(); syncBuiltinESMExports() }
  } finally { await rm(home, { recursive: true, force: true }) }
})

test('publish commits before link diagnostics while rename failure leaves the prior document and receipt intact', async () => {
  const home = await newHome()
  try {
    await mkdir(join(home, '.claude', 'skills'), { recursive: true })
    assert.deepEqual(await syncSkill(home, 'earlier', true, null), { written: 'earlier', notes: [] })
    const realStat = fs.lstat
    const stat = mock.method(fs, 'lstat', async (...args: Parameters<typeof realStat>) => {
      if (args[0] === claudeLink(home)) throw Object.assign(new Error('fixture link inspection failed'), { code: 'EIO' })
      return realStat(...args)
    })
    syncBuiltinESMExports()
    try {
      const result = await syncSkill(home, 'published', true, 'earlier')
      assert.equal(result.written, 'published')
      assert.match(result.notes[0], /could not link.*fixture link inspection failed/)
      assert.equal(await readFile(skillFile(home), 'utf8'), 'published')
    } finally { stat.mock.restore(); syncBuiltinESMExports() }
    const realRename = fs.rename
    const rename = mock.method(fs, 'rename', async (...args: Parameters<typeof realRename>) => {
      if (args[1] === skillFile(home)) throw Object.assign(new Error('fixture rename failed'), { code: 'EIO' })
      return realRename(...args)
    })
    syncBuiltinESMExports()
    try {
      const result = await syncSkill(home, 'must not replace', true, 'published')
      assert.equal(result.written, 'published')
      assert.match(result.notes[0], /could not write.*fixture rename failed/)
      assert.equal(await readFile(skillFile(home), 'utf8'), 'published')
      assert.equal(await readFile(join(claudeLink(home), 'SKILL.md'), 'utf8'), 'published')
      assert.equal(await readlink(claudeLink(home)), join('..', '..', '.agents', 'skills', 'taskharbor'))
    } finally { rename.mock.restore(); syncBuiltinESMExports() }
  } finally { await rm(home, { recursive: true, force: true }) }
})
