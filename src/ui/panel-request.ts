import type { Outcome } from '../protocol.ts'

/** Convert host/plugin failures into the message shape shown by the panel. */
export function report(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Keep rejected host promises inside the panel's explicit outcome contract. */
export async function ask<T extends object>(request: Promise<Outcome<T>>): Promise<Outcome<T>> {
  try { return await request }
  catch (error) { return { ok: false, error: report(error) } }
}

export function unwrap<Value extends object>(result: Outcome<Value>): Value {
  if (!result.ok) throw new Error(result.error)
  return result
}
