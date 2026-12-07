export type BackupPreparation =
  | { ok: true; id: string; length: number }
  | { ok: false; error: string }

export type BackupChunk =
  | { ok: true; chunk: string; next: number }
  | { ok: false; error: string }

export type BackupTransferResult =
  | { ok: true; source: string }
  | { ok: false; error: string }
  | undefined

interface BackupTransferOptions {
  closed: () => boolean
  prepare: () => Promise<unknown>
  read: (id: string, offset: number) => Promise<unknown>
  release: (id: string) => Promise<void>
  progress: (processed: number, total: number) => Promise<void>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function validPreparation(value: unknown): value is { ok: true; id: string; length: number } {
  if (!isRecord(value) || value.ok !== true) return false
  const id = value.id
  const length = value.length
  return typeof id === 'string' && id.length > 0 && typeof length === 'number' && Number.isSafeInteger(length) && length >= 0
}

/** Coordinates one backup transfer while keeping its temporary id owned until release. */
export async function prepareBackupTransfer(options: BackupTransferOptions): Promise<BackupTransferResult> {
  if (options.closed()) return undefined
  const prepared = await options.prepare()
  if (isRecord(prepared) && prepared.ok === false && typeof prepared.error === 'string') return { ok: false, error: prepared.error }
  if (!validPreparation(prepared)) return { ok: false, error: 'Invalid backup preparation response.' }

  try {
    if (options.closed()) return undefined
    let source = ''
    while (source.length < prepared.length) {
      await options.progress(source.length, prepared.length)
      if (options.closed()) return undefined
      const part = await options.read(prepared.id, source.length)
      if (options.closed()) return undefined
      if (!isRecord(part)) return { ok: false, error: 'Invalid backup chunk. Prepare the backup again.' }
      if (part.ok === false) return typeof part.error === 'string' ? { ok: false, error: part.error } : { ok: false, error: 'Invalid backup chunk. Prepare the backup again.' }
      if (part.ok !== true || typeof part.chunk !== 'string' || !Number.isSafeInteger(part.next) || !part.chunk.length || part.next !== source.length + part.chunk.length || part.next > prepared.length) {
        return { ok: false, error: 'Invalid backup chunk. Prepare the backup again.' }
      }
      source += part.chunk
    }
    return { ok: true, source }
  } finally {
    await options.release(prepared.id)
  }
}
