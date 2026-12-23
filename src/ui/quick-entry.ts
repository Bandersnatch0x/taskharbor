import { projectKey, targetKey } from '../core/binding.ts'
import { addDays, chooseTime, dayOf, daysBetween, localInstants, validDay, validReminderMinutes } from '../core/deadline.ts'
import { currentList } from '../core/prefs.ts'
import { cleanTags } from '../core/todo-decoder.ts'
import { PRIORITIES, type Priority } from '../core/types.ts'
import { EMPTY_FORM, type TaskForm, type UiState } from './state.ts'
import { projectChoices } from './task-query.ts'
import { boundProject, boundWorkspace, choiceName, LABEL_PREFIX, workspaceLabel } from './target.ts'

type DirectoryState = Pick<UiState, 'prefs' | 'projects' | 'projectLabels' | 'todos'>
type Choice = { kind: 'list' | 'label' | 'project'; key: string; label: string } |
  { kind: 'workspace'; key: string; label: string; parent: string }
export type QuickReference = { token: string; choices: Choice[]; resolved?: true }
export const QUICK_REFERENCE_CATEGORIES = ['target', 'workspace'] as const
export type QuickReferenceCategory = (typeof QUICK_REFERENCE_CATEGORIES)[number]
export type QuickReferences = Partial<Record<QuickReferenceCategory, QuickReference>>
export type QuickEntry = {
  source: string
  now: number
  form: TaskForm
  list: string
  unrecognized: string[]
  references: QuickReferences
}

type ClockTime = { time: string; nextDay: boolean }
type Marker = { kind: 'target' | 'workspace' | 'tag'; value: string } |
  { kind: 'priority'; value: Priority } | { kind: 'reminder'; value: number } |
  { kind: 'deadline'; day?: string; clock?: ClockTime } | { kind: 'unknown' }

const RELATIVE_DAYS: Record<string, number> = {
  今天: 0, 明天: 1, 后天: 2, today: 0, tomorrow: 1, 'day after tomorrow': 2
}
const WEEKDAYS = /^(?:(下)?(?:周|星期)([一二三四五六日天])|(next )?(mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?))$/
const CLOCK = /^(?:(上午|下午|晚上)\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/
const LOCAL_DATE_CLOCK = /^(今天|明天|后天|(?:下)?(?:周|星期)[一二三四五六日天]|\d{4}-\d{2}-\d{2}T)(.+)$/i
const PRIORITY_ALIASES: Record<string, Priority> = { 紧急: 'urgent', 高: 'high', 中: 'medium', 低: 'low' }

function dateToken(value: string, today: string): string | undefined {
  if (validDay(value)) return value
  if (Object.hasOwn(RELATIVE_DAYS, value)) return addDays(today, RELATIVE_DAYS[value])
  const weekday = WEEKDAYS.exec(value)
  if (!weekday) return
  const wanted = weekday[2] ? '一二三四五六日'.indexOf(weekday[2] === '天' ? '日' : weekday[2]) :
    ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].indexOf(weekday[4].slice(0, 3))
  const current = (new Date(today + 'T00:00Z').getUTCDay() + 6) % 7
  const delta = wanted - current
  return addDays(today, weekday[1] || weekday[3] || delta < 0 ? delta + 7 : delta)
}

function clockToken(value: string): ClockTime | undefined {
  const match = CLOCK.exec(value)
  if (!match) return
  const [, prefix, rawHour, rawMinute, suffix] = match
  if ((!rawMinute && !prefix && !suffix) || (prefix && suffix)) return
  const hour = Number(rawHour)
  const minute = Number(rawMinute ?? '00')
  const period = prefix || suffix
  if (minute > 59 || (period ? hour < 1 || hour > 12 : hour > 23)) return
  const nextDay = prefix === '晚上' && hour === 12
  const afternoon = !nextDay && ['下午', '晚上', 'pm'].includes(period)
  const hours = period ? hour % 12 + (afternoon ? 12 : 0) : hour
  const time = String(hours).padStart(2, '0') + ':' + String(minute).padStart(2, '0')
  return { time, nextDay }
}

