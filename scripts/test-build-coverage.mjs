import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { verifyReleaseInputs } from './build-coverage.mjs'

const sha = content => createHash('sha256').update(content).digest('hex')

test('覆盖率输入必须与发布清单逐文件同集合、同 SHA-256', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'coverage-inputs-'))
  try {
    const entries = {
      'package-lock.json': '{}', 'vite.config.ts': 'export default {}',
      'scripts/build-panel.mjs': '', 'docs/ORCA-UI-SOURCE.md': 'fixture',
      'src/main.ts': 'export const ready = true', 'src/model.d.ts': 'type ID = string',
    }
    for (const [name, content] of Object.entries(entries)) {
      await mkdir(path.dirname(path.join(root, name)), { recursive: true })
      await writeFile(path.join(root, name), content)
    }
    await mkdir(path.join(root, 'panel/build'), { recursive: true })
    const release = Object.fromEntries(Object.entries(entries).map(([name, content]) => [name, sha(content)]))
    await writeFile(path.join(root, 'panel/build/inputs.json'), JSON.stringify(release))
    assert.deepEqual(await verifyReleaseInputs(root), release)
    await writeFile(path.join(root, 'src/main.ts'), 'export const ready = false')
    await assert.rejects(verifyReleaseInputs(root), /Input hash mismatch/)
    await writeFile(path.join(root, 'src/main.ts'), entries['src/main.ts'])
    await writeFile(path.join(root, 'src/extra.ts'), 'export {}')
    await assert.rejects(verifyReleaseInputs(root), /Input file set differs/)
    await rm(path.join(root, 'src/extra.ts'))
    await writeFile(path.join(root, 'panel/build/inputs.json'), JSON.stringify({ ...release, 'removed.ts': sha('') }))
    await assert.rejects(verifyReleaseInputs(root), /Input file set differs/)
    assert.equal(await readFile(path.join(root, 'src/main.ts'), 'utf8'), entries['src/main.ts'])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
