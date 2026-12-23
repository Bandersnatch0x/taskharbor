import { chooseTime, localInstants, localMinute, validDay, validReminderMinutes } from '../core/deadline.ts'
import { PRIORITIES } from '../core/types.ts'
import type { TaskForm, UiState, PickerField } from './state.ts'
import { defaultLaunchWorkspace, selectProject, selectWorkspace } from './target.ts'
import type { ValueControl } from './panel-events.tsx'
import type { QuickReferenceCategory } from './quick-entry.ts'

export interface PanelInputContext {
  state: UiState
  host: HTMLElement
  formIn: (scope: string) => TaskForm | null
  changeForm: (scope: string, patch: Partial<TaskForm>) => void
  setPrefs: (patch: Partial<UiState['prefs']>) => void
  publish: () => void
  loadReview: () => void
  syncText: (field: HTMLTextAreaElement | HTMLInputElement) => void
  inputText: (field: HTMLTextAreaElement) => void
  renameValue: (value: string) => void
  grow: (textarea: HTMLTextAreaElement) => void
  quickList: (list: string) => void
  quickChoice: (category: QuickReferenceCategory, value: string) => void
}

function changeDeadline(field: 'due' | 'deadline-local' | 'deadline-offset', value: string, scope: string, context: PanelInputContext): void {
  const form = context.formIn(scope)
  if (!form) return
  const deadline = form.deadline
  const local = deadline.kind === 'instant' ? localMinute(deadline.at) : deadline.kind === 'time' ? deadline.local : ''
  if (!value && field !== 'deadline-offset') {
    context.changeForm(scope, { remindBeforeMinutes: undefined, deadline: { kind: 'none' } })
  } else if (field === 'deadline-offset') {
    if (value && !localInstants(local).includes(Number(value))) return
    context.changeForm(scope, { deadline: value ? { kind: 'instant', at: Number(value) } : { kind: 'time', local } })
  } else {
    context.changeForm(scope, { deadline: field === 'due' ? { kind: 'day', day: value } : chooseTime(value) })
  }
  // Calendar edits follow the selected day so the edited task stays visible.
  if (scope === 'edit' && context.state.screen === 'calendar' && context.state.row?.kind === 'edit' && context.state.row.form.deadline.kind === 'day') {
    context.state.calendar = { day: context.state.row.form.deadline.day, undated: false }
  }
}

export function handlePanelInput(field: ValueControl, context: PanelInputContext): void {
  const { state } = context
  const scope = field.dataset.scope ?? ''
  switch (field.dataset.input) {
    case 'review-day':
      if (!validDay(field.value)) return
      state.review.day = field.value
      return context.loadReview()
    case 'search': {
      const searchClear = context.host.querySelector('#search-clear') as HTMLButtonElement | null
      state.search = field.value
      state.confirmClear = false
      if (searchClear) searchClear.hidden = field.value.length === 0
      return context.publish()
    }
    case 'task-title':
      if (field instanceof HTMLInputElement) context.syncText(field)
      return
    case 'text':
      if (field instanceof HTMLTextAreaElement && context.formIn(scope)) context.inputText(field)
      return
    case 'title':
      context.renameValue(field.value)
      if (field instanceof HTMLInputElement) field.size = Math.max(6, field.value.length)
      return
    case 'customProject':
      return context.changeForm(scope, { customProject: field.value })
    case 'tags':
      return context.changeForm(scope, { tags: field.value })
    case 'acceptance':
      if (field instanceof HTMLTextAreaElement) context.grow(field)
      return context.changeForm(scope, { acceptance: field.value })
    case 'due':
    case 'deadline-local':
      changeDeadline(field.dataset.input, field.value, scope, context)
      return context.publish()
  }
}

export function handlePickerSelection(field: PickerField, value: string, scope: string, taskId: string | undefined, context: PanelInputContext): void {
  const { state } = context
  switch (field) {
    case 'priority': {
      const priority = PRIORITIES.find(entry => entry === value)
      if (priority) context.changeForm(scope, { priority })
      break
    }
    case 'remind-before': {
      const minutes = value === '' ? undefined : Number(value)
      if (minutes === undefined || validReminderMinutes(minutes)) context.changeForm(scope, { remindBeforeMinutes: minutes })
      break
    }
    case 'deadline-offset':
      changeDeadline(field, value, scope, context)
      break
    case 'review-mode':
      if (value !== 'day' && value !== 'week') break
      state.review.mode = value
      return context.loadReview()
    case 'move-destination':
      if (state.row?.kind === 'move' && state.row.id === taskId) state.row = { ...state.row, destination: value }
      break
    case 'launch-agent':
    case 'launch-project':
    case 'launch-workspace':
      if (state.row?.kind === 'launch' && !state.row.busy && !state.row.preview) {
        const current = state.row
        state.row = {
          ...current,
          error: undefined,
          agent: field === 'launch-agent' ? value : current.agent,
          form: field === 'launch-project'
            ? defaultLaunchWorkspace(selectProject(current.form, state.projects, value || 'none'), state.projects, state.focusedWorkspaceId)
            : field === 'launch-workspace'
              ? selectWorkspace(current.form, state.projects, value)
              : current.form
        }
        if (field === 'launch-agent') context.setPrefs({ agentKind: value })
      }
      break
    case 'quick-list':
      if (state.quick) { context.quickList(value); context.publish() }
      return
    case 'quick-reference-target':
    case 'quick-reference-workspace': {
      if (!state.quick) break
      const category: QuickReferenceCategory = field === 'quick-reference-target' ? 'target' : 'workspace'
      context.quickChoice(category, value)
      context.publish()
      const next = context.host.querySelector<HTMLElement>('button[data-act^="pick-quick-reference-"]:not(:disabled)') ??
        context.host.querySelector<HTMLElement>('[data-input="quick-source"]')
      next?.focus({ preventScroll: true })
      return
    }
  }
  context.publish()
}
