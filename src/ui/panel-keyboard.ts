import { calendarKey } from '../core/calendar.ts'
import { validDay } from '../core/deadline.ts'
import type { UiState } from './state.ts'
import { menuFocusIndex } from './menu-focus.ts'

export type KeyboardFocusAction = { act: string; id?: string; value?: string }

export interface PanelKeyboardContext {
  state: UiState
  textCommands: { key: (event: KeyboardEvent) => void }
  menuOrigin: () => KeyboardFocusAction | undefined
  focusAction: (action: KeyboardFocusAction | undefined) => void
  publish: () => void
  selectCalendarDay: (day: string, focus?: boolean) => void
  nudgeFromGrip: (id: string, direction: 'up' | 'down') => void
  endRename: (keep: boolean) => void
  setSearching: (on: boolean) => void
  closeCenters: (restoreFocus?: boolean) => void
  dismissRemoved: () => void
  dismissMenus: () => void
  dismissRow: () => void
  closeAddForm: () => void
  dismissClear: () => void
  submitForm: (scope: string) => void
}

export function handlePanelKeyboard(event: KeyboardEvent, context: PanelKeyboardContext): void {
  const { state } = context
  context.textCommands.key(event)
  if (event.defaultPrevented) return

  const target = event.target as HTMLElement
  const menu = target.closest('.popover[role="menu"]')
  if (event.key === 'Tab' && state.popover?.startsWith('pick-') &&
      (menu?.matches('.picker-popover') || target.matches('.picker-trigger[aria-expanded="true"]'))) {
    context.dismissMenus()
    return
  }
  if (menu && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    const items = [...menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
    const current = items.indexOf(target as HTMLButtonElement)
    const next = menuFocusIndex(items.length, current, event.key)
    event.preventDefault()
    if (next !== undefined) items[next].focus()
    return
  }

  const day = target.dataset?.calendarDay
  if (day && validDay(day)) {
    const next = calendarKey(day, event.key)
    if (next) {
      event.preventDefault()
      context.selectCalendarDay(next, true)
      return
    }
  }

  const grip = target.closest<HTMLElement>('[data-drag]')
  if (grip?.dataset.drag && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    event.preventDefault()
    context.nudgeFromGrip(grip.dataset.drag, event.key === 'ArrowUp' ? 'up' : 'down')
    return
  }

  if (target.dataset?.input === 'title' && (event.key === 'Enter' || event.key === 'Escape')) {
    if (event.isComposing) return
    event.preventDefault()
    context.endRename(event.key === 'Enter')
    return
  }
  if (event.key === 'Escape' && target.id === 'search') {
    context.setSearching(false)
    context.focusAction({ act: 'search-toggle' })
    return
  }
  if (event.key === 'Escape') {
    if (state.activityOpen || state.remindersOpen) {
      event.preventDefault()
      context.closeCenters(true)
      return
    }
    if (state.confirmRemoved) {
      event.preventDefault()
      context.dismissRemoved()
      return
    }
    if (state.confirmClear) {
      event.preventDefault()
      context.dismissClear()
      return
    }
    if (state.popover !== null || state.row?.kind === 'menu') {
      event.preventDefault()
      context.dismissMenus()
      return
    }
    if (state.row !== null) {
      event.preventDefault()
      context.dismissRow()
    } else if (state.adding) {
      context.closeAddForm()
    }
    return
  }
  if (event.key === 'Enter' && !event.isComposing && (event.metaKey || event.ctrlKey) &&
    (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) && target.closest('.form') && target.dataset.scope) {
    event.preventDefault()
    context.submitForm(target.dataset.scope)
    return
  }
  if (event.key === 'Enter' && !event.isComposing && target instanceof HTMLInputElement &&
    (target.dataset.input === 'customProject' || target.dataset.input === 'tags')) {
    context.submitForm(target.dataset.scope ?? '')
  }
}
