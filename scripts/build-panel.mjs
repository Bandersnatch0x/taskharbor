import { build } from 'vite'
import { readFile, readdir, writeFile } from 'node:fs/promises'

const built = await build()
const packages = new Set(['tailwindcss'])
for (const result of [built].flat()) {
  for (const chunk of result.output) {
    if (chunk.type !== 'chunk') continue
    for (const id of Object.keys(chunk.modules)) {
      const match = id.replaceAll('\\', '/').match(/node_modules\/((?:@[^/]+\/)?[^/]+)/)
      if (match) packages.add(match[1])
    }
  }
}
const licenses = [await readFile('docs/ORCA-UI-SOURCE.md', 'utf8')]
const inventory = []
for (const name of [...packages].sort()) {
  const folder = `node_modules/${name}`
  const metadata = JSON.parse(await readFile(`${folder}/package.json`, 'utf8'))
  const names = (await readdir(folder)).filter(file => /^(license|licence|copyright|notice)/i.test(file)).sort()
  let notice
  if (names.length) {
    notice = (await Promise.all(names.map(file => readFile(`${folder}/${file}`, 'utf8')))).join('\n\n')
  } else {
    throw new Error(`Missing dependency license: ${name}@${metadata.version}`)
  }
  inventory.push({ name, version: metadata.version, license: metadata.license })
  licenses.push(`${name}@${metadata.version} (${metadata.license})\n${notice}`)
}
await writeFile('panel/build/LICENSES.txt', licenses.join('\n\n---\n\n'))
await writeFile('panel/build/dependencies.json', JSON.stringify(inventory, null, 2) + '\n')
// Orca's test loader intentionally rejects npm imports. Bundle the same React render code.
await build({
  configFile: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: '.scratch/react-render', emptyOutDir: true,
    rolldownOptions: { platform: 'node', external: [/^node:/, 'stream', 'util', 'crypto', 'async_hooks'] },
    lib: { entry: { 'dialog-markup': 'src/ui/dialog-markup.tsx', 'view-markup': 'src/ui/view-markup.tsx' }, formats: ['es'], fileName: (_format, name) => `${name}.js` },
  },
})
await writeFile('.scratch/react-render/dialog-markup.d.ts',
  ['composer', 'taskForm', 'launchSection'].map(name => `export const ${name}: typeof import('../../src/ui/dialog-markup')['${name}'];`).join('\n') + '\n')
await writeFile('.scratch/react-render/view-markup.d.ts',
  ['filterPopover', 'settingsPopover', 'listsPopover', 'header', 'summary', 'row', 'list', 'loadState', 'toast', 'ageOf', 'isLong', 'scopeCascade'].map(name => `export const ${name}: typeof import('../../src/ui/view-markup')['${name}'];`).join('\n') + '\n')
const inputs = ['package-lock.json', 'vite.config.ts', 'scripts/build-panel.mjs', 'docs/ORCA-UI-SOURCE.md']
async function collect(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = `${folder}/${entry.name}`
    if (entry.isDirectory()) await collect(path)
    else if (!entry.name.includes('.test.')) inputs.push(path)
  }
}
await collect('src')
const { createHash } = await import('node:crypto')
const fingerprints = Object.fromEntries(await Promise.all(inputs.sort().map(async path =>
  [path, createHash('sha256').update(await readFile(path)).digest('hex')]
)))
await writeFile('panel/build/inputs.json', JSON.stringify(fingerprints, null, 2) + '\n')
