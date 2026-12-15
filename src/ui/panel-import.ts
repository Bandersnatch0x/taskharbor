import type { ImportResult, Outcome } from '../protocol.ts'

type ImportTransferResult = Outcome<ImportResult> | undefined

interface ImportTransferOptions {
  source: string
  chunkSize: number
  closed: () => boolean
  direct: (source: string) => Promise<ImportTransferResult>
  begin: (length: number) => Promise<unknown>
  append: (id: string, offset: number, chunk: string) => Promise<unknown>
  submit: (transferId: string) => Promise<ImportTransferResult>
  release: (id: string) => Promise<void>
  progress: (processed: number, total: number) => Promise<void>
}

/** Coordinates one panel import while keeping the temporary upload owned until release. */
export async function uploadImport(options: ImportTransferOptions): Promise<ImportTransferResult> {
  if (options.closed()) throw new Error('Panel closed')
  if (options.source.length <= options.chunkSize) return options.direct(options.source)

  const started: unknown = await options.begin(options.source.length)
  if (!started || typeof started !== 'object' || Array.isArray(started)) {
    return { ok: false, error: 'Invalid import preparation response.' }
  }
  const preparation = started as Record<string, unknown>
  if (preparation.ok === false) {
    return typeof preparation.error === 'string'
      ? { ok: false, error: preparation.error }
      : { ok: false, error: 'Invalid import preparation response.' }
  }
  if (preparation.ok !== true || typeof preparation.id !== 'string' || !preparation.id) {
    return { ok: false, error: 'Invalid import preparation response.' }
  }
  const id = preparation.id

  try {
    if (!Number.isSafeInteger(preparation.length) || preparation.length !== options.source.length) {
      return { ok: false, error: 'Invalid import preparation response.' }
    }
    for (let offset = 0; offset < options.source.length; offset += options.chunkSize) {
      await options.progress(offset, options.source.length)
      if (options.closed()) throw new Error('Panel closed')
      const chunk = options.source.slice(offset, offset + options.chunkSize)
      const appended: unknown = await options.append(id, offset, chunk)
      if (!appended || typeof appended !== 'object' || Array.isArray(appended)) {
        return { ok: false, error: 'Invalid import acknowledgement. Nothing was submitted.' }
      }
      const acknowledgement = appended as Record<string, unknown>
      if (acknowledgement.ok === false) {
        return typeof acknowledgement.error === 'string'
          ? { ok: false, error: acknowledgement.error }
          : { ok: false, error: 'Invalid import acknowledgement. Nothing was submitted.' }
      }
      if (acknowledgement.ok !== true || typeof acknowledgement.received !== 'number' ||
          !Number.isSafeInteger(acknowledgement.received) || acknowledgement.received !== offset + chunk.length) {
        return { ok: false, error: 'Invalid import acknowledgement. Nothing was submitted.' }
      }
    }
    if (options.closed()) throw new Error('Panel closed')
    return await options.submit(id)
  } finally {
    await options.release(id)
  }
}
