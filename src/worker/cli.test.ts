import { assert, test } from 'orca/testing'
import { tmpdir } from 'node:os'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { OrcaCliError, orcaCliEnvironment, orcaCliPath, runOrcaCli } from './cli.ts'
import { remoteLabels } from './remote.ts'
import childProcess from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'
import { mock } from 'node:test'

type ExecFileCallback = (error: childProcess.ExecFileException | null, stdout: string, stderr: string) => void
type ExecFileFixture = (file: string, args: readonly string[], options: childProcess.ExecFileOptions, callback: ExecFileCallback) => void

test('only environment list retries a timed-out or silent process failure within its query budget', async () => {
  const configured = process.env.ORCA_CLI_COMMAND
  process.env.ORCA_CLI_COMMAND = process.execPath
  const timeoutError = Object.assign(new Error('The operation was aborted'), { code: 'ABORT_ERR' })
  const silentExit = Object.assign(new Error('Command failed'), { code: 1 })
  const success = '{"ok":true,"result":{"environments":[]}}'
  const deadlines: number[] = []
  let replies: Parameters<ExecFileCallback>[] = []
  const signal = mock.method(AbortSignal, 'timeout', (ms: number) => {
    deadlines.push(ms)
    return new AbortController().signal
  })
  const call = mock.method(childProcess, 'execFile', ((_file, _args, options, callback) => {
    if (options.timeout !== undefined) deadlines.push(options.timeout)
    const reply = replies.shift()
    assert.ok(reply, 'Unexpected process retry')
    callback(...reply)
  }) satisfies ExecFileFixture)
  syncBuiltinESMExports()
  try {
    for (const failure of [timeoutError, silentExit]) {
      deadlines.length = 0
      replies = [[failure, '', ''], [null, success, '']]
      assert.deepEqual(await runOrcaCli(['environment', 'list']), { environments: [] })
      assert.deepEqual(deadlines, [12_000, 12_000])
    }

    deadlines.length = 0
    replies = [[timeoutError, '', '']]
    await assert.rejects(() => runOrcaCli(['agent', 'launch']), error => error === timeoutError)
    assert.deepEqual(deadlines, [20_000])
  } finally {
    signal.mock.restore()
    call.mock.restore()
    syncBuiltinESMExports()
    if (configured === undefined) delete process.env.ORCA_CLI_COMMAND
    else process.env.ORCA_CLI_COMMAND = configured
  }
})

test('environment list logs process status and stderr after a retry and preserves a JSON refusal', async () => {
  const configured = process.env.ORCA_CLI_COMMAND
  process.env.ORCA_CLI_COMMAND = process.execPath
  const timeoutError = Object.assign(new Error('The operation was aborted'), { code: 'ABORT_ERR' })
  const nonzeroExit = Object.assign(new Error('Command failed'), { code: 17 })
  let replies: Parameters<ExecFileCallback>[] = []
  const call = mock.method(childProcess, 'execFile', ((_file, _args, _options, callback) => {
    const reply = replies.shift()
    assert.ok(reply, 'Unexpected process retry')
    callback(...reply)
  }) satisfies ExecFileFixture)
  syncBuiltinESMExports()
  try {
    const logs: string[] = []
    replies = [[timeoutError, '{"ok":true,"result":{"environments":[]}}', ''], [nonzeroExit, '', '\n pairing store is unreadable\n']]
    assert.deepEqual(await remoteLabels(runOrcaCli, message => logs.push(message)), [])
    assert.equal(logs.length, 1)
    assert.match(logs[0], /timeout after 12000 ms.*ABORT_ERR.*stdout received.*no stderr.*exit code 17.*pairing store is unreadable/)
    assert.equal(replies.length, 0)

    replies = [[nonzeroExit, '{"ok":false,"error":{"code":"runtime_unavailable","message":"Missing profile"}}', '']]
    await assert.rejects(() => runOrcaCli(['environment', 'list']), error =>
      error instanceof OrcaCliError && error.code === 'runtime_unavailable' && error.message === 'Missing profile')
    assert.equal(replies.length, 0)
  } finally {
    call.mock.restore()
    syncBuiltinESMExports()
    if (configured === undefined) delete process.env.ORCA_CLI_COMMAND
    else process.env.ORCA_CLI_COMMAND = configured
  }
})

