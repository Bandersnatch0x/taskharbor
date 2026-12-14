import assert from 'node:assert/strict'
import { Session } from 'node:inspector'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { register } from 'node:module'

const root = path.resolve(process.env.ORCA_PLUGIN_TEST_ROOT)
const output = path.join(process.env.NODE_V8_COVERAGE, 'scripts', String(process.pid))
const session = new Session()
session.connect()
session.on('Debugger.scriptParsed', ({ params }) => {
  if (!params.url.startsWith('file:')) return
  const name = path.relative(root, fileURLToPath(params.url)).replaceAll('\\', '/')
  const build = process.env.TASKHARBOR_COVERAGE_BUILD
  const coverageSsr = build && name.startsWith(path.relative(root, path.join(build, 'react-render')).replaceAll('\\', '/') + '/')
  if (!(name.startsWith('src/') || name.startsWith('.scratch/react-render/') || coverageSsr)) return
  if (name.includes('.test.')) return
  session.post('Debugger.getScriptSource', { scriptId: params.scriptId }, (error, result) => {
    if (error) throw error
    mkdirSync(output, { recursive: true })
    const file = path.join(output, createHash('sha256').update(params.url).digest('hex') + '.js')
    if (existsSync(file)) assert.equal(readFileSync(file, 'utf8'), result.scriptSource, `Script changed: ${name}`)
    else writeFileSync(file, result.scriptSource, 'utf8')
  })
})
session.post('Debugger.enable')
if (process.env.TASKHARBOR_COVERAGE_SDK_BASELINE !== '1') {
  const parent = path.join(process.env.NODE_V8_COVERAGE, '..')
  const sources = JSON.parse(readFileSync(path.join(parent, 'sources.json'), 'utf8'))
  const sdk = JSON.parse(readFileSync(path.join(parent, 'sdk-execution.json'), 'utf8'))
  register(new URL('./native-coverage-hooks.mjs', import.meta.url), {
    data: { files: Object.keys(sources).map(name => path.resolve(root, name)), sdk,
      coverageBuild: process.env.TASKHARBOR_COVERAGE_BUILD,
      output: path.join(process.env.NODE_V8_COVERAGE, 'pairs') },
  })
}
