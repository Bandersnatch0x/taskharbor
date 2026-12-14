import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Session } from 'node:inspector/promises'
import { SourceMap, stripTypeScriptTypes } from 'node:module'
import { Script } from 'node:vm'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { transformWithOxc } from 'vite'
import { mergeSourceCoverage, sourceCoveragePassed } from './summarize-coverage.mjs'
import { initialize, resolve as resolveCoverage, transformNativeForCoverage } from './native-coverage-hooks.mjs'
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

test('分支拓扑改变后仍按原源码计算分母与冷热命中', async () => {
  const source = 'function choose(a, b) { if (a && b) globalThis.result = 1 }\nchoose(Boolean(globalThis.coverageFlag), false)'
  const compiled = await minify(file, source, { sourcemap: true })
  const coverage = await execute(compiled.code, pathToFileURL(file).href, true)
  const merged = await mergeSourceCoverage([{ code: compiled.code, sourceMap: compiled.map, samples: [coverage] }],
    new Map([[file, source]]))
  assert.equal(merged.fileCoverageFor(file).toSummary().branches.total, 4)
  assert.equal(merged.fileCoverageFor(file).toSummary().branches.covered, 3)
})

test('局部变量内联后不把未执行的 nullish 或 fallback 分支计为命中', async () => {
  const source = 'function choose(input) {\n const words = input.match(/\\S+/g) ?? []\n return words.join(" ") || "empty"\n}\nchoose("hello")'
  const compiled = await minify(file, source, { sourcemap: true })
  assert.ok(!compiled.code.includes('const words'), '校准必须真实触发变量内联')
  const coverage = await execute(compiled.code, pathToFileURL(file).href, false)
  const merged = await mergeSourceCoverage([{ code: compiled.code, sourceMap: compiled.map, samples: [coverage] }],
    new Map([[file, source]]))
  assert.equal(merged.fileCoverageFor(file).toSummary().branches.total, 4)
  assert.equal(merged.fileCoverageFor(file).toSummary().branches.covered, 2)
})

test('缺失或漂移的 sourcesContent 不得产生覆盖率结论', async () => {
  const compiled = await transformWithOxc(original, file, { sourcemap: true })
  const coverage = await execute(compiled.code, pathToFileURL(file).href, true)
  for (const sourcesContent of [undefined, ['wrong source']]) {
    await assert.rejects(mergeSourceCoverage([{ code: compiled.code,
      sourceMap: { ...compiled.map, sourcesContent }, samples: [coverage] }], new Map([[file, original]])),
    /sourcesContent|Mapped source drift/)
  }
})

test('无映射的 Program 注释前缀不影响可执行行与冷热分支分母', async () => {
  const source = 'type Flag = boolean\n/** Preserve this comment. */\nfunction choose(flag: Flag) {\n if (flag) return 1\n return 2\n}\nchoose(true)\n'
  const compiled = await transformWithOxc(source, file, { sourcemap: true })
  assert.equal(new SourceMap(compiled.map).findEntry(0, 0).originalLine, undefined,
    '校准必须包含无源码映射的生成前缀')
  const coverage = await execute(compiled.code, pathToFileURL(file).href, true)
  const merged = await mergeSourceCoverage([{ code: compiled.code, sourceMap: compiled.map, samples: [coverage] }],
    new Map([[file, source]]))
  const actual = merged.fileCoverageFor(file)
  assert.equal(actual.toSummary().lines.total, 3)
  assert.deepEqual(Object.keys(actual.getLineCoverage()).map(Number), [4, 5, 7])
  assert.equal(actual.toSummary().branches.total, 2)
  assert.equal(actual.toSummary().branches.covered, 1)
  assert.equal(actual.getLineCoverage()[4], 1)
  assert.equal(actual.getLineCoverage()[5], 0)
})

test('覆盖率编译保留声明字段的自有属性及继承 setter 语义', async () => {
  const source = 'let calls = 0; class Base { set value(v: number) { calls++ } }\n' +
    'class Example extends Base { readonly value: number; constructor(value: number) { super(); globalThis.before = Object.hasOwn(this, "value"); this.value = value } }\n' +
    'const instance = new Example(7); globalThis.result = [globalThis.before, Object.hasOwn(instance, "value"), instance.value, calls]'
  const loaded = stripTypeScriptTypes(source)
  const transformed = await transformNativeForCoverage(source, file, loaded)
  const result = code => {
    const context = {}
    new Script(code).runInNewContext(context)
    return Array.from(context.result)
  }
  assert.deepEqual(result(loaded), [true, true, 7, 0])
  assert.deepEqual(result(transformed.code), result(loaded))
  await assert.rejects(transformNativeForCoverage(source, file, loaded.replace(/value\s*;/, ';')),
    /changes runtime AST/)
})

test('声明字段与构造器参数属性同时匹配 SDK 运行时结构', async () => {
  const source = 'class Example extends Error { readonly value: number; constructor(readonly code: string) { super(); this.value = 7 } }'
  const loaded = 'class Example extends Error { value; constructor(code) { super(); this.code = code; this.value = 7 } }'
  await transformNativeForCoverage(source, file, loaded)
  const conditional = 'class Example { readonly value: number; constructor(value: number) { if (value) this.value = value } }'
  await transformNativeForCoverage(conditional, file, stripTypeScriptTypes(conditional))
})

