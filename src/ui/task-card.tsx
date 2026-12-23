/** @jsxImportSource react */
import { useLayoutEffect, useRef } from 'react'
import { Action, Markup } from './panel-events.tsx'
import { Glyph, Menu, Tool } from './panel-primitives.tsx'
import { Picker } from './panel-picker.tsx'
import { renderMarkdown } from '../core/task-text.ts'
import { dayOf, deadlineStatus, dueLabel, isDueSoon, localMinute, offsetLabel } from '../core/deadline.ts'
import { listOf, PRIORITY_LABELS } from '../core/todos.ts'
import { DEFAULT_LIST, type Todo } from '../core/types.ts'
import { effectiveLanguage, translator, type Language } from '../core/i18n.ts'
import { boundProject, boundWorkspace } from './target.ts'
import { launchLine } from './launch.ts'
import { groupLabel } from './scope.ts'
import { isLong, reviewSubmissionKey, taskCardModel, type TaskCardModel } from './task-card-model.ts'
import type { UiState } from './state.ts'

export { isLong } from './task-card-model.ts'

export function ageOf(createdAt: number, now: number, language: Language = 'en'): string {
  const elapsed = Math.floor((now - createdAt) / 60000)
  const t = translator(language)
  if (elapsed < 1) return t('now')
  for (const [limit, divisor, label] of [[60, 1, '{count}m ago'], [1440, 60, '{count}h ago'], [43200, 1440, '{count}d ago']] as const) {
    if (elapsed < limit) return t(label, { count: Math.floor(elapsed / divisor) })
  }
  return new Date(createdAt).toLocaleDateString(effectiveLanguage(language, typeof navigator === 'undefined' ? 'en' : navigator.language))
}

function Deadline({ task, now, language }: { task: Todo; now: number; language: Language }) {
  const t = translator(language)
  if (task.deadlineAt === undefined && !task.due) return null
  const active = !task.done && task.archivedAt === undefined
  const status = active ? deadlineStatus(task, now) : undefined
  const soon = active && isDueSoon(task, now)
  const locale = effectiveLanguage(language, typeof document === 'undefined' ? 'en' : navigator.language)
  let label = task.due ?? ''
  if (task.deadlineAt !== undefined) {
    const [day, time] = localMinute(task.deadlineAt).split('T')
    label = `${day === dayOf(now) ? t('Today') : day} ${time} · ${offsetLabel(task.deadlineAt)}`
    if (status === 'overdue') label += ` · ${t('Overdue')}`
    else if (soon) label += ` · ${t('Due soon')}`
  } else if (task.due && active) label = dueLabel(task.due, dayOf(now), locale)
  const className = `meta-item due${status ? ` due-${status}` : ''}${soon ? ' due-reminder' : ''}`
  const content = <><Glyph name="calendar" />{label}</>
  return task.archivedAt !== undefined ? <span className={className}>{content}</span> : <Action className={className} act="edit-deadline" task={task.id} title={t('Edit deadline')}>{content}</Action>
}

function Binding({ state, task }: { state: UiState; task: Todo }) {
  const t = translator(state.prefs.language)
  const b = task.binding
  if (!b) return task.removedTarget ? <div className="binding-line" title={task.removedTarget.path}>{t('Previous target')}: {task.removedTarget.binding.projectName} / {task.removedTarget.binding.workspaceName} · {task.removedTarget.binding.hostId} · {t('removed')}</div> : null
  const project = boundProject(state.projects, b)
  const workspace = boundWorkspace(state.projects, b)
  const text = groupLabel(state.projects, b, state.prefs.language)
  if (workspace?.uniqueId) return <Action className="binding-line" act="jump" task={task.id} title={workspace.path}>{text}</Action>
  if (project && b.kind === 'project') return <div className="binding-line">{text}</div>
  const reason = !project || b.kind === 'workspace' && !workspace ? 'not listed' : workspace ? 'cannot open by ID' : 'No workspace selected'
  return <div className="binding-line">{text} · {t(reason)}</div>
}

