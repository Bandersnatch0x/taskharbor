import { validId } from '../core/binding.ts'
import type { OrcaCli } from './cli.ts'

interface Environment {
  id: string
  name: string
}

function records(value: unknown, key: string): Record<string, unknown>[] {
  const rows = (value as Record<string, unknown> | null)?.[key]
  if (!Array.isArray(rows)) throw new Error(`Missing ${key} in Orca response`)
  return rows.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object')
}

export async function listEnvironments(cli: OrcaCli): Promise<Environment[]> {
  const rows = records(await cli(['environment', 'list']), 'environments')
  return rows.flatMap(({ id, name }) => validId(id) ? [{ id, name: validId(name) ? name : id }] : [])
}

/** 配对服务不是 hostId 的来源。只把仓库名称提供给不绑定位置的文字标签。 */
export async function remoteLabels(cli: OrcaCli, log: (message: string) => void): Promise<string[]> {
  try {
    const environments = await listEnvironments(cli)
    const names = await Promise.all(environments.map(async ({ id, name }) => {
      try {
        const repos = records(await cli(['repo', 'list', `--environment=${id}`]), 'repos')
        return repos.flatMap((r) => !r.hidden && !r.isHidden && validId(r.displayName) ? [r.displayName] : [])
      } catch (error) {
        log(`Could not list labels on ${name}: ${error instanceof Error ? error.message : String(error)}`)
        return []
      }
    }))
    return names.flat()
  } catch (error) {
    log(`Could not list paired Orca servers: ${error instanceof Error ? error.message : String(error)}`)
    return []
  }
}
