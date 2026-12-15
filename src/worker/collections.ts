import type { JsonValue, StorageApi } from 'orca'
import { randomUUID } from 'node:crypto'
import { COLLECTION_FORMAT, isCollectionFormat } from '../core/collection-format.ts'

export const COLLECTION_KEYS = new Set(['todos', 'prefs', 'activity', 'launches', 'inbox-receipt'])
const CHUNK_UNITS = 32 * 1024
const VALUE_BYTES = 256 * 1024
const MAX_CHUNKS = 160
const REVISION = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const OWNED_CHUNK = /^collection:(todos|prefs|activity|launches):[0-9a-f-]{36}:\d+$/
interface Index { format: typeof COLLECTION_FORMAT; revision: string; chunks: number; units: number }

function indexOf(raw: JsonValue | null): Index | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !isCollectionFormat(raw.format)) return undefined
  if (typeof raw.revision !== 'string' || !REVISION.test(raw.revision) || typeof raw.chunks !== 'number' || !Number.isSafeInteger(raw.chunks) || raw.chunks < 1 || raw.chunks > MAX_CHUNKS || typeof raw.units !== 'number' || !Number.isSafeInteger(raw.units) || raw.units < 1 || Math.ceil(raw.units / CHUNK_UNITS) !== raw.chunks) throw new Error('Invalid collection index. Stored data was not changed.')
  return { format: COLLECTION_FORMAT, revision: raw.revision, chunks: raw.chunks, units: raw.units }
}

function chunkKey(key: string, index: Index, part: number): string {
  return `collection:${key}:${index.revision}:${part}`
}

export function collections(storage: StorageApi) {
  async function decode(key: string, raw: JsonValue | null): Promise<JsonValue | null> {
    const index = indexOf(raw)
    let value = raw
    if (index) {
      const parts: string[] = []
      for (let part = 0; part < index.chunks; part++) {
        const chunk = await storage.get(chunkKey(key, index, part))
        const expected = Math.min(CHUNK_UNITS, index.units - part * CHUNK_UNITS)
        if (typeof chunk !== 'string' || chunk.length !== expected) throw new Error(`Collection ${key} has a missing or invalid chunk. No empty replacement was created.`)
        parts.push(chunk)
      }
      value = JSON.parse(parts.join(''))
    }
    if (key !== 'prefs' && value !== null && !Array.isArray(value)) throw new Error(`Collection ${key} is invalid. No empty replacement was created.`)
    return value
  }

  return {
    read: async (key: string): Promise<JsonValue | null> => decode(key, await storage.get(key)),
    decode,
    async stage(key: string, value: JsonValue): Promise<JsonValue> {
      if (!COLLECTION_KEYS.has(key)) throw new Error('Invalid collection key.')
      const source = JSON.stringify(value)
      if (new TextEncoder().encode(source).length <= VALUE_BYTES) return value
      const index: Index = { format: COLLECTION_FORMAT, revision: randomUUID(), chunks: Math.ceil(source.length / CHUNK_UNITS), units: source.length }
      if (index.chunks > MAX_CHUNKS) throw new Error('Collection exceeds Orca storage capacity. Nothing was committed.')
      for (let part = 0; part < index.chunks; part++) await storage.set(chunkKey(key, index, part), source.slice(part * CHUNK_UNITS, (part + 1) * CHUNK_UNITS))
      return { ...index }
    },
    async collect(): Promise<void> {
      const referenced = new Set<string>()
      for (const key of COLLECTION_KEYS) {
        const raw = await storage.get(key)
        const index = indexOf(raw)
        if (!index) {
          if (raw !== null && key !== 'prefs' && !Array.isArray(raw)) throw new Error(`Invalid collection ${key}; fragments were preserved.`)
          continue
        }
        for (let part = 0; part < index.chunks; part++) referenced.add(chunkKey(key, index, part))
      }
      for (const key of await storage.keys()) if (OWNED_CHUNK.test(key) && !referenced.has(key)) await storage.delete(key)
    }
  }
}