function Metadata({ details, now, language, filterTags }: { details: TaskCardModel['details']; now: number; language: Language; filterTags: boolean }) {
  const t = translator(language)
  const { status, association, audit } = details
  const labels = { working: 'working', blocked: 'needs you', waiting: 'waiting', done: 'finished', gone: 'closed' }
  return <div className="task-facts">
    {status && <div className="meta task-status">
      {status.priority && <span className={`meta-item priority-text priority-${status.priority}`}>{t(PRIORITY_LABELS[status.priority])}</span>}
      {status.checklist && <label className="meta-item progress"><progress value={status.checklist.done} max={status.checklist.total} aria-label={t('Checklist progress')} title={t('{done} of {total} done', status.checklist)} /><span>{status.checklist.done}/{status.checklist.total}</span></label>}
      {status.agent && <span className={`meta-item agent${status.agent.state ? ` agent-${status.agent.state}` : ''}`} title={t('Sent to {name}', { name: status.agent.title })}><span className="truncate">{status.agent.title}</span>
        {status.agent.state && <span className="agent-state agent-state-label">{t(labels[status.agent.state])}</span>}
        {status.agent.outcome && <span className={`agent-state agent-result agent-result-${status.agent.outcome}`}>{t('Result: ' + status.agent.outcome)}</span>}
        {status.agent.review === 'pending' && <span className="agent-state agent-review agent-review-pending">{t('Needs review')}</span>}
        {status.agent.review === 'changes' && <span className="agent-state agent-review agent-review-changes">{t('Needs changes')}</span>}</span>}
    </div>}
    {association && <div className="meta task-context">
      {association.project && <span className="meta-item" title={t('Text label (not bound)')}><Glyph name="folder" /><span className="truncate">{association.project}</span></span>}
      {association.tags.map((tag, index) => filterTags
        ? <Action key={`${tag}:${index}`} className="chip" act="tag" value={tag} title={t('Show only #{tag}', { tag })}>#{tag}</Action>
        : <span key={`${tag}:${index}`} className="chip">#{tag}</span>)}
    </div>}
    <div className="meta task-audit"><span>{ageOf(audit.createdAt, now, language)}</span>
      {audit.fromAgent && <span title={t('Added through the agent inbox')}>{t('from an agent')}</span>}</div>
  </div>
}

function TaskCommands({ task, state, model }: { task: Todo; state: UiState; model: TaskCardModel }) {
  const t = translator(state.prefs.language)
  const command = model.command
  if (!command) return null
  const reviewBusy = command.kind === 'review' && state.reviewSubmitting.includes(reviewSubmissionKey(task.id, command.link.sentAt, command.reviewAt))
  return <div className="record-commands">{command.kind === 'review' ? <>{[
    ['review-accept', 'Accept and complete', 'review-accept'], ['review-changes', 'Needs changes', 'ghost'],
  ].map(([act, label, style]) => <Action key={act} className={`button ${style}`} act={act} task={task.id} disabled={reviewBusy}
    data-terminal-id={command.link.terminalId} data-session-id={command.link.sessionId} data-host-id={command.link.hostId} data-workspace-id={command.link.workspaceId}
    data-environment-id={command.link.environmentId ?? ''} data-sent-at={command.link.sentAt} data-review-at={command.reviewAt}>{t(reviewBusy ? 'Submitting…' : label)}</Action>)}{reviewBusy && <span role="status">{t('Submitting review…')}</span>}</>
    : <Action className="text-button" act="launch" task={task.id} aria-label={t('New Agent conversation for "{title}"', { title: model.title })}><Glyph name="agent" />{t('New Agent conversation')}</Action>}
    <Action className="text-button task-edit" act="edit" task={task.id}><Glyph name="edit" />{t('Edit')}</Action></div>
}

function TaskOperation({ state, task, model }: { state: UiState; task: Todo; model: TaskCardModel }) {
  const t = translator(state.prefs.language)
  const operation = model.action
  if (!operation || (operation.kind !== 'move' && operation.kind !== 'delete')) return null
  const section = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    section.current?.querySelector<HTMLElement>(operation.kind === 'move' ? '.picker-trigger' : '[data-act="row-close"]')?.focus({ preventScroll: true })
  }, [operation.kind, task.id])
  const targets = state.prefs.lists.filter(item => item.id !== (task.list ?? DEFAULT_LIST))
  const destination = operation.kind === 'move' && targets.some(item => item.id === operation.destination) ? operation.destination : ''
  const subject = operation.kind === 'delete' ? operation.before : task
  return <section ref={section} className="record-operation" aria-label={t(operation.kind === 'move' ? 'Move to list' : 'Delete')}>
    <header><strong>{t(operation.kind === 'move' ? 'Move to list' : 'Delete')}</strong><Action className="text-button" act="row-close">{t('Keep')}</Action></header>
    <p className="operation-subject">{subject.text}</p>
    {operation.kind === 'move' ? <><Picker state={state} field="move-destination" task={task.id} label={t('Lists')} name={t('Move to list')} value={destination}
      options={[{ value: '', label: t('Move to list') }, ...targets.map(item => ({ value: item.id, label: item.title }))]} />
      <Action className="button primary" act="move-to" task={task.id} value={destination} disabled={!destination}>{t('Move to list')}</Action></>
      : <><p>{t('Delete this to-do?')}</p><Action className="button danger" act="delete-yes" task={subject.id}>{t('Delete')}</Action></>}
  </section>
}

