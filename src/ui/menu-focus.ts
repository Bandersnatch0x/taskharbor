export function menuFocusIndex(length: number, current: number, key: string): number | undefined {
  if (length === 0) return undefined
  if (key === 'Home') return 0
  if (key === 'End') return length - 1
  if (current < 0 || current >= length) return key === 'ArrowUp' ? length - 1 : 0
  return (current + (key === 'ArrowDown' ? 1 : length - 1)) % length
}
