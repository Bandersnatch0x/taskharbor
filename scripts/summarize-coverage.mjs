import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseAstAsync, transformWithOxc } from 'vite'
import { convert } from 'ast-v8-to-istanbul'
import v8Coverage from '@bcoe/v8-coverage'
import istanbul from 'istanbul-lib-coverage'
import { SourceMap } from 'node:module'
import { TraceMap, allGeneratedPositionsFor, GREATEST_LOWER_BOUND } from '@jridgewell/trace-mapping'

const sha = text => createHash('sha256').update(text).digest('hex')
const json = async file => JSON.parse(await readFile(file, 'utf8'))

function lineStarts(code) {
  const starts = [0]
  for (let index = 0; index < code.length; index++) if (code[index] === '\n') starts.push(index + 1)
  return starts
}

function sourceProbes(ast) {
  const probes = new Set()
  const defaultArguments = new Set()
  const blockEntries = new Map()
  const visit = node => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'AssignmentPattern') defaultArguments.add(node.right.start)
    if (node.type && Number.isInteger(node.start) && node.type !== 'Program') {
      probes.add(node.start)
      if (node.type === 'BlockStatement') {
        probes.add(node.start + 1)
        if (node.body.length) {
          blockEntries.set(node.start, node.body[0].start)
          blockEntries.set(node.start + 1, node.body[0].start)
        }
      }
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === 'object') visit(value)
    }
  }
  visit(ast)
  return { probes: [...probes].sort((left, right) => left - right), defaultArguments, blockEntries }
}

function executionRanges(script) {
  const coverage = v8Coverage.mergeScriptCovs(script.samples)
  const ranges = coverage.functions.flatMap(fn => fn.ranges)
    .sort((left, right) => (left.endOffset - left.startOffset) - (right.endOffset - right.startOffset))
  for (const range of ranges) {
    assert.ok(range.startOffset >= 0 && range.endOffset >= range.startOffset && range.endOffset <= script.code.length,
      'V8 range outside executed source')
  }
  return ranges
}

function projectedRanges(script, source, compiled, probes, defaultArguments, blockEntries) {
  const trace = script.sourceMap && new TraceMap(script.sourceMap)
  const mappedSource = trace?.resolvedSources.find(name =>
    (name.startsWith('file:') ? fileURLToPath(name) : path.resolve(name)) === source)
  if (trace && !mappedSource) return null
  const sourceMap = new SourceMap(compiled.map)
  const starts = lineStarts(compiled.code), generated = lineStarts(script.code)
  const ranges = executionRanges(script)
  return probes.map((startOffset, index) => {
    const probe = blockEntries.get(startOffset) ?? startOffset
    const line = starts.findLastIndex(start => start <= probe)
    const original = sourceMap.findEntry(line, probe - starts[line])
    assert.ok(Number.isInteger(original.originalLine), `Missing source probe mapping: ${source}:${startOffset}`)
    const positions = trace ? allGeneratedPositionsFor(trace, { source: mappedSource,
      line: original.originalLine + 1, column: original.originalColumn, bias: GREATEST_LOWER_BOUND })
      : [{ line: original.originalLine + 1, column: original.originalColumn }]
    const count = Math.max(0, ...positions.map(position => {
      const offset = generated[position.line - 1] + position.column
      const range = ranges.find(range => range.startOffset <= offset && offset < range.endOffset)
      // V8 可能把默认参数并入函数范围；无独立范围时保守记零，不继承函数命中。
      if (defaultArguments.has(startOffset) && range?.startOffset !== offset) return 0
      return range?.count || 0
    }))
    return { startOffset, endOffset: probes[index + 1] ?? compiled.code.length, count }
  })
}

export function sourceCoveragePassed(totals) {
  return ['lines', 'branches'].every(key => {
    const metric = totals?.[key]
    return metric && Number.isInteger(metric.total) && metric.total > 0
      && Number.isInteger(metric.covered) && metric.covered >= 0 && metric.covered <= metric.total
      && typeof metric.pct === 'number' && Number.isFinite(metric.pct) && metric.pct >= 80 && metric.pct <= 100
      && metric.covered / metric.total >= 0.8
  })
}

function validatedCoverage(coverage, reportUncertainBranch) {
  const branches = Object.fromEntries(Object.entries(coverage.b).map(([id, counts]) => {
    const branch = coverage.branchMap[id]
    return [id, counts.map((count, index) => {
      assert.ok(Number.isInteger(count), `Invalid branch hit: ${coverage.path}:${id}`)
      if (count >= 0) return count
      const location = branch.locations[index]
      assert.ok(branch.type === 'if' && index === 1 && location.start.line === undefined,
        `Negative explicit branch hit: ${coverage.path}:${id}`)
      reportUncertainBranch?.({ path: coverage.path, line: branch.line, branch: id,
        derivedCount: count, count: 0, reason: 'Projected counts cannot infer an implicit else; conservatively unhit' })
      return 0
    })]
  }))
  for (const count of [...Object.values(coverage.s), ...Object.values(coverage.f)]) {
    assert.ok(Number.isInteger(count) && count >= 0, `Invalid execution hit: ${coverage.path}`)
  }
  return { ...coverage, b: branches }
}

