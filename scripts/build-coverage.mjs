import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

const sha = bytes => createHash('sha256').update(bytes).digest('hex')

async function tree(folder) {
  const result = []
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name)
    if (entry.isDirectory()) result.push(...await tree(file))
    else if (entry.isFile()) result.push(file)
    else throw new Error(`Unsupported input: ${file}`)
  }
  return result
}

export async function verifyReleaseInputs(root = process.cwd()) {
  const release = JSON.parse(await readFile(path.join(root, 'panel/build/inputs.json'), 'utf8'))
  const names = ['package-lock.json', 'vite.config.ts', 'scripts/build-panel.mjs', 'docs/ORCA-UI-SOURCE.md',
    ...(await tree(path.join(root, 'src'))).filter(file => !path.basename(file).includes('.test.'))
      .map(file => path.relative(root, file).replaceAll('\\', '/'))].sort()
  assert.deepEqual(names, Object.keys(release).sort(), 'Input file set differs from release manifest')
  const inputs = Object.fromEntries(await Promise.all(names.map(async name => {
    const digest = sha(await readFile(path.join(root, name)))
    assert.equal(digest, release[name], `Input hash mismatch: ${name}`)
    return [name, digest]
  })))
  return inputs
}

export async function buildCoverage(output) {
  const root = process.cwd()
  output = path.resolve(output)
  const relative = path.relative(path.join(root, '.scratch'), output)
  assert.ok(relative && !relative.startsWith('..') && !path.isAbsolute(relative), 'Coverage output must be inside .scratch')
  // ponytail: 每次独占新目录，不覆盖已有证据。
  await mkdir(output)
  const inputs = await verifyReleaseInputs(root)
  const artifacts = async () => Object.fromEntries(await Promise.all((await tree('panel/build')).sort()
    .map(async file => [file.replaceAll('\\', '/'), sha(await readFile(file))])))
  const releaseArtifacts = await artifacts()
  const modules = new Map()
  const provenance = {
    name: 'coverage-input-proof',
    async transform(_code, id) {
      const file = id.split('?')[0]
      const name = path.relative(root, file).replaceAll('\\', '/')
      if (!name.startsWith('src/')) return
      assert.ok(name in inputs, `Unrecorded coverage input: ${name}`)
      const digest = sha(await readFile(file))
      assert.equal(digest, inputs[name], `Coverage module hash mismatch: ${name}`)
      modules.set(name, digest)
    },
  }
  await build({ plugins: [provenance], build: { outDir: output, emptyOutDir: false, minify: false, sourcemap: true } })
  await build({ configFile: false, plugins: [provenance],
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: { outDir: path.join(output, 'react-render'), emptyOutDir: false, minify: false, sourcemap: true,
      rolldownOptions: { platform: 'node', external: [/^node:/, 'stream', 'util', 'crypto', 'async_hooks'] },
      lib: { entry: { 'dialog-markup': 'src/ui/dialog-markup.tsx', 'view-markup': 'src/ui/view-markup.tsx' },
        formats: ['es'], fileName: (_format, name) => `${name}.js` } } })
  assert.deepEqual(await verifyReleaseInputs(root), inputs, 'Inputs changed during coverage build')
  assert.deepEqual(await artifacts(), releaseArtifacts, 'Release artifacts changed during coverage build')
  const generated = Object.fromEntries(await Promise.all((await tree(output)).sort()
    .map(async file => [path.relative(output, file).replaceAll('\\', '/'), sha(await readFile(file))])))
  const proof = { matched: true, inputCount: Object.keys(inputs).length, inputs,
    modules: Object.fromEntries([...modules].sort()), releaseArtifacts, generated,
    options: { entry: 'src/ui/main.ts', minify: false, sourcemap: true, sourcesContent: true } }
  await writeFile(path.join(output, 'proof.json'), JSON.stringify(proof, null, 2) + '\n')
  return proof
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv[2], 'Pass a new output directory inside .scratch')
  await buildCoverage(process.argv[2])
}