export function TaskCard({ state, task, now }: { state: UiState; task: Todo; now: number }) {
  const t = translator(state.prefs.language)
  const model = taskCardModel(state, task)
  const inReviewQueue = state.screen === 'review-queue'
  const listId = listOf(task)
  const listTitle = inReviewQueue ? state.prefs.lists.find(list => list.id === listId)?.title ?? listId : undefined
  return <li className={model.className} data-id={task.id}>
    <div className="record-heading">{model.showDoneControl && <Tool act="done" task={task.id} name={task.done ? 'undo' : 'check'} label={t(task.done ? 'Reopen "{title}"' : 'Mark done "{title}"', { title: model.title })} />}
      <div className="record-copy"><Markup className={'md record-content' + (model.folded ? ' folded' : '')} html={renderMarkdown(task.text, { boxId: task.id, readOnly: model.archived })} body editTask={model.archived ? undefined : task.id} /></div>
      {isLong(task.text) && <Action className="text-button fold-toggle" act="fold" task={task.id}>{t(model.folded ? 'Show more' : 'Show less')}</Action>}</div>
    <section className="record-facts">{listTitle && <div className="meta" data-source-list={listId}>{t('List: {title}', { title: listTitle })}</div>}<Deadline task={task} now={now} language={state.prefs.language} /><Binding state={state} task={task} /><Markup html={launchLine(state, task)} />
      {model.review && task.acceptance && <details className="acceptance-summary"><summary>{t('Acceptance criteria')}</summary><Markup className="md" html={renderMarkdown(task.acceptance, { readOnly: true })} body /></details>}
      <Metadata details={model.details} now={now} language={state.prefs.language} filterTags={!inReviewQueue} /></section>
    <header className="record-toolbar"><div className="record-actions"><TaskCommands task={task} state={state} model={model} /><div className="anchor record-menu"><Tool act="menu" popup="menu" task={task.id} name="more" label={t('Actions for "{title}"', { title: model.title })} aria-expanded={model.action?.kind === 'menu'} aria-haspopup="menu" />
      {model.action?.kind === 'menu' && <Menu className="row-popover">{model.menu.map(item => <Action key={item.id} className={'menu-item' + (item.id === 'delete' ? ' danger' : '')} role="menuitem" act={item.id} task={task.id}><Glyph name={item.icon} className="lead" /><span className="grow">{t(item.label)}</span></Action>)}</Menu>}</div>
      {!model.archived && !inReviewQueue && <span className="grip" draggable role="button" tabIndex={0} data-drag={task.id} title={t('Drag to re-order (or focus and press ↑ ↓)')} aria-label={t('Re-order "{title}": drag, or press the up and down arrow keys', { title: model.title })}><Glyph name="grip" /></span>}</div></header>
    {(model.action?.kind === 'move' || model.action?.kind === 'delete') && <TaskOperation state={state} task={task} model={model} />}
  </li>
}