export async function mergeSourceCoverage(scripts, sources, reportUncertainBranch) {
  for (const script of scripts) {
    if (!script.sourceMap) continue
    const trace = new TraceMap(script.sourceMap)
    assert.equal(trace.sourcesContent?.length, trace.sources.length, 'Missing sourcesContent')
    for (const [index, name] of trace.resolvedSources.entries()) {
      const file = name.startsWith('file:') ? fileURLToPath(name) : path.resolve(name)
      if (sources.has(file)) assert.equal(trace.sourcesContent[index], sources.get(file), `Mapped source drift: ${file}`)
    }
  }
  const merged = istanbul.createCoverageMap({})
  for (const [name, original] of sources) {
    const compiled = await transformWithOxc(original, name, { sourcemap: true, target: 'esnext',
      tsconfig: { compilerOptions: { useDefineForClassFields: false } } })
    const ast = await parseAstAsync(compiled.code)
    const { probes, defaultArguments, blockEntries } = sourceProbes(ast)
    const add = async ranges => {
      const data = await convert({ ast: structuredClone(ast), code: compiled.code, sourceMap: compiled.map,
        coverage: { url: pathToFileURL(name).href, functions: [{ functionName: '', isBlockCoverage: true,
          ranges: [{ startOffset: 0, endOffset: compiled.code.length, count: 0 }, ...ranges] }] } })
      for (const coverage of Object.values(data)) {
        merged.addFileCoverage(validatedCoverage(coverage, reportUncertainBranch))
      }
    }
    await add([])
    if (!merged.files().includes(name)) {
      merged.addFileCoverage({ path: name, statementMap: {}, fnMap: {}, branchMap: {}, s: {}, f: {}, b: {} })
    }
    for (const script of scripts) {
      if (!script.sourceMap && fileURLToPath(script.samples[0].url) !== name) continue
      const ranges = projectedRanges(script, name, compiled, probes, defaultArguments, blockEntries)
      if (ranges) await add(ranges)
    }
  }
  assert.equal(merged.files().length, sources.size, 'Incomplete source denominator')
  return merged
}

