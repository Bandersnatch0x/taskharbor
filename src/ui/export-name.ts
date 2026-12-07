/** Build a readable, path-safe name for a user-visible export. */
export function exportFileName(title: string): string {
  const base = title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/gu, '-')
    .replace(/\s+/gu, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/[. ]+$/gu, '')
  const safeBase = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/u.test(base)
    ? `taskharbor-${base}`
    : base
  return `${safeBase && safeBase !== '.' && safeBase !== '..' ? safeBase : 'to-dos'}.md`
}