test('未加载的声明文件与测试辅助源码仍保留在零基线', async () => {
  const declaration = path.resolve('.scratch/coverage-declaration.d.ts')
  const helper = path.resolve('.scratch/coverage-helper.ts')
  const merged = await mergeSourceCoverage([], new Map([
    [declaration, 'declare namespace Host { const ready: boolean }'],
    [helper, 'export function helper() { return 1 }'],
  ]))
  assert.equal(merged.files().length, 2)
  assert.equal(merged.fileCoverageFor(declaration).toSummary().lines.total, 0)
  assert.equal(merged.fileCoverageFor(helper).toSummary().lines.total, 1)
  assert.equal(merged.fileCoverageFor(helper).toSummary().lines.covered, 0)
})

test('默认参数、三元与 switch 的冷分支保持为零', async () => {
  const source = 'function choose(value = "default") {\n const answer = value === "hot" ? 1 : 2\n switch (answer) { case 1: return "yes"; default: return "no" }\n}\nchoose("hot")'
  const compiled = await transformWithOxc(source, file, { sourcemap: true })
  const coverage = await execute(compiled.code, pathToFileURL(file).href, true)
  const merged = await mergeSourceCoverage([{ code: compiled.code, sourceMap: compiled.map, samples: [coverage] }],
    new Map([[file, source]]))
  const actual = merged.fileCoverageFor(file)
  assert.equal(actual.toSummary().branches.total, 5)
  assert.equal(actual.toSummary().branches.covered, 2)
  for (const counts of Object.values(actual.b)) assert.ok(counts.every(count => count >= 0))
})

test('隐式 else 无法由投影计数推导时保留分母、保守零命中并报告', async () => {
  const source = 'function choose(flag) { if (flag) { globalThis.result = 1 } }\nchoose(true)'
  const compiled = await transformWithOxc(source, file, { sourcemap: true })
  const start = compiled.code.indexOf('{', compiled.code.indexOf('if ('))
  const end = compiled.code.indexOf('}', start) + 1
  // 两组计数来自实际全量采集的起点与真分支差值，重放相同推导边界。
  for (const [parent, child] of [[0, 3], [21, 24]]) {
    const diagnostics = []
    const sample = { url: pathToFileURL(file).href, functions: [{ functionName: '', isBlockCoverage: true,
      ranges: [{ startOffset: 0, endOffset: compiled.code.length, count: parent },
        { startOffset: start, endOffset: end, count: child }] }] }
    const merged = await mergeSourceCoverage([{ code: compiled.code, sourceMap: compiled.map, samples: [sample] }],
      new Map([[file, source]]), detail => diagnostics.push(detail))
    const actual = merged.fileCoverageFor(file)
    assert.deepEqual(Object.values(actual.b), [[child, 0]])
    assert.equal(actual.toSummary().branches.total, 2)
    assert.equal(actual.toSummary().branches.covered, 1)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0].derivedCount, parent - child)
    assert.equal(diagnostics[0].line, 1)
  }
})

test('优化后嵌套 if 的真分支从首条语句取证，不把冷 else 计为命中', async () => {
  const source = 'function choose(a,b) { if (a) { if (b || globalThis.other) { globalThis.result=1; globalThis.other=2 } } }\nchoose(true,true)'
  const compiled = await minify(file, source, { sourcemap: true })
  const coverage = await execute(compiled.code, pathToFileURL(file).href, true)
  const merged = await mergeSourceCoverage([{ code: compiled.code, sourceMap: compiled.map, samples: [coverage] }],
    new Map([[file, source]]))
  const actual = merged.fileCoverageFor(file)
  for (const [id, branch] of Object.entries(actual.branchMap)) {
    if (branch.type === 'if') assert.deepEqual(actual.b[id], [1, 0])
  }
})

test('SSR 入口重定向到本轮构建且共享 chunk 从新目录解析', async () => {
  const build = path.resolve('.scratch/coverage-resolver-fixture')
  initialize({ files: [], sdk: {}, coverageBuild: build })
  const oldEntry = pathToFileURL(path.resolve('.scratch/react-render/dialog-markup.js')).href
  const newEntry = pathToFileURL(path.join(build, 'react-render/dialog-markup.js')).href
  assert.equal((await resolveCoverage('entry', {}, async () => ({ url: oldEntry, format: 'module' }))).url, newEntry)
  const chunk = pathToFileURL(path.join(build, 'react-render/shared.js')).href
  assert.equal((await resolveCoverage('./shared.js', { parentURL: newEntry }, async () => ({ url: chunk }))).url, chunk)
  const production = pathToFileURL(file).href
  assert.equal((await resolveCoverage('source', {}, async () => ({ url: production }))).url, production)
  initialize({ files: [], sdk: {} })
})

test('80% 判定拒绝 null、零分母、非有限值及无效命中数', () => {
  const metric = { total: 100, covered: 80, pct: 80 }
  assert.equal(sourceCoveragePassed({ lines: metric, branches: metric }), true)
  for (const value of [null, NaN, Infinity, '80']) {
    assert.equal(sourceCoveragePassed({ lines: { ...metric, pct: value }, branches: metric }), false)
  }
  for (const total of [null, 0, -1, Infinity]) {
    assert.equal(sourceCoveragePassed({ lines: metric, branches: { ...metric, total } }), false)
  }
  assert.equal(sourceCoveragePassed({ lines: metric, branches: { total: 100, covered: 79, pct: 80 } }), false)
  assert.equal(sourceCoveragePassed({ lines: metric, branches: { ...metric, covered: 101 } }), false)
})
