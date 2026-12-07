import { dayOf } from '../core/deadline.ts'
import type { Todo } from '../core/types.ts'
import { currentList, EMPTY_FORM, formOf, type TaskForm, type UiState } from './state.ts'

type Scope = 'add' | 'edit'

// A save owns a specific editor opening and value, rather than a DOM node or task id alone.
export function panelSession(state: UiState, draftChanged: () => void) {
  let closed = false
  let opening = 0
  let draftRevision = 0
  const saves = new Map<Scope, object>()
  let rename: { id: string; before: string; value: string } | undefined

  function form(scope: string): TaskForm | null {
    if (scope === 'add') return state.draft
    if (scope === 'edit' && state.row?.kind === 'edit') return state.row.form
    return null
  }
  function change(scope: string, patch: Partial<TaskForm>): void {
    if (closed) return
    const current = form(scope)
    if (!current) return
    if (scope === 'add') {
      draftRevision++
      state.draft = { ...current, ...patch }
      draftChanged()
    } else if (state.row?.kind === 'edit') state.row = { ...state.row, form: { ...current, ...patch } }
  }
  function close(scope: string): boolean {
    if (closed || scope !== 'add' && scope !== 'edit' || saves.has(scope)) return false
    opening++
    if (scope === 'add') state.adding = false
    else if (state.row?.kind === 'edit') state.row = null
    return true
  }
  function openAdd(): boolean {
    if (closed || state.row?.kind === 'edit' || state.row?.kind === 'launch') return false
    if (state.adding) return true
    opening++
    if (state.screen === 'review') state.screen = 'tasks'
    if (state.screen === 'calendar' && !state.calendar.undated && !state.draft.text.trim() && state.draft.deadline.kind === 'none') {
      change('add', { deadline: { kind: 'day', day: state.calendar.day } })
    }
    state.adding = true
    state.row = null
    state.popover = null
    return true
  }
  function openEdit(task: Todo, purpose: 'task' | 'repair-target' = 'task'): boolean {
    if (closed || state.adding || task.archivedAt !== undefined && purpose !== 'repair-target' || state.row?.kind === 'edit' || state.row?.kind === 'launch' && state.row.busy) return false
    opening++
    state.row = { kind: 'edit', id: task.id, before: task, form: formOf(task) }
    state.popover = null
    return true
  }
  return {
    form, change, close, openAdd, openEdit,
    beginSave(scope: string) {
      if (closed || scope !== 'add' && scope !== 'edit' || saves.has(scope)) return
      const value = form(scope)
      if (!value) return
      const editor = opening
      const serialized = JSON.stringify(value)
      const token = {}
      saves.set(scope, token)
      state.savingForms = [...saves.keys()]
      return {
        value,
        finish(saved: boolean): void {
          if (saves.get(scope) !== token) return
          saves.delete(scope)
          if (closed) return
          state.savingForms = [...saves.keys()]
          if (!saved || editor !== opening || serialized !== JSON.stringify(form(scope))) return
          if (scope === 'add') {
            state.draft = { ...EMPTY_FORM }
            draftRevision++
            draftChanged()
          }
          close(scope)
        },
      }
    },
    draftVersion: () => draftRevision,
    restoreDraft(version: number, draft: TaskForm) {
      if (closed || draftRevision !== version) return false
      state.draft = draft
      return true
    },
    startRename() {
      if (closed) return
      const list = currentList(state.prefs)
      rename = { id: list.id, before: list.title, value: list.title }
      state.renaming = true
      state.popover = null
    },
    renameValue(value: string) { if (rename) rename.value = value },
    finishRename(keep: boolean) {
      const result = rename
      rename = undefined
      state.renaming = false
      return keep ? result : undefined
    },
    search(on: boolean) {
      state.searching = on
      if (!on) state.search = ''
      if (on && state.screen === 'review') state.screen = 'tasks'
      state.popover = null
    },
    screen(value: UiState['screen']) {
      state.screen = value
      state.calendarOpen = value === 'calendar'
      state.popover = null
      state.confirmClear = false
    },
    calendarDay(day: string = dayOf(Date.now()), undated = false) {
      state.calendar = { day, undated }
      state.confirmClear = false
    },
    menu(value: UiState['popover']) {
      state.popover = state.popover === value ? null : value
      if (state.row?.kind === 'menu') state.row = null
      state.activityOpen = false
      state.remindersOpen = false
    },
    center(kind: 'activity' | 'reminders') {
      const next = kind === 'activity' ? !state.activityOpen : !state.remindersOpen
      state.activityOpen = kind === 'activity' && next
      state.remindersOpen = kind === 'reminders' && next
      state.popover = null
      if (state.row?.kind === 'menu') state.row = null
      return next
    },
    stop() { closed = true },
  }
}