test('installed worker CLI uses its own profile when the host omits discovery variables', () => {
  const profile = join(tmpdir(), 'TaskHarbor 配置 with spaces')
  const moduleUrl = pathToFileURL(join(profile, 'plugins', 'local.taskharbor', 'a'.repeat(64), 'src', 'worker', 'cli.ts')).href
  const environment = { PATH: 'test-path', APPDATA: 'unrelated-default-profile', TZ: 'Asia/Shanghai' }
  assert.deepEqual(orcaCliEnvironment(moduleUrl, environment), { ...environment, ORCA_USER_DATA_PATH: profile })
  assert.deepEqual(orcaCliEnvironment(moduleUrl, {}), { ORCA_USER_DATA_PATH: profile })
  assert.deepEqual(environment, { PATH: 'test-path', APPDATA: 'unrelated-default-profile', TZ: 'Asia/Shanghai' })
})

test('CLI profile overrides stay authoritative and development paths do not imply a profile', () => {
  const profile = join(tmpdir(), 'TaskHarbor profile')
  const installed = pathToFileURL(join(profile, 'plugins', 'local.taskharbor', 'a'.repeat(64), 'src', 'worker', 'cli.ts')).href
  const environment = { ORCA_USER_DATA_PATH: 'explicit-profile', PATH: 'test-path' }
  assert.deepEqual(orcaCliEnvironment(installed, environment), environment)
  for (const source of [join(profile, 'src', 'worker', 'cli.ts'), join(profile, 'plugins', 'local.taskharbor', 'dev', 'src', 'worker', 'cli.ts'), join(profile, 'other', 'local.taskharbor', 'a'.repeat(64), 'src', 'worker', 'cli.ts')]) {
    assert.deepEqual(orcaCliEnvironment(pathToFileURL(source).href, { PATH: 'test-path' }), { PATH: 'test-path' })
  }
})

test('CLI execution jointly interprets the exit status and the response without losing recovery details', async () => {
  const configured = process.env.ORCA_CLI_COMMAND
  process.env.ORCA_CLI_COMMAND = process.execPath
  let stdout = ''
  let processError: Error | null = null
  const call = mock.method(childProcess, 'execFile', ((_file, _args, _options, callback) => callback(processError, stdout, '')) satisfies ExecFileFixture)
  syncBuiltinESMExports()
  try {
    for (const value of [undefined, null, false, 0, 'ready', { repos: [] }]) {
      stdout = JSON.stringify({ ok: true, result: value })
      processError = null
      assert.deepEqual(await runOrcaCli(['fixture']), value)
      processError = new Error('Process terminated')
      await assert.rejects(() => runOrcaCli(['fixture']), error => error === processError)
    }
    for (const error of [
      { code: 'agent_session_operation_unknown', message: 'Recovery required', details: { operationId: 'original', launchOutcome: 'unknown' } },
      { code: 'invalid_argument', message: 'Refused before starting', details: null },
      { code: 42, message: false, details: ['opaque'] },
      { code: '', message: '', details: undefined }
    ]) {
      stdout = JSON.stringify({ ok: false, error })
      for (processError of [null, new Error('Nonzero exit')]) {
        await assert.rejects(() => runOrcaCli(['fixture']), refusal => {
          assert.ok(refusal instanceof OrcaCliError)
          assert.equal(refusal.message, typeof error.message === 'string' ? error.message : 'The orca CLI reported a failure.')
          assert.equal(refusal.code, typeof error.code === 'string' ? error.code : undefined)
          assert.deepEqual(refusal.details, error.details)
          return true
        })
      }
    }
  } finally {
    call.mock.restore()
    syncBuiltinESMExports()
    if (configured === undefined) delete process.env.ORCA_CLI_COMMAND
    else process.env.ORCA_CLI_COMMAND = configured
  }
})

test('configured executable resolves once against the worker directory and never silently falls back', () => {
  const previous = process.env.ORCA_CLI_COMMAND
  try {
    process.env.ORCA_CLI_COMMAND = process.execPath
    assert.equal(orcaCliPath(), process.execPath)
    process.env.ORCA_CLI_COMMAND = relative(process.cwd(), process.execPath)
    assert.equal(orcaCliPath(), process.execPath)
    process.env.ORCA_CLI_COMMAND = 'Z:/missing-orca-fixture/not-an-executable'
    assert.throws(() => orcaCliPath(), /does not name an available executable/)
  } finally {
    if (previous === undefined) delete process.env.ORCA_CLI_COMMAND
    else process.env.ORCA_CLI_COMMAND = previous
  }
})

