import { dayOf } from '../core/deadline.ts'
import type { Todo } from '../core/types.ts'
import { currentList, EMPTY_FORM, formOf, type TaskForm, type UiState } from './state.ts'
import { parseQuickEntry, quickReferencesReady, quickTargetReady, type QuickReferenceCategory } from './quick-entry.ts'
import { projectKey, targetKey } from '../core/binding.ts'
import { selectProject, selectWorkspace } from './target.ts'

type Scope = 'add' | 'edit'

// A save owns a specific editor opening and value, rather than a DOM node or task id alone.
export function panelSession(state: UiState, draftChanged: () => void) {
  let closed = false
  let opening = 0
  let draftRevision = 0
  const saves = new Map<Scope, object>()
  let rename: { id: string; before: string; value: string } | undefined

  function form(scope: string): TaskForm | null {
    if (scope === 'add') return state.quick?.form ?? state.draft
    if (scope === 'edit' && state.row?.kind === 'edit') return state.row.form
    return null
  }
  function change(scope: string, patch: Partial<TaskForm>): void {
    if (closed) return
    const current = form(scope)
    if (!current) return
    if (scope === 'add') {
      if (state.quick) {
        if (!saves.has('add')) state.quick.form = { ...current, ...patch }
        return
      }
      draftRevision++
      state.draft = { ...current, ...patch }
      draftChanged()
    } else if (state.row?.kind === 'edit') state.row = { ...state.row, form: { ...current, ...patch } }
  }
  function close(scope: string): boolean {
    if (closed || scope !== 'add' && scope !== 'edit' || saves.has(scope)) return false
    opening++
    if (scope === 'add') {
      state.adding = false
      state.quick = undefined
    }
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
    toggleQuick(now: number) {
      if (closed || !state.adding || saves.has('add')) return false
      state.quick = state.quick ? undefined : parseQuickEntry('', now, state)
      state.popover = null
      return true
    },
    quickSource(source: string) {
      if (closed || !state.quick || saves.has('add') || source === state.quick.source) return
      state.quick = parseQuickEntry(source, state.quick.now, state)
      state.popover = null
    },
    quickList(list: string) {
      if (!closed && state.quick && !saves.has('add') && state.prefs.lists.some(row => row.id === list)) state.quick.list = list
    },
    quickChoice(category: QuickReferenceCategory, value: string) {
      const quick = state.quick
      const reference = quick?.references[category]
      if (closed || !quick || !reference || reference.resolved || !value || saves.has('add')) return
      const choice = reference.choices[Number(value)]
      if (value === 'keep') {
        const [title, ...body] = quick.form.text.split('\n')
        quick.form = { ...quick.form, text: [[title, reference.token].filter(Boolean).join(' '), ...body].join('\n') }
        quick.unrecognized.push(reference.token)
      } else if (!choice) return
      else if (choice.kind === 'list') {
        if (!state.prefs.lists.some(list => list.id === choice.key)) return
        quick.list = choice.key
      } else if (choice.kind === 'workspace') {
        const binding = quick.form.binding
        if ((quick.references.target && !quick.references.target.resolved) ||
          (binding ? projectKey(binding.hostId, binding.projectId) !== choice.parent : quick.form.project || quick.form.custom)) return
        const parent = selectProject(quick.form, state.projects, choice.parent)
        const target = selectWorkspace(parent, state.projects, choice.key)
        if (target.binding?.kind !== 'workspace' || targetKey(target.binding.hostId, target.binding.projectId, target.binding.workspaceId) !== choice.key) return
        quick.form = target
      } else {
        const target = selectProject(quick.form, state.projects, choice.key)
        if (choice.kind === 'project' && (!target.binding || projectKey(target.binding.hostId, target.binding.projectId) !== choice.key)) return
        quick.form = target
      }
      reference.resolved = true
    },
    beginSave(scope: string) {
      if (closed || scope !== 'add' && scope !== 'edit' || saves.has(scope)) return
      const quick = scope === 'add' ? state.quick : undefined
      if (scope === 'add' && !state.adding ||
        quick && (!quickReferencesReady(quick) || !quickTargetReady(quick, state))) return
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
          if (scope === 'add' && !quick) {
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
