import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build, parseAstAsync, transformWithOxc } from 'vite'
import { convert } from 'ast-v8-to-istanbul'
import v8Coverage from '@bcoe/v8-coverage'
import istanbul from 'istanbul-lib-coverage'

const sha = text => createHash('sha256').update(text).digest('hex')
const json = async file => JSON.parse(await readFile(file, 'utf8'))

export async function mergeSourceCoverage(scripts, sources) {
  const merged = istanbul.createCoverageMap({})
  const branches = new Map()
  const branchKey = branch => JSON.stringify([branch.type, branch.loc.start, branch.locations.length])
  const add = data => {
    for (const [name, coverage] of Object.entries(data)) {
      if (!sources.has(name)) continue
      if (!branches.has(name)) {
        const canonical = new Map()
        for (const branch of Object.values(coverage.branchMap)) {
          const key = branchKey(branch)
          assert.ok(!canonical.has(key), `Ambiguous source branch: ${name} ${key}`)
          canonical.set(key, branch)
        }
        branches.set(name, canonical)
      }
      for (const [id, branch] of Object.entries(coverage.branchMap)) {
        const canonical = branches.get(name).get(branchKey(branch))
        assert.ok(canonical, `Execution branch absent from source baseline: ${name} ${branchKey(branch)}`)
        // Different compilers can omit end columns; source type/start/arity identify the same branch.
        coverage.branchMap[id] = canonical
      }
      merged.addFileCoverage(coverage)
    }
  }
  for (const [name, original] of sources) {
    const transformed = await transformWithOxc(original, name, { sourcemap: true, target: 'esnext',
      tsconfig: { compilerOptions: { useDefineForClassFields: false } } })
    add(await convert({ ast: parseAstAsync(transformed.code), code: transformed.code, sourceMap: transformed.map,
      coverage: { url: pathToFileURL(name).href, functions: [{ functionName: '', isBlockCoverage: true,
        ranges: [{ startOffset: 0, endOffset: transformed.code.length, count: 0 }] }] } }))
    if (!merged.files().includes(name)) {
      merged.addFileCoverage({ path: name, statementMap: {}, fnMap: {}, branchMap: {}, s: {}, f: {}, b: {} })
    }
  }
  for (const script of scripts) {
    add(await convert({ ...script, ast: parseAstAsync(script.code),
      coverage: v8Coverage.mergeScriptCovs(script.samples) }))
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
  const generated = new Map()
  const mappedBuilds = []
  const inspect = async (built, folder) => {
    for (const result of [built].flat()) for (const chunk of result.output) {
      if (chunk.type !== 'chunk') continue
      const file = path.resolve(folder, chunk.fileName)
      const actual = await readFile(file, 'utf8')
      assert.equal(chunk.code, actual, `Mapped build differs from executed input: ${file}`)
      assert.ok(chunk.map, `Missing source map: ${file}`)
      const sourceMap = normalizeMap(chunk.map.toString(), file)
      generated.set(file, { code: actual, sourceMap })
      await writeFile(path.join(output, chunk.fileName + '.map'), chunk.map.toString())
      mappedBuilds.push({ path: path.relative(root, file).replaceAll('\\', '/'), sha256: sha(actual) })
    }
  }
  await inspect(await build({ logLevel: 'error', build: { write: false, sourcemap: 'hidden' } }), 'panel/build')
  await inspect(await build({ configFile: false, logLevel: 'error',
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: { write: false, sourcemap: 'hidden', outDir: '.scratch/react-render', emptyOutDir: true,
      rolldownOptions: { platform: 'node', external: [/^node:/, 'stream', 'util', 'crypto', 'async_hooks'] },
      lib: { entry: { 'dialog-markup': 'src/ui/dialog-markup.tsx', 'view-markup': 'src/ui/view-markup.tsx' },
        formats: ['es'], fileName: (_format, name) => `${name}.js` } } }), '.scratch/react-render')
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
      const file = path.resolve(relative)
      if (!sources.has(file) && !generated.has(file)) continue
      const code = await readFile(path.join(browser, relative), 'utf8')
      if (generated.has(file)) assert.equal(code, generated.get(file).code, `Browser execution drift: ${file}`)
      add('browser:' + file, coverage, code, generated.get(file)?.sourceMap, file)
    }
  }
  assert.ok([...scripts.keys()].some(key => key.startsWith('native:')), 'Missing native data')
  assert.ok([...scripts.keys()].some(key => key.endsWith(path.resolve('panel/build/app.js'))), 'Missing bundle data')
  await writeFile(path.join(output, 'execution-pairs.json'), JSON.stringify([...executionPairs.values()], null, 2) + '\n')
  const merged = await mergeSourceCoverage([...scripts.values()], sources)
  const totals = merged.getCoverageSummary().toJSON()
  const files = merged.files().sort().map(file => ({
    path: path.relative(root, file).replaceAll('\\', '/'), ...merged.fileCoverageFor(file).toSummary().toJSON(),
    uncoveredLines: Object.entries(merged.fileCoverageFor(file).getLineCoverage()).filter(([, count]) => !count).map(([line]) => Number(line)),
  }))
  const report = { method: 'AST-aware V8/source-map conversion; zero baseline includes all production files',
    sourceFiles: sources.size, generatedContexts: scripts.size, mappedBuilds, ...totals,
    threshold: 80, passed: totals.lines.pct >= 80 && totals.branches.pct >= 80, files }
  await writeFile(path.join(output, 'source-coverage.json'), JSON.stringify(merged.toJSON()) + '\n')
  await writeFile(path.join(output, 'coverage-summary.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ sourceFiles: report.sourceFiles, lines: report.lines, branches: report.branches, passed: report.passed }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main()
}