test('CLI discovery uses the host resources directory and otherwise leaves resolution to PATH', async () => {
  const root = await mkdtemp(join(tmpdir(), 'taskharbor-cli-layout-'))
  const resources = join(root, 'resources')
  const runtime = { resources, executable: join(root, 'ordinary', 'Orca'), cwd: root }
  assert.equal(orcaCliPath(runtime), process.platform === 'linux' ? 'orca-ide' : 'orca')
  await mkdir(join(resources, 'bin'), { recursive: true })
  const resourceName = process.platform === 'win32' ? 'orca.exe' : process.platform === 'linux' ? 'orca-ide' : 'orca'
  const resourceCli = join(resources, 'bin', resourceName)
  await writeFile(resourceCli, 'fixture', 'utf8')
  assert.equal(orcaCliPath(runtime), resourceCli)
  const windowsResources = join(root, 'windows-resources')
  const windowsBin = join(windowsResources, 'bin')
  await mkdir(windowsBin, { recursive: true })
  const windowsCli = join(windowsBin, 'orca.exe')
  await writeFile(windowsCli, 'fixture', 'utf8')
  await writeFile(join(windowsBin, 'orca'), 'fixture', 'utf8')
  assert.equal(orcaCliPath({ resources: windowsResources, cwd: root, platform: 'win32' }), windowsCli)
  assert.equal(orcaCliPath({ ...runtime, command: relative(root, resourceCli) }), resourceCli)
  assert.throws(() => orcaCliPath({ ...runtime, command: relative(root, resources) }), /does not name/)
  assert.throws(() => orcaCliPath({ ...runtime, command: 'missing-explicit-fixture' }), /does not name/)
  assert.equal(orcaCliPath({ cwd: root }), process.platform === 'linux' ? 'orca-ide' : 'orca')
})

test('macOS discovery reaches an enclosing app from a nested helper bundle', async () => {
  const root = await mkdtemp(join(tmpdir(), 'taskharbor-cli-app-'))
  const bundle = join(root, 'TaskHarbor fixture.app')
  const appCli = join(bundle, 'Contents', 'Resources', 'bin', 'orca')
  await mkdir(join(bundle, 'Contents', 'Resources', 'bin'), { recursive: true })
  await writeFile(appCli, 'fixture', 'utf8')
  const executable = join(bundle, 'Contents', 'Frameworks', 'Helper.app', 'Contents', 'MacOS', 'Helper')

  assert.equal(orcaCliPath({ executable, cwd: root, platform: 'darwin' }), appCli)
})

test('bundled CLI discovery uses the launcher name registered by each Orca platform', async () => {
  const root = await mkdtemp(join(tmpdir(), 'taskharbor-platform-cli-'))
  const resources = join(root, 'resources')
  const bin = join(resources, 'bin')
  await mkdir(bin, { recursive: true })
  for (const name of ['orca', 'orca.exe', 'orca-ide']) await writeFile(join(bin, name), 'fixture', 'utf8')

  assert.equal(orcaCliPath({ resources, cwd: root, platform: 'darwin' }), join(bin, 'orca'))
  assert.equal(orcaCliPath({ resources, cwd: root, platform: 'win32' }), join(bin, 'orca.exe'))
  assert.equal(orcaCliPath({ resources, cwd: root, platform: 'linux' }), join(bin, 'orca-ide'))
  for (const platform of ['darwin', 'win32', 'linux'] as const) {
    assert.equal(orcaCliPath({ cwd: root, platform }), platform === 'linux' ? 'orca-ide' : 'orca')
  }
})

