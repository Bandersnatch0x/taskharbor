import type { Snapshot } from './backup.ts'

export async function readSnapshot<Value>(snapshot: Snapshot<Value>, read: (id: string, offset: number) => Promise<{ chunk: string; next: number }>, release: (id: string) => Promise<void>): Promise<Value> {
  if ('value' in snapshot) return snapshot.value
  const { id, length } = snapshot.transfer
  let source = ''
  try {
    while (source.length < length) {
      const part = await read(id, source.length)
      if (!part.chunk.length || part.next !== source.length + part.chunk.length || part.next > length) throw new Error('Invalid snapshot chunk. Refresh the data again.')
      source += part.chunk
    }
    return JSON.parse(source)
  } finally { await release(id) }
}
