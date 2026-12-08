import { UNDO_NOTICE_MS, type Toast, type UiState } from './state.ts'
import type { TodoUndo } from '../core/todo-changes.ts'

const NOTICE_MS = 4000

type NoticeState = Pick<UiState, 'toast' | 'undoReceipts'>
export function panelNotices(state: NoticeState, publish: () => void) {
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const undoTimers = new Map<string, ReturnType<typeof setTimeout>>()

  function dismiss(): void {
    if (stopped) return
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    state.toast = null
    publish()
  }

  function dismissUndo(token?: string): void {
    if (stopped) return
    const target = token ?? state.undoReceipts.at(-1)?.token
    if (!target) return
    const pending = undoTimers.get(target)
    if (pending !== undefined) clearTimeout(pending)
    undoTimers.delete(target)
    state.undoReceipts = state.undoReceipts.filter(receipt => receipt.token !== target)
    if (state.toast?.undoToken === target) state.toast = null
    publish()
  }

  function show(tone: Toast['tone'], text: string, undo?: TodoUndo, values?: Toast['values']): void {
    if (stopped) return
    clearTimeout(timer)
    const isNewUndo = undo && !state.undoReceipts.some(receipt => receipt.token === undo.token)
    const message: Toast = { tone, text, values, ...(undo && (isNewUndo || tone !== 'danger') ? { undoToken: undo.token } : {}) }
    state.toast = message
    if (isNewUndo) {
      state.undoReceipts = [...state.undoReceipts, { ...undo, tone, text, values, expiresAt: Date.now() + UNDO_NOTICE_MS }]
      undoTimers.set(undo.token, setTimeout(() => {
        if (stopped) return
        undoTimers.delete(undo.token)
        state.undoReceipts = state.undoReceipts.filter(receipt => receipt.token !== undo.token)
        if (state.toast === message && tone !== 'danger') state.toast = null
        publish()
      }, UNDO_NOTICE_MS))
    }
    timer = tone === 'danger' ? undefined : setTimeout(() => {
      if (stopped || state.toast !== message) return
      timer = undefined
      state.toast = null
      publish()
    }, undo ? UNDO_NOTICE_MS : NOTICE_MS)
    publish()
  }

  function stop(): void {
    stopped = true
    if (timer !== undefined) clearTimeout(timer)
    for (const pending of undoTimers.values()) clearTimeout(pending)
    undoTimers.clear()
    timer = undefined
  }

  return { show, dismiss, dismissUndo, removeUndo: dismissUndo, stop }
}
