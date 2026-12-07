import { DUE_FILTERS, SORTS, VIEWS, type Prefs } from '../core/prefs.ts'
import { PRIORITIES } from '../core/types.ts'
import type { UiState } from './state.ts'
import { taskQuery, toggled } from './task-query.ts'

const sameTag = (left: string, right: string) => left.toLowerCase() === right.toLowerCase()

// DOM values are untrusted; only validated choices may enter the preferences queue.
export function preferenceChange(
  state: Pick<UiState, 'prefs' | 'todos'>,
  action: string,
  value: string
): Partial<Prefs> | undefined {
  const { prefs } = state
  switch (action) {
    case 'tab': {
      const view = VIEWS.find(entry => entry === value)
      return view && { view }
    }
    case 'sort': {
      const sort = SORTS.find(entry => entry === value)
      return sort && { sort }
    }
    case 'filter-due': {
      const due = DUE_FILTERS.find(entry => entry === value)
      return due && { due }
    }
    case 'filter-priority': {
      const priority = PRIORITIES.find(entry => entry === value)
      return priority && { hiddenPriorities: toggled(prefs.hiddenPriorities, priority) }
    }
    case 'filter-project': return { hiddenProjects: toggled(prefs.hiddenProjects, value) }
    case 'filter-tag': {
      const tags = prefs.tags.filter(tag => !sameTag(tag, value))
      return { tags: tags.length === prefs.tags.length ? [...tags, value] : tags }
    }
    case 'filter-tags-clear': return { tags: [] }
    case 'tag': return { tags: prefs.tags.some(tag => sameTag(tag, value)) ? [] : [value] }
    case 'filter-all':
    case 'filter-none': {
      const hidden = action === 'filter-none'
      if (value === 'projects') return { hiddenProjects: hidden ? taskQuery(state).projects : [] }
      if (value === 'priorities') return { hiddenPriorities: hidden ? [...PRIORITIES] : [] }
      return undefined
    }
  }
}
