import { execFile, type ExecFileException } from 'node:child_process'
import { statSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TIMEOUT_MS = 20_000
const ENVIRONMENT_LIST_TIMEOUT_MS = 12_000
const MAX_OUTPUT_BYTES = 16 * 1024 * 1024

/** Runs `orca <args> --json` and resolves with its `result`, or rejects with its error message. */
export type OrcaCli = (args: readonly string[], options?: { cwd: string }) => Promise<unknown>

export class OrcaCliError extends Error {
  constructor(message: string, readonly code?: string, readonly details?: unknown) {
    super(message)
  }
}

class EnvironmentListProcessError extends Error {
  readonly retryable: boolean

  constructor(error: ExecFileException, stdout: string, stderr: string) {
    const timedOut = error.code === 'ABORT_ERR'
    const receivedOutput = !!stdout.trim()
    const diagnostic = stderr.trim().slice(0, 500).replace(/\s+/g, ' ')
    const status = [
      timedOut ? `timeout after ${ENVIRONMENT_LIST_TIMEOUT_MS} ms` : undefined,
      typeof error.code === 'number' ? `exit code ${error.code}` : error.code,
      error.signal ? `signal ${error.signal}` : undefined,
      receivedOutput ? 'stdout received' : undefined
    ].filter(Boolean).join(', ')
    super(`Orca environment list failed${status ? ` (${status})` : ''}: ${diagnostic || 'no stderr'}`, { cause: error })
    this.retryable = timedOut || (typeof error.code === 'number' && error.code !== 0 && !receivedOutput && !diagnostic)
  }
}

interface CliRuntime {
  command?: string
  resources?: string
  platform?: NodeJS.Platform
  executable?: string
  cwd: string
}

/** Resolve explicit configuration strictly; inspect the host installation before using PATH. */
export function orcaCliPath(runtime: CliRuntime = {
  command: process.env.ORCA_CLI_COMMAND, resources: process.resourcesPath, platform: process.platform,
  executable: process.execPath, cwd: process.cwd()
}): string {
  const platform = runtime.platform ?? process.platform
  const file = (path: string) => statSync(path, { throwIfNoEntry: false })?.isFile() === true
  if (runtime.command) {
    const chosen = resolve(runtime.cwd, runtime.command)
    if (!file(chosen)) throw new Error('ORCA_CLI_COMMAND does not name an available executable.')
    return chosen
  }
  const name = platform === 'win32' ? 'orca.exe' : platform === 'linux' ? 'orca-ide' : 'orca'
  const bundled = runtime.resources ? join(runtime.resources, 'bin', name) : undefined
  if (bundled && file(bundled)) return bundled
  if (platform === 'darwin') {
    let directory = dirname(runtime.executable ?? process.execPath)
    const apps: string[] = []
    while (dirname(directory) !== directory) {
      if (basename(directory).endsWith('.app')) apps.push(directory)
      directory = dirname(directory)
    }
    for (const app of apps.reverse()) {
      const appCli = join(app, 'Contents', 'Resources', 'bin', 'orca')
      if (file(appCli)) return appCli
    }
  }
  return platform === 'linux' ? 'orca-ide' : 'orca'
}

export function orcaCliEnvironment(moduleUrl = import.meta.url, environment = process.env): Record<string, string | undefined> {
  if (environment.ORCA_USER_DATA_PATH) return environment
  const artifact = fileURLToPath(new URL('../../', moduleUrl))
  const plugins = dirname(dirname(artifact))
  if (basename(plugins) !== 'plugins' || !/^[a-f0-9]{64}$/.test(basename(artifact))) return environment
  return { ...environment, ORCA_USER_DATA_PATH: dirname(plugins) }
}

function completeCli(stdout: string, processError: Error | null): unknown {
  let packet: unknown
  try {
    packet = JSON.parse(stdout)
  } catch {
    throw processError ?? new Error('The orca CLI did not answer with JSON.')
  }
  if (!packet || typeof packet !== 'object' || Array.isArray(packet) || !('ok' in packet)) {
    throw processError ?? new Error('The orca CLI returned an invalid response envelope.')
  }
  if (packet.ok === true) {
    if (processError) throw processError
    return 'result' in packet ? packet.result : undefined
  }
  const refusal = 'error' in packet ? packet.error : undefined
  // Only a valid refusal can establish that an Agent did not start.
  if (packet.ok !== false || !refusal || typeof refusal !== 'object' || Array.isArray(refusal)) {
    throw processError ?? new Error('The orca CLI returned an invalid response envelope.')
  }
  throw new OrcaCliError(
    'message' in refusal && typeof refusal.message === 'string' ? refusal.message : 'The orca CLI reported a failure.',
    'code' in refusal && typeof refusal.code === 'string' ? refusal.code : undefined,
    'details' in refusal ? refusal.details : undefined
  )
}

export const runOrcaCli: OrcaCli = async (args, options) => {
  const environmentList = args.length === 2 && args[0] === 'environment' && args[1] === 'list'
  const executable = orcaCliPath()
  const argv = [...args, '--json']
  const settings = { maxBuffer: MAX_OUTPUT_BYTES, env: orcaCliEnvironment(), cwd: options?.cwd }
  const execute = () => new Promise<unknown>((resolve, reject) => {
    execFile(
      executable, argv,
      environmentList ? { ...settings, signal: AbortSignal.timeout(ENVIRONMENT_LIST_TIMEOUT_MS) } : { ...settings, timeout: TIMEOUT_MS },
      (error, stdout, stderr) => {
        try { resolve(completeCli(stdout, error)) }
        catch (failure) {
          reject(environmentList && error && failure === error ? new EnvironmentListProcessError(error, stdout, stderr) : failure)
        }
      }
    )
  })
  try { return await execute() }
  catch (error) {
    if (!(error instanceof EnvironmentListProcessError) || !error.retryable) throw error
    try { return await execute() }
    catch (retryError) { throw new Error(`${error.message}. Retry failed: ${retryError instanceof Error ? retryError.message : String(retryError)}`, { cause: retryError }) }
  }
}