test('nested macOS helpers prefer the outer application CLI when both bundles contain one', async () => {
  const root = await mkdtemp(join(tmpdir(), 'taskharbor-nested-app-cli-'))
  const outer = join(root, 'Orca.app')
  const helper = join(outer, 'Contents', 'Frameworks', 'Orca Helper.app')
  const outerCli = join(outer, 'Contents', 'Resources', 'bin', 'orca')
  const helperCli = join(helper, 'Contents', 'Resources', 'bin', 'orca')
  await Promise.all([mkdir(dirname(outerCli), { recursive: true }), mkdir(dirname(helperCli), { recursive: true })])
  await Promise.all([writeFile(outerCli, 'outer', 'utf8'), writeFile(helperCli, 'helper', 'utf8')])

  assert.equal(orcaCliPath({ cwd: root, platform: 'darwin', executable: join(helper, 'Contents', 'MacOS', 'Orca Helper') }), outerCli)
})

test('only a boolean refusal with an error object can authorize a definite launch failure', async () => {
  const configured = process.env.ORCA_CLI_COMMAND
  process.env.ORCA_CLI_COMMAND = process.execPath
  let stdout = ''
  let processError: Error | null = null
  const call = mock.method(childProcess, 'execFile', ((_file, _args, _options, callback) => callback(processError, stdout, '')) satisfies ExecFileFixture)
  syncBuiltinESMExports()
  try {
    for (const invalid of [
      '{"ok":"false","error":{"code":"invalid_argument","message":"not authoritative"}}',
      '{"ok":0,"error":{"code":"invalid_argument"}}', '{"ok":"true"}',
      '{"error":{"code":"invalid_argument"}}', '{"ok":false,"error":[]}',
      '{"ok":false,"error":null}', '{"ok":false,"error":"failure"}', '{"ok":false}', '{}', '[]', 'null', 'false', 'true', '42', 'incomplete JSON'
    ]) {
      stdout = invalid
      processError = null
      await assert.rejects(() => runOrcaCli(['fixture']), error => error instanceof Error && !(error instanceof OrcaCliError))
      processError = new Error('Timed out before a trustworthy reply')
      await assert.rejects(() => runOrcaCli(['fixture']), error => error === processError)
    }
  } finally {
    call.mock.restore()
    syncBuiltinESMExports()
    if (configured === undefined) delete process.env.ORCA_CLI_COMMAND
    else process.env.ORCA_CLI_COMMAND = configured
  }
})

test('CLI arguments remain literal, execution limits cannot be overridden and synchronous failures reject', async () => {
  const configured = process.env.ORCA_CLI_COMMAND
  const profile = process.env.ORCA_USER_DATA_PATH
  process.env.ORCA_CLI_COMMAND = relative(process.cwd(), process.execPath)
  process.env.ORCA_USER_DATA_PATH = join(tmpdir(), 'TaskHarbor runtime profile')
  const args = ['agent', 'launch', '--prompt=first line\n"quote" `literal` $(literal) ; --flag']
  const snapshot = args.slice()
  const cwd = join(tmpdir(), 'different working directory')
  const failure = new Error('Synchronous spawn refusal')
  let fail = false
  const call = mock.method(childProcess, 'execFile', ((file, received, options, callback) => {
    if (fail) throw failure
    assert.equal(file, process.execPath)
    assert.deepEqual(received, [...snapshot, '--json'])
    assert.deepEqual(Object.keys(options).sort(), ['cwd', 'env', 'maxBuffer', 'timeout'])
    assert.equal(options.cwd, cwd)
    assert.equal(options.timeout, 20_000)
    assert.equal(options.maxBuffer, 16 * 1024 * 1024)
    assert.equal(options.env?.ORCA_USER_DATA_PATH, process.env.ORCA_USER_DATA_PATH)
    callback(null, '{"ok":true,"result":"executed"}', '')
  }) satisfies ExecFileFixture)
  syncBuiltinESMExports()
  try {
    const options = { cwd, shell: true, timeout: 1, env: {} }
    assert.equal(await runOrcaCli(args, options), 'executed')
    assert.deepEqual(args, snapshot)
    fail = true
    await assert.rejects(() => runOrcaCli(args, { cwd }), error => error === failure)
  } finally {
    call.mock.restore()
    syncBuiltinESMExports()
    if (configured === undefined) delete process.env.ORCA_CLI_COMMAND
    else process.env.ORCA_CLI_COMMAND = configured
    if (profile === undefined) delete process.env.ORCA_USER_DATA_PATH
    else process.env.ORCA_USER_DATA_PATH = profile
  }
})