function markerOf(token: string, today: string): Marker | undefined {
  const folded = token.toLowerCase()
  const workspace = /^\/workspace (\S+)$/i.exec(token)
  if (workspace) return { kind: 'workspace', value: workspace[1] }
  if (/^@[\p{L}\p{N}_.\/:\\-]+$/u.test(token)) return { kind: 'target', value: token.slice(1) }
  if (/^#[\p{L}\p{N}_-]+$/u.test(token) && !/^#\d+$/.test(token)) return { kind: 'tag', value: token }
  if (folded.startsWith('!')) {
    const value = folded.slice(1)
    const priority = PRIORITIES.find(entry => entry === value) ??
      (Object.hasOwn(PRIORITY_ALIASES, value) ? PRIORITY_ALIASES[value] : undefined)
    if (priority) return { kind: 'priority', value: priority }
  }
  const reminder = /^(?:提前\s*|remind )(\d+)\s*(m|h|d|分钟|小时|天)$/.exec(folded)
  if (reminder) {
    const minutes = Number(reminder[1]) * (['d', '天'].includes(reminder[2]) ? 1440 : ['h', '小时'].includes(reminder[2]) ? 60 : 1)
    return validReminderMinutes(minutes) ? { kind: 'reminder', value: minutes } : { kind: 'unknown' }
  }
  const day = dateToken(folded, today)
  if (day && validDay(day)) return { kind: 'deadline', day }
  const clock = clockToken(folded)
  if (clock) return { kind: 'deadline', clock }
  const combined = LOCAL_DATE_CLOCK.exec(folded)
  if (combined) {
    const combinedDay = dateToken(combined[1].replace(/t$/, ''), today)
    const combinedClock = clockToken(combined[2].trim())
    if (validDay(combinedDay) && combinedClock) return { kind: 'deadline', day: combinedDay, clock: combinedClock }
  }
  if (/^\S+$/.test(token) && /^(?:[#@!~\/]|提前|(?:今天|明天|后天|下?周|上午|下午|晚上)\S|\d{4}-\d{2}-\d{2}|\d{1,2}:)/.test(token)) return { kind: 'unknown' }
}

function choicesOf(marker: Extract<Marker, { kind: 'target' | 'workspace' | 'tag' }>, state: DirectoryState): Choice[] {
  const matches = (value: string | null) => value?.toLowerCase() === marker.value.toLowerCase()
  const { projects } = state
  const projectName = (p: DirectoryState['projects'][number]) => choiceName(p, projects.filter(peer => peer.hostId === p.hostId))
  if (marker.kind === 'workspace') return projects.flatMap(p => p.workspaces
    .filter(w => matches(w.name) || matches(w.branch) || matches(w.path))
    .map(w => ({ kind: 'workspace', key: targetKey(p.hostId, p.id, w.id), parent: projectKey(p.hostId, p.id),
      label: projectName(p) + ' › ' + workspaceLabel(w, p.workspaces) + ' · ' + p.hostId })))
  return [
    ...state.prefs.lists.filter(list => matches(list.title)).map(list => ({ kind: 'list' as const, key: list.id, label: list.title })),
    ...projectChoices(state).filter(matches).map(label => ({ kind: 'label' as const, key: LABEL_PREFIX + label, label })),
    ...projects.filter(p => matches(p.name) || matches(p.path)).map(p => ({
      kind: 'project' as const, key: projectKey(p.hostId, p.id), label: projectName(p) + ' · ' + p.hostId
    }))
  ]
}

export function parseQuickEntry(source: string, now: number, state: DirectoryState): QuickEntry {
  const entry: QuickEntry = { source, now, form: { ...EMPTY_FORM, text: source }, list: currentList(state.prefs).id, unrecognized: [], references: {} }
  if (/[\r\n]/.test(source)) return entry
  const today = dayOf(now)
  const words = [...source.matchAll(/\S+/g)]
  const suffix: { token: string; marker: Marker }[] = []
  let end = words.length
  while (end > 0) {
    const last = words[end - 1]
    let found = false
    for (let start = Math.max(0, end - 4); start < end; start++) {
      const token = source.slice(words[start].index, last.index + last[0].length)
      const marker = markerOf(token.replace(/\s+/g, ' '), today)
      if (!marker) continue
      suffix.push({ token, marker })
      end = start
      found = true
      break
    }
    if (!found) break
  }
  suffix.reverse()
  let day: string | undefined
  let clock: ClockTime | undefined
  let priority: Priority | undefined
  let reminder: { index: number; value: number } | undefined
  const tags: string[] = []
  const kept = new Set<number>()
  const { form } = entry
  suffix.forEach(({ token, marker }, index) => {
    switch (marker.kind) {
      case 'target':
      case 'workspace': {
        if (entry.references[marker.kind]) break
        const choices = choicesOf(marker, state)
        if (!choices.length) break
        entry.references[marker.kind] = { token, choices }
        return
      }
      case 'tag': tags.push(marker.value); return
      case 'priority':
        if (priority !== undefined) break
        priority = marker.value
        return
      case 'deadline':
        if ((day && marker.day) || (clock && marker.clock)) break
        day ??= marker.day
        clock ??= marker.clock
        return
      case 'reminder':
        if (reminder) break
        reminder = { index, value: marker.value }
        return
    }
    kept.add(index)
  })
  if (clock) {
    const { time, nextDay } = clock
    let local = (day && nextDay ? addDays(day, 1) : (day ?? today)) + 'T' + time
    const instants = localInstants(local)
    if (!day && instants.length && instants.every(at => at <= now)) local = addDays(today, 1) + 'T' + time
    form.deadline = chooseTime(local)
    form.remindBeforeMinutes = reminder?.value
  } else {
    if (day) form.deadline = { kind: 'day', day }
    if (reminder) kept.add(reminder.index)
  }
  entry.unrecognized = suffix.filter((_, index) => kept.has(index)).map(item => item.token)
  const title = end ? source.slice(0, words[end - 1].index + words[end - 1][0].length).trim() : ''
  form.text = [title, ...entry.unrecognized].filter(Boolean).join(' ')
  form.tags = cleanTags(tags).join(', ')
  form.priority = priority ?? EMPTY_FORM.priority
  return entry
}

export function quickTargetReady(entry: QuickEntry, state: DirectoryState): boolean {
  const { binding } = entry.form
  return state.prefs.lists.some(list => list.id === entry.list) &&
    (!binding || (binding.kind === 'project' ? !!boundProject(state.projects, binding) : !!boundWorkspace(state.projects, binding)))
}

export function quickReferencesReady(entry: Pick<QuickEntry, 'references'>): boolean {
  return QUICK_REFERENCE_CATEGORIES.every(category => {
    const reference = entry.references[category]
    return !reference || reference.resolved === true
  })
}

export function quickDeadlinePast(entry: QuickEntry, now: number): boolean {
  const { deadline } = entry.form
  return deadline.kind === 'instant' ? deadline.at <= now :
    deadline.kind === 'day' && !!deadline.day && daysBetween(dayOf(now), deadline.day) < 0
}
