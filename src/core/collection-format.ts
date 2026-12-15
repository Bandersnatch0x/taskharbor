export const COLLECTION_FORMAT = 'taskharbor.collection'

export function isCollectionFormat(value: unknown): boolean {
  return value === COLLECTION_FORMAT || value === 'simple-todo.collection'
}
