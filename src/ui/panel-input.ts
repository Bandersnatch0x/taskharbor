import { chooseTime, localInstants, localMinute, validDay, validReminderMinutes } from '../core/deadline.ts'
import { PRIORITIES } from '../core/types.ts'
import type { TaskForm, UiState } from './state.ts'
import { defaultLaunchWorkspace, selectProject, selectWorkspace } from './target.ts'
import { validScope } from './scope.ts'

export type PanelInput = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

export interface PanelInputContext {
  state: UiState
  host: HTMLElement
  formIn: (scope: string) => TaskForm | null
  changeForm: (scope: string, patch: Partial<TaskForm>) => void
  setPrefs: (patch: Partial<UiState['prefs']>) => void
  closeTransientRow: () => void
  publish: () => void
  loadReview: () => void
  syncText: (field: HTMLTextAreaElement | HTMLInputElement) => void
  inputText: (field: HTMLTextAreaElement) => void
  renameValue: (value: string) => void
  grow: (textarea: HTMLTextAreaElement) => void
  focusField: (input: string, scope: string) => void
}

function changeDeadline(field: PanelInput, scope: string, context: PanelInputContext): void {
  const form = context.formIn(scope)
  if (!form) return
  const deadline = form.deadline
  const local = deadline.kind === 'instant' ? localMinute(deadline.at) : deadline.kind === 'time' ? deadline.local : ''
  const value = field.value
  if (!value && field.dataset.input !== 'deadline-offset') {
    context.changeForm(scope, { remindBeforeMinutes: undefined, deadline: { kind: 'none' } })
  } else if (field.dataset.input === 'deadline-offset') {
    if (value && !localInstants(local).includes(Number(value))) return
    context.changeForm(scope, { deadline: value ? { kind: 'instant', at: Number(value) } : { kind: 'time', local } })
  } else {
    context.changeForm(scope, { deadline: field.dataset.input === 'due' ? { kind: 'day', day: value } : chooseTime(value) })
  }
  // Calendar edits follow the selected day so the edited task stays visible.
  if (scope === 'edit' && context.state.screen === 'calendar' && context.state.row?.kind === 'edit' && context.state.row.form.deadline.kind === 'day') {
    context.state.calendar = { day: context.state.row.form.deadline.day, undated: false }
  }
  context.publish()
}

export function handlePanelInput(field: PanelInput, context: PanelInputContext): void {
  const { state } = context
  const scope = field.dataset.scope ?? ''
  switch (field.dataset.input) {
    case 'review-mode':
      if (field.value !== 'day' && field.value !== 'week') return
      state.review.mode = field.value
      return context.loadReview()
    case 'review-day':
      if (!validDay(field.value)) return
      state.review.day = field.value
      return context.loadReview()
    case 'language':
      if (field.value === 'auto' || field.value === 'en' || field.value === 'zh-CN') {
        context.setPrefs({ language: field.value })
        context.publish()
      }
      return
    case 'scope':
      if (validScope(field.value)) {
        context.setPrefs({ scope: field.value })
        context.closeTransientRow()
        state.confirmClear = false
        context.publish()
      }
      return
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
    case 'remind-before': {
      const minutes = field.value === '' ? undefined : Number(field.value)
      if (minutes !== undefined && !validReminderMinutes(minutes)) return
      context.changeForm(scope, { remindBeforeMinutes: minutes })
      return context.publish()
    }
    case 'due':
    case 'deadline-local':
    case 'deadline-offset':
      return changeDeadline(field, scope, context)
    case 'project':
    case 'workspace': {
      const form = context.formIn(scope)
      if (!form) return
      const next = field.dataset.input === 'project' ? selectProject(form, state.projects, field.value) : selectWorkspace(form, state.projects, field.value)
      context.changeForm(scope, next)
      context.publish()
      if (next.custom) context.focusField('customProject', scope)
      return
    }
    case 'priority': {
      const priority = PRIORITIES.find(entry => entry === field.value)
      if (!priority) return
      context.changeForm(scope, { priority })
      return context.publish()
    }
    case 'launch-agent':
    case 'launch-project':
    case 'launch-workspace':
      if (state.row?.kind === 'launch' && !state.row.busy && !state.row.preview) {
        const current = state.row
        state.row = {
          ...current,
          error: undefined,
          agent: field.dataset.input === 'launch-agent' ? field.value : current.agent,
          form: field.dataset.input === 'launch-project'
            ? defaultLaunchWorkspace(selectProject(current.form, state.projects, field.value || 'none'), state.projects, state.focusedWorkspaceId)
            : field.dataset.input === 'launch-workspace'
              ? selectWorkspace(current.form, state.projects, field.value)
              : current.form
        }
        if (field.dataset.input === 'launch-agent') context.setPrefs({ agentKind: field.value })
        context.publish()
      }
      return
  }
}
