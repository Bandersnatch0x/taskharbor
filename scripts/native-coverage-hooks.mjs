import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const { parseAstAsync, transformWithOxc } = await import(pathToFileURL(createRequire(import.meta.url).resolve('vite')).href)

let files = new Set()
let sdk = {}
let output
let coverageBuild
export function initialize(data) {
  files = new Set(data.files)
  sdk = data.sdk
  output = data.output
  coverageBuild = data.coverageBuild
}

function runtimeAst(ast) {
  return JSON.stringify(ast, (key, value) =>
    ['start', 'end', 'loc', 'raw', 'shorthand'].includes(key) ? undefined : value)
}

export async function transformNativeForCoverage(original, file, loadedCode) {
  const transformed = await transformWithOxc(original, file, { sourcemap: true, target: 'esnext',
    tsconfig: false, assumptions: { setPublicClassFields: true },
    typescript: { removeClassFieldsWithoutInitializer: false } })
  assert.equal(runtimeAst(await parseAstAsync(transformed.code)), runtimeAst(await parseAstAsync(loadedCode)),
    `Coverage compilation changes runtime AST: ${file}`)
  return transformed
}

export async function resolve(specifier, context, nextResolve) {
  const resolved = await nextResolve(specifier, context)
  if (!coverageBuild || !resolved.url.startsWith('file:')) return resolved
  const relative = path.relative(path.resolve('.scratch/react-render'), fileURLToPath(resolved.url))
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return resolved
  return { ...resolved, url: pathToFileURL(path.join(coverageBuild, 'react-render', relative)).href }
}

export async function load(url, context, nextLoad) {
  const loaded = await nextLoad(url, context)
  if (!url.startsWith('file:') || !files.has(fileURLToPath(url))) return loaded
  const file = fileURLToPath(url)
  const original = await readFile(file, 'utf8')
  const expected = sdk[file]
  assert.ok(expected, `No actual SDK execution counterpart: ${file}`)
  const sdkCode = await readFile(expected.path, 'utf8')
  const sha = text => createHash('sha256').update(text).digest('hex')
  assert.equal(sha(sdkCode), expected.sha256, `SDK execution evidence drift: ${file}`)
  assert.equal(String(loaded.source), sdkCode, `SDK loaded and executed code differ: ${file}`)
  const transformed = await transformNativeForCoverage(original, file, sdkCode)
  const map = Buffer.from(JSON.stringify(transformed.map)).toString('base64')
  const source = transformed.code + `\n//# sourceMappingURL=data:application/json;base64,${map}\n`
  const folder = path.join(output, String(process.pid))
  await mkdir(folder, { recursive: true })
  const stem = path.join(folder, sha(url))
  await writeFile(stem + '.sdk.js', sdkCode)
  await writeFile(stem + '.oxc.js', source)
  await writeFile(stem + '.json', JSON.stringify({ file, sdkExecution: expected.path,
    sdkSha256: sha(sdkCode), oxcSha256: sha(source), runtimeAstEqual: true,
    ignoredAstFields: ['start', 'end', 'loc', 'raw', 'shorthand'] }) + '\n')
  return { ...loaded, source }
}
