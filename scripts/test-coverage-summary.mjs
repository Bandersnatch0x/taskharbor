import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Session } from 'node:inspector/promises'
import { stripTypeScriptTypes } from 'node:module'
import { Script } from 'node:vm'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { transformWithOxc } from 'vite'
import { mergeSourceCoverage } from './summarize-coverage.mjs'
import { transformNativeForCoverage } from './native-coverage-hooks.mjs'
import { minify } from 'rolldown/utils'

const file = path.resolve('.scratch/coverage-calibration-regression.ts')
const original = [
  'type RecordShape = { label: string }',
  'const marker: RecordShape = { label: "📒" }',
  'function choose(flag: boolean): string {',
  '  if (flag) {',
  '    return marker.label',
  '  }',
  '  return "cold branch"',
  '}',
  'function neverCalled(): string {',
  '  return "cold function"',
  '}',
  'choose(Boolean(globalThis.coverageFlag))',
].join('\r\n') + '\r\n'

async function execute(code, name, flag) {
  const session = new Session()
  session.connect()
  try {
    await session.post('Profiler.enable')
    await session.post('Profiler.startPreciseCoverage', { callCount: true, detailed: true })
    new Script(code, { filename: name }).runInNewContext({ coverageFlag: flag })
    const { result } = await session.post('Profiler.takePreciseCoverage')
    const coverage = result.find(entry => entry.url === name)
    assert.ok(coverage, 'The real V8 sample was not captured')
    return coverage
  } finally {
    session.disconnect()
  }
}

test('Unicode/CRLF/type removal preserve source lines and keep cold branches/functions unhit', async () => {
  const transformed = await transformWithOxc(original, file, { sourcemap: true })
  const coverage = await execute(transformed.code, pathToFileURL(file).href, true)
  const merged = await mergeSourceCoverage([{ code: transformed.code, sourceMap: transformed.map, samples: [coverage] }], new Map([[file, original]]))
  const actual = merged.fileCoverageFor(file)
  assert.equal(Object.values(actual.fnMap).find(fn => fn.name === 'choose').decl.start.line, 3)
  assert.equal(actual.getLineCoverage()[5], 1)
  assert.equal(actual.getLineCoverage()[7], 0)
  assert.equal(actual.getLineCoverage()[10], 0)
  assert.equal(actual.toSummary().branches.total, 2)
  assert.equal(actual.toSummary().branches.covered, 1)
})

test('Different generated contexts merge by source position without duplicating the branch denominator', async () => {
  const stripped = stripTypeScriptTypes(original)
  const transformed = await transformWithOxc(original, file, { sourcemap: true })
  const hot = await execute(stripped, pathToFileURL(file).href, true)
  const cold = await execute(transformed.code, pathToFileURL(file + '.compiled.js').href, false)
  const unused = path.resolve('.scratch/coverage-unused.ts')
  const sources = new Map([[file, original], [unused, 'export function unused(flag: boolean) { if (flag) return 1; return 0 }']])
  const merged = await mergeSourceCoverage([
    { code: stripped, samples: [hot, hot] },
    { code: transformed.code, sourceMap: transformed.map, samples: [cold] },
  ], sources)
  const actual = merged.fileCoverageFor(file)
  assert.equal(actual.toSummary().branches.total, 2, JSON.stringify(actual.branchMap))
  assert.equal(actual.toSummary().branches.covered, 2)
  assert.ok(actual.getLineCoverage()[5] > 0)
  assert.ok(actual.getLineCoverage()[7] > 0)
  assert.equal(actual.getLineCoverage()[10], 0)
  assert.equal(merged.fileCoverageFor(unused).toSummary().lines.covered, 0)
  assert.equal(merged.fileCoverageFor(unused).toSummary().branches.total, 2)
  assert.equal(merged.fileCoverageFor(unused).toSummary().branches.covered, 0)
  assert.equal(merged.files().length, 2)
})

test('Separate branches on one source line stay separate when compiler contexts merge', async () => {
  const source = 'function choose(a: boolean, b: boolean) { if (a) return 1; if (b) return 2; return 3 }\nchoose(Boolean(globalThis.coverageFlag), false)'
  const stripped = stripTypeScriptTypes(source)
  const transformed = await transformWithOxc(source, file, { sourcemap: true })
  const hot = await execute(stripped, pathToFileURL(file).href, true)
  const cold = await execute(transformed.code, pathToFileURL(file + '.compiled.js').href, false)
  const merged = await mergeSourceCoverage([
    { code: stripped, samples: [hot] },
    { code: transformed.code, sourceMap: transformed.map, samples: [cold] },
  ], new Map([[file, source]]))
  assert.equal(merged.fileCoverageFor(file).toSummary().branches.total, 4)
  assert.equal(merged.fileCoverageFor(file).toSummary().branches.covered, 3)
})

test('Coverage-only compilation replaces coarse SDK columns without changing runtime AST', async () => {
  const source = 'function choose(flag: boolean) {\n      if (flag) return 1\n      return 2\n}\nchoose(Boolean(globalThis.coverageFlag))\n'
  const loaded = stripTypeScriptTypes(source) + '\n//# sourceMappingURL=data:application/json;base64,' +
    Buffer.from(JSON.stringify({ version: 3, sources: [pathToFileURL(file).href], sourcesContent: [source],
      names: [], mappings: 'AAAA;AACgE;AACA;AACA;AACA' })).toString('base64')
  const transformed = await transformNativeForCoverage(source, file, loaded)
  const coverage = await execute(transformed.code, pathToFileURL(file).href, true)
  const merged = await mergeSourceCoverage([{ code: transformed.code, sourceMap: transformed.map, samples: [coverage] }],
    new Map([[file, source]]))
  const actual = merged.fileCoverageFor(file)
  assert.equal(Object.values(actual.branchMap)[0].loc.start.column, 6)
  assert.equal(actual.toSummary().branches.total, 2)
  assert.equal(actual.toSummary().branches.covered, 1)
  assert.equal(actual.getLineCoverage()[3], 0)
  await assert.rejects(transformNativeForCoverage(source, file, loaded.replace('return 1', 'return 9')),
    /changes runtime AST/)
})

test('Minification that changes branch topology fails instead of emitting source percentages', async () => {
  const source = 'function choose(a, b) { if (a && b) globalThis.result = 1 }\nchoose(Boolean(globalThis.coverageFlag), false)'
  const compiled = await minify(file, source, { sourcemap: true })
  const coverage = await execute(compiled.code, pathToFileURL(file).href, true)
  await assert.rejects(mergeSourceCoverage([{ code: compiled.code, sourceMap: compiled.map, samples: [coverage] }],
    new Map([[file, source]])), /Execution branch absent from source baseline/)
})
