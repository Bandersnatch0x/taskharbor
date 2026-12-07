import { execFile } from 'node:child_process'
import { statSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TIMEOUT_MS = 20_000
const MAX_OUTPUT_BYTES = 16 * 1024 * 1024

/** Runs `orca <args> --json` and resolves with its `result`, or rejects with its error message. */
export type OrcaCli = (args: readonly string[], options?: { cwd: string }) => Promise<unknown>

export class OrcaCliError extends Error {
  constructor(message: string, readonly code?: string, readonly details?: unknown) {
    super(message)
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

export const runOrcaCli: OrcaCli = (args, options) =>
  new Promise((resolve, reject) => {
    execFile(
      orcaCliPath(),
      [...args, '--json'],
      { timeout: TIMEOUT_MS, maxBuffer: MAX_OUTPUT_BYTES, env: orcaCliEnvironment(), cwd: options?.cwd },
      (error, stdout) => {
        try { resolve(completeCli(stdout, error)) }
        catch (failure) { reject(failure) }
      }
    )
  })