async function main() {
  const root = process.cwd()
  const output = path.resolve(process.argv[2])
  const fingerprints = await json(path.join(output, 'sources.json'))
  const sources = new Map()
  for (const [name, digest] of Object.entries(fingerprints)) {
    const file = path.resolve(name)
    const content = await readFile(file, 'utf8')
    assert.equal(sha(content), digest, `Source drift: ${name}`)
    sources.set(file, content)
  }
  const normalizeMap = (map, executedFile) => {
    if (!map) return undefined
    map = typeof map === 'string' ? JSON.parse(map) : structuredClone(map)
    map.sources = map.sources.map((source, index) => {
      const file = source.startsWith('file:') ? fileURLToPath(source)
        : path.resolve(path.dirname(executedFile), map.sourceRoot || '', source)
      if (sources.has(file)) assert.equal(map.sourcesContent[index], sources.get(file), `Mapped source drift: ${file}`)
      return pathToFileURL(file).href
    })
    map.sourceRoot = ''
    return map
  }
  const coverageBuild = path.join(output, 'coverage-build')
  const proof = await json(path.join(coverageBuild, 'proof.json'))
  assert.equal(proof.matched, true, 'Unverified release inputs')
  const generated = new Map()
  const mappedBuilds = []
  for (const [relative, digest] of Object.entries(proof.generated)) {
    const file = path.join(coverageBuild, relative)
    assert.equal(sha(await readFile(file)), digest, `Coverage build drift: ${file}`)
    if (!relative.endsWith('.js') || path.basename(relative).startsWith('rolldown-runtime-')) continue
    const code = await readFile(file, 'utf8')
    const rawMap = await json(file + '.map')
    assert.equal(rawMap.sources.length, rawMap.sourcesContent?.length, `Missing sourcesContent: ${file}`)
    const sourceMap = normalizeMap(rawMap, file)
    generated.set(file, { code, sourceMap })
    mappedBuilds.push({ path: path.relative(root, file).replaceAll('\\', '/'), sha256: sha(code) })
  }
  const scripts = new Map()
  const add = (key, coverage, code, sourceMap, file) => {
    for (const fn of coverage.functions) for (const range of fn.ranges) {
      assert.ok(range.startOffset >= 0 && range.endOffset <= code.length, `Invalid V8 range: ${file}`)
    }
    if (!scripts.has(key)) scripts.set(key, { code, sourceMap, samples: [] })
    const script = scripts.get(key)
    assert.equal(script.code, code, `Different execution bytes: ${file}`)
    assert.deepEqual(script.sourceMap, sourceMap, `Different execution maps: ${file}`)
    script.samples.push({ ...coverage, url: pathToFileURL(file).href })
  }
  const native = path.join(output, 'native')
  const executionPairs = new Map()
  for (const name of (await readdir(native)).filter(name => name.endsWith('.json'))) {
    const record = await json(path.join(native, name))
    const pid = name.match(/^coverage-(\d+)-/)?.[1]
    assert.ok(pid, `Unknown V8 filename: ${name}`)
    for (const coverage of record.result) {
      if (!coverage.url.startsWith('file:')) continue
      const file = fileURLToPath(coverage.url)
      if (!sources.has(file) && !generated.has(file)) continue
      const captured = path.join(native, 'scripts', pid, sha(coverage.url) + '.js')
      const code = await readFile(captured, 'utf8')
      let sourceMap = generated.get(file)?.sourceMap
      if (sources.has(file)) {
        const pair = await json(path.join(native, 'pairs', pid, sha(coverage.url) + '.json'))
        assert.equal(pair.oxcSha256, sha(code), `Inspector and paired Oxc bytes differ: ${file}`)
        assert.equal(pair.runtimeAstEqual, true, `Unverified runtime AST: ${file}`)
        const sdkCode = await readFile(pair.sdkExecution, 'utf8')
        assert.equal(pair.sdkSha256, sha(sdkCode), `Paired SDK execution drift: ${file}`)
        executionPairs.set(file, pair)
        const inline = code.match(/sourceMappingURL=data:application\/json[^,]*;base64,([^\s]+)/)
        assert.ok(inline, `Missing executed source map: ${file}`)
        const actual = JSON.parse(Buffer.from(inline[1], 'base64').toString('utf8'))
        assert.deepEqual(actual.mappings, record['source-map-cache']?.[coverage.url]?.data.mappings,
          `Cached and executed map disagree: ${file}`)
        sourceMap = normalizeMap(actual, file)
      } else assert.equal(code, generated.get(file).code, `SSR execution drift: ${file}`)
      add('native:' + file, coverage, code, sourceMap, file)
    }
  }
  const browser = path.join(output, 'browser')
  for (const name of (await readdir(browser)).filter(name => /^sample-.*\.json$/.test(name))) {
    const record = await json(path.join(browser, name))
    for (const coverage of record.result) {
      const relative = decodeURIComponent(new URL(coverage.url).pathname).slice(1)
      const file = relative === 'panel/build/app.js' ? path.join(coverageBuild, 'app.js') : path.resolve(relative)
      if (!sources.has(file) && !generated.has(file)) continue
      const code = await readFile(path.join(browser, relative), 'utf8')
      if (generated.has(file)) assert.equal(code, generated.get(file).code, `Browser execution drift: ${file}`)
      add('browser:' + file, coverage, code, generated.get(file)?.sourceMap, file)
    }
  }
  assert.ok([...scripts.keys()].some(key => key.startsWith('native:')), 'Missing native data')
  assert.ok([...scripts.keys()].some(key => key.endsWith(path.join(coverageBuild, 'app.js'))), 'Missing bundle data')
  await writeFile(path.join(output, 'execution-pairs.json'), JSON.stringify([...executionPairs.values()], null, 2) + '\n')
  const uncertainBranches = []
  const merged = await mergeSourceCoverage([...scripts.values()], sources,
    detail => uncertainBranches.push({ ...detail, path: path.relative(root, detail.path).replaceAll('\\', '/') }))
  const totals = merged.getCoverageSummary().toJSON()
  const files = merged.files().sort().map(file => ({
    path: path.relative(root, file).replaceAll('\\', '/'), ...merged.fileCoverageFor(file).toSummary().toJSON(),
    uncoveredLines: Object.entries(merged.fileCoverageFor(file).getLineCoverage()).filter(([, count]) => !count).map(([line]) => Number(line)),
  }))
  const report = { method: 'Fixed source AST denominator; sourcemap-projected execution V8 hits; zero baseline includes all production files',
    sourceFiles: sources.size, generatedContexts: scripts.size, mappedBuilds, uncertainBranches, ...totals,
    threshold: 80, passed: sourceCoveragePassed(totals), files }
  await writeFile(path.join(output, 'source-coverage.json'), JSON.stringify(merged.toJSON()) + '\n')
  await writeFile(path.join(output, 'coverage-summary.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ sourceFiles: report.sourceFiles, lines: report.lines, branches: report.branches, passed: report.passed }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main()
}
