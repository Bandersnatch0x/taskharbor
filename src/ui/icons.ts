import { escapeHtml } from '../core/task-text.ts'

export const drawings = {
  plus: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8m-4-4h8"/>',
  close: '<circle cx="12" cy="12" r="8.5"/><path d="m9 9 6 6m0-6-6 6"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4 4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  circleCheck: '<circle cx="12" cy="12" r="9"/><path d="m7.5 12 3 3 6-6"/>',
  grip: '<path d="M8 5h.01M16 5h.01M8 12h.01M16 12h.01M8 19h.01M16 19h.01" stroke-width="3"/>',
  up: '<path d="m6 12 6-6 6 6m-12 6 6-6 6 6"/>',
  down: '<path d="m6 6 6 6 6-6m-12 6 6 6 6-6"/>',
  more: '<path d="m12 3 1.5 1.5L12 6l-1.5-1.5Zm0 7.5 1.5 1.5-1.5 1.5-1.5-1.5Zm0 7.5 1.5 1.5L12 21l-1.5-1.5Z"/>',
  chevron: '<path d="m7 10 5 5 5-5"/>',
  folder: '<path d="M3.5 7.5h6l2 2h9v8.8a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7z"/><path d="M3.5 8V5.7A1.7 1.7 0 0 1 5.2 4h3.4l2 2h8.2"/>',
  flag: '<path d="M5 21V4m0 1h13l-3 4 3 4H5"/>',
  agent: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 7V4m-3 8v2m6-2v2M2 12h2m16 0h2M9 19v2m6-2v2"/>',
  edit: '<path d="M4 17.5 16.8 4.7a2.1 2.1 0 0 1 3 3L7 20.5H4z"/><path d="m14.5 7 3 3M4 20.5h7"/>',
  trash: '<path d="M4 7h16m-13 0 1 13h8l1-13M9 7V4h6v3m-5 4v5m4-5v5"/>',
  undo: '<path d="M9 8 5 12l4 4M5 12h9a5 5 0 1 1 0 10" transform="translate(0 -2)"/>',
  external: '<path d="M13 5h6v6m0-6-9 9"/><path d="M17 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M8 3.5v4m8-4v4M4 10h16m-11 4h2m3 0h2m-7 3h2"/>',
  tag: '<path d="M4 5v6l9 9 7-7-9-9H5a1 1 0 0 0-1 1Z"/><circle cx="8" cy="8" r="1"/>',
  archive: '<path d="M4 5h16v4H4zM6 9v10h12V9m-8 4h4"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".7"/><circle cx="4.5" cy="12" r=".7"/><circle cx="4.5" cy="18" r=".7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 18v3h16v-3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  move: '<path d="M4 12h15m-5-5 5 5-5 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10m12-7c0 4-5 2-7 5l-3 2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/>',
  refresh: '<path d="M19 8a7.5 7.5 0 0 0-13-2L4 8m0-4v4h4m-3 8a7.5 7.5 0 0 0 13 2l2-2m0 4v-4h-4"/>',
} as const

export type IconName = keyof typeof drawings

export function icon(name: IconName, className = ''): string {
  return `<svg class="icon ${escapeHtml(className)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${drawings[name]}</svg>`
}
