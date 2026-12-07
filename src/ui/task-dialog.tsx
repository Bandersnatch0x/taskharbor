/** @jsxImportSource react */
import { useCallback, useLayoutEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import * as Dialog from 'radix-ui/dialog'
import { translator } from '../core/i18n.ts'
import { deadlineReady, localInstants, localMinute, offsetLabel, REMINDER_MINUTES, reminderTime, validInstant } from '../core/deadline.ts'
import { projectKey, targetKey } from '../core/binding.ts'
import { PRIORITY_LABELS } from '../core/todos.ts'
import { PRIORITIES } from '../core/types.ts'
import { boundProject, boundWorkspace, choiceName, workspaceLabel, LABEL_PREFIX } from './target.ts'
import type { TaskForm, UiState, RowAction } from './state.ts'
import { projectChoices } from './task-query.ts'
import { drawings } from './icons.ts'
import { Action, usePanelEvents } from './panel-events.tsx'

type Kinds = readonly { value: string; label: string }[]
type Scope = 'add' | 'edit'
type T = ReturnType<typeof translator>

// Adapted from Orca ui/input.tsx, textarea.tsx and button.tsx; see docs/ORCA-UI-SOURCE.md.
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="form-field"><span className="field-label">{label}</span>{children}</label>
}
function Input({ value, className = '', ...props }: Omit<ComponentProps<'input'>, 'value'> & { value: string }) {
  const events = usePanelEvents()
  const ref = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => { if (ref.current && ref.current.value !== value) ref.current.value = value }, [value])
  return <input {...props} ref={ref} defaultValue={value} className={`field ${className}`} onInput={event => events?.input(event.currentTarget)} />
}
function Textarea({ value, ...props }: Omit<ComponentProps<'textarea'>, 'value'> & { value: string }) {
  const events = usePanelEvents()
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => { if (ref.current && ref.current.value !== value) ref.current.value = value }, [value])
  return <textarea {...props} ref={ref} defaultValue={value} className="field textarea" onInput={event => events?.input(event.currentTarget)} />
}
function Select({ value, children, ...props }: ComponentProps<'select'>) {
  const events = usePanelEvents()
  const ref = useRef<HTMLSelectElement>(null)
  useLayoutEffect(() => { if (ref.current) ref.current.value = String(value ?? '') }, [value, children])
  return <select {...props} defaultValue={value} ref={ref} className="field" onChange={event => events?.input(event.currentTarget)}>{children}</select>
}
function Button({ className = '', ...props }: ComponentProps<typeof Action>) {
  return <Action {...props} className={`button ${className}`} />
}
function Mark({ kind }: { kind: 'check' | 'chevron' | 'close' }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: drawings[kind] }} />
}
function PickItem({ act, scope, value, selected, children }: { act: string; scope: Scope; value: string; selected: boolean; children: ReactNode }) {
  return <Action className="menu-item check-item" role="menuitemradio" aria-checked={selected} act={act} scope={scope} value={value}><span className="tick">{selected && <Mark kind="check" />}</span><span className="grow truncate">{children}</span></Action>
}
function ProjectPicker({ state, form, scope, t }: { state: UiState; form: TaskForm; scope: Scope; t: T }) {
  const b = form.binding
  const open = state.popover === 'pick-project' && state.pickScope === scope
  const label = b ? `${b.projectName}${b.kind === 'workspace' ? ` › ${b.workspaceName}` : ''}${boundProject(state.projects, b) ? ` · ${b.hostId}` : ` (${t('not listed')})`}` : form.custom ? form.customProject || t('Other name…') : form.project || t('Not bound')
  const names = projectChoices(state)
  if (form.project && !b && !form.custom && !names.includes(form.project)) names.push(form.project)
  return <div className="anchor picker-anchor"><Action className="field picker-trigger" act="pick-project-toggle" scope={scope} aria-label={`${t('Project')}: ${label}`} aria-haspopup="menu" aria-expanded={open}><span className="grow scope-value">{label}</span><Mark kind="chevron" /></Action>
    {open && <div className="popover picker-popover" role="menu"><PickItem act="pick-project" scope={scope} value="none" selected={!b && !form.custom && !form.project}>{t('Not bound')}</PickItem>
      {state.projects.length > 0 && <div className="menu-head"><span className="menu-title">{t('Orca projects')}</span></div>}
      {state.projects.map(p => <PickItem key={projectKey(p.hostId, p.id)} act="pick-project" scope={scope} value={projectKey(p.hostId, p.id)} selected={!!b && b.hostId === p.hostId && b.projectId === p.id}>{choiceName(p, state.projects.filter(peer => peer.hostId === p.hostId))} · {p.hostId}</PickItem>)}
      {names.length > 0 && <div className="menu-head"><span className="menu-title">{t('Text labels (not bound)')}</span></div>}
      {names.map(name => <PickItem key={name} act="pick-project" scope={scope} value={LABEL_PREFIX + name} selected={!b && !form.custom && form.project === name}>{name}</PickItem>)}
      <div className="menu-rule" /><PickItem act="pick-project" scope={scope} value="other" selected={form.custom}>{t('Other name…')}</PickItem>
    </div>}
  </div>
}
function WorkspacePicker({ state, form, scope, t }: { state: UiState; form: TaskForm; scope: Scope; t: T }) {
  const b = form.binding
  if (!b) return null
  const parent = boundProject(state.projects, b)
  const workspaces = parent?.workspaces ?? []
  const bound = boundWorkspace(state.projects, b)
  const selected = b.kind === 'workspace' ? targetKey(b.hostId, b.projectId, b.workspaceId) : ''
  const label = b.kind === 'workspace' ? bound ? workspaceLabel(bound, workspaces) : `${b.workspaceName} (${t('not listed')})` : t('No workspace selected')
  const open = state.popover === 'pick-workspace' && state.pickScope === scope
  return <Field label={t('Workspace')}><div className="anchor picker-anchor"><Action className="field picker-trigger" act="pick-workspace-toggle" scope={scope} aria-label={`${t('Workspace')}: ${label}`} aria-haspopup="menu" aria-expanded={open} disabled={!parent}><span className="grow scope-value">{label}</span><Mark kind="chevron" /></Action>
    {open && <div className="popover picker-popover" role="menu"><PickItem act="pick-workspace" scope={scope} value="" selected={!selected}>{t('Project only (no workspace)')}</PickItem>
      {workspaces.map(w => <PickItem key={w.id} act="pick-workspace" scope={scope} value={targetKey(b.hostId, b.projectId, w.id)} selected={b.kind === 'workspace' && b.workspaceId === w.id}>{t(w.kind === 'folder' ? 'Folder' : 'Worktree')}: {workspaceLabel(w, workspaces)}</PickItem>)}
      {b.kind === 'workspace' && !bound && <PickItem act="pick-workspace" scope={scope} value={selected} selected>{b.workspaceName} ({t('not listed')})</PickItem>}
    </div>}
  </div></Field>
}
function Deadline({ form, scope, t }: { form: TaskForm; scope: Scope; t: T }) {
  const d = form.deadline
  if (d.kind === 'day') return <Field label={t('Due time')}><Input type="date" className="date" data-input="due" data-scope={scope} aria-label={t('Due time')} value={d.day} /></Field>
  const local = d.kind === 'instant' ? localMinute(d.at) : d.kind === 'time' ? d.local : ''
  const candidates = localInstants(local)
  const invalid = !!local && !candidates.length
  const hint = !local ? '' : candidates.length > 1 ? t('This clock time occurs twice. Choose an offset.') : invalid ? t('This time does not exist in {zone}. Choose another time.', { zone: Intl.DateTimeFormat().resolvedOptions().timeZone }) : ''
  return <><Field label={t('Due time')}><Input type="datetime-local" data-input="deadline-local" data-scope={scope} aria-label={t('Due time')} aria-invalid={invalid} aria-describedby={hint ? `deadline-hint-${scope}` : undefined} value={local} /></Field>
    {candidates.length > 1 && <Field label={t('UTC offset')}><Select data-input="deadline-offset" data-scope={scope} aria-label={t('UTC offset')} value={d.kind === 'instant' ? String(candidates.find(at => Math.floor(at / 60000) === Math.floor(d.at / 60000)) ?? '') : ''}><option value="">{t('Choose offset…')}</option>{candidates.map(at => <option key={at} value={at}>{offsetLabel(at)}</option>)}</Select></Field>}
    {hint && <span className="hint" id={`deadline-hint-${scope}`} role="status">{hint}</span>}</>
}
function Reminder({ form, scope, t }: { form: TaskForm; scope: Scope; t: T }) {
  const d = form.deadline
  if (d.kind !== 'instant' && d.kind !== 'time') return null
  const minutes = form.remindBeforeMinutes
  const stamp = (at: number) => `${localMinute(at).replace('T', ' ')} · ${offsetLabel(at)}`
  const hint = minutes === undefined ? '' : d.kind === 'instant' ? t('Remind at {time}', { time: stamp(reminderTime(d.at, minutes)) }) : t('Choose a valid deadline to preview the reminder.')
  return <><Field label={t('Reminder')}><Select data-input="remind-before" data-scope={scope} aria-label={t('Reminder timing')} aria-describedby={`remind-at-${scope}`} value={minutes ?? ''}><option value="">{t('No reminder')}</option>{REMINDER_MINUTES.map(m => <option key={m} value={m} disabled={d.kind === 'instant' && !validInstant(reminderTime(d.at, m))}>{m === 0 ? t('At deadline') : m === 60 ? t('1 hour before') : m === 1440 ? t('24 hours before') : t('{count} minutes before', { count: m })}</option>)}</Select></Field><span className="hint" id={`remind-at-${scope}`} role="status">{hint}</span></>
}
export function TaskFields({ state, form, scope }: { state: UiState; form: TaskForm; scope: Scope }) {
  const t = translator(state.prefs.language)
  const [title, ...details] = form.text.split('\n')
  const busy = state.savingForms.includes(scope)
  return <div className="form" data-scope={scope}><div className="dialog-content">
    <Field label={t('Task title (required)')}><Input data-input="task-title" data-scope={scope} aria-label={t('Task title')} aria-invalid={!title.trim()} placeholder={t('A short task title')} required value={title} /></Field>
    <Field label={t('Task content')}><Textarea rows={3} data-input="text" data-scope={scope} aria-label={t('Task content')} placeholder={t('Details or a checklist. Type / for formatting.')} value={details.join('\n')} /></Field>
    <Field label={t('Acceptance criteria (optional)')}><Textarea rows={2} data-input="acceptance" data-scope={scope} aria-label={t('Acceptance criteria (optional)')} placeholder={t('What must be true when this task is finished?')} value={form.acceptance ?? ''} /></Field>
    <div className="form-row"><Field label={t('Project')}><ProjectPicker state={state} form={form} scope={scope} t={t} /></Field><WorkspacePicker state={state} form={form} scope={scope} t={t} />
      {form.custom && <Field label={t('Project name')}><Input data-input="customProject" data-scope={scope} placeholder={t('New project name, e.g. website')} maxLength={60} aria-label={t('Project name')} value={form.customProject} /></Field>}</div>
    {(state.coverage.projects !== 'listed' || state.coverage.workspaces !== 'listed') && <div className="hint directory-hint">{t('The directory may be incomplete. You can still save a to-do.')} <Action className="text-button" act="refresh-directory">{t('Refresh')}</Action></div>}
    <div className="form-row"><Deadline form={form} scope={scope} t={t} /></div><Reminder form={form} scope={scope} t={t} />
    <div className="form-row"><Field label={t('Priority')}><Select data-input="priority" data-scope={scope} aria-label={t('Priority')} value={form.priority}>{(['none', ...PRIORITIES.filter(p => p !== 'none')] as const).map(p => <option key={p} value={p}>{t(PRIORITY_LABELS[p])}</option>)}</Select></Field>
      <Field label={t('Tags')}><Input data-input="tags" data-scope={scope} aria-label={t('Tags')} placeholder={t('Tags, e.g. bug, idea')} autoComplete="off" spellCheck={false} value={form.tags} /></Field></div>
  </div><div className="form-actions"><Button className="ghost" act="form-cancel" scope={scope} disabled={busy}>{t('Cancel')}</Button><Button className="primary" act="form-submit" scope={scope} disabled={busy || !title.trim() || !deadlineReady(form.deadline)}>{t(busy ? 'Saving…' : scope === 'add' ? 'Add' : 'Save')}</Button></div></div>
}
export function LaunchFields({ state, action, kinds }: { state: UiState; action: Extract<RowAction, { kind: 'launch' }>; kinds: Kinds }) {
  const t = translator(state.prefs.language)
  const { preview, result, form, busy } = action
  const receipt = result?.receipt
  const parent = boundProject(state.projects, form.binding)
  const workspaceId = form.binding?.kind === 'workspace' ? form.binding.workspaceId : ''
  const projectValue = form.binding ? projectKey(form.binding.hostId, form.binding.projectId) : ''
  const unavailable = !!form.binding && (!parent || !!workspaceId && !parent.workspaces.some(w => w.id === workspaceId))
  return <div className="section launch-form"><div className="dialog-content">
    {!preview && !result && <div className="launch-fields"><Field label={t('Project')}><Select data-input="launch-project" aria-label={t('Launch Project')} disabled={busy} value={projectValue}>
      {unavailable && !parent && <option value={projectValue}>{t('Not listed — reselect Project')}</option>}<option value="">{t('Choose Project…')}</option>{state.projects.map(p => <option key={projectKey(p.hostId, p.id)} value={projectKey(p.hostId, p.id)}>{choiceName(p, state.projects.filter(peer => peer.hostId === p.hostId))} · {p.hostId}</option>)}</Select></Field>
      <Field label={t('Worktree')}><Select data-input="launch-workspace" aria-label={t('Launch Worktree')} disabled={busy} value={unavailable && workspaceId ? 'missing' : workspaceId && parent ? targetKey(parent.hostId, parent.id, workspaceId) : ''}>{unavailable && workspaceId && <option value="missing">{t('Not listed — reselect Worktree')}</option>}<option value="">{t('Choose Worktree…')}</option>{parent?.workspaces.filter(w => w.kind === 'worktree').map(w => <option key={w.id} value={targetKey(parent.hostId, parent.id, w.id)}>{workspaceLabel(w, parent.workspaces)}</option>)}</Select></Field>
      <Field label={t('Agent')}><Select data-input="launch-agent" aria-label={t('Launch Agent')} disabled={busy} value={action.agent}>{!kinds.some(k => k.value === action.agent) && <option value={action.agent}>{action.agent}</option>}{kinds.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}</Select></Field></div>}
    {preview && <><dl className="launch-summary" tabIndex={-1} aria-label={t('Review launch')}>{[['Agent', preview.agent], ['Worktree', `${preview.target.binding.projectName} › ${preview.target.binding.workspaceName}`], ['Host', preview.target.binding.hostId], ['Working directory', preview.target.path]].map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl><p className="launch-context">{t('Review the actual prompt below. Session form follows Orca settings.')}</p><details className="launch-details"><summary>{t('Task content')}</summary><pre className="launch-prompt">{preview.text}</pre></details><details className="launch-details" open><summary>{t('Actual prompt')}</summary><pre className="launch-prompt actual-prompt">{preview.prompt}</pre></details></>}
    {result && <><div role="status" tabIndex={-1}>{result.message}</div>{result.operationId && <div>{t('Orca operation')}: {result.operationId}</div>}{receipt && <><div>{receipt.outcome.kind === 'structured' ? `${t('Chat session')}: ${receipt.outcome.sessionId}` : `${t('Terminal handle')}: ${receipt.outcome.handle}`}</div><div>{t('Prompt')}: {receipt.promptOutcome}</div><div>{receipt.detail}</div></>}
      {result.state === 'unknown' && result.canRecover && <><p>{t("Recover the original launch using Orca's recorded operation ID and original prompt.")}</p><Button act="launch-recover" task={action.id} disabled={busy}>{t('Recover original launch')}</Button></>}
      <Action className="text-button" act="launch-location" task={action.id}>{t('Open launch workspace')}</Action></>}
    {action.error && <div role="alert" tabIndex={-1}>{action.error}{(preview || result) && ` ${t('Check this operation before starting another conversation.')}`}</div>}
  </div><div className="form-actions">{!busy && !preview && !result && <Button className="ghost" act="edit" task={action.id}>{t('Edit binding')}</Button>}<Button className="ghost" act="row-close" disabled={busy}>{t(result ? 'Close' : 'Cancel')}</Button>
    {result ? result.state === 'unknown' && <Button act="launch-confirm" task={action.id} disabled={busy}>{t('Check recorded outcome')}</Button> : preview ? <Button className="primary" act="launch-confirm" task={action.id} disabled={busy}>{t(busy ? 'Starting…' : action.error ? 'Check this operation' : 'Start new session')}</Button> : <Button className="primary" act="launch-preview" task={action.id} disabled={busy || form.binding?.kind !== 'workspace' || unavailable}>{t(busy ? 'Verifying…' : 'Review launch')}</Button>}
  </div></div>
}

export function dialogModel(state: UiState) {
  const action = state.row
  const edit = action?.kind === 'edit' ? action : undefined
  const scope: Scope | undefined = state.adding ? 'add' : edit ? 'edit' : undefined
  const launch = !scope && action?.kind === 'launch' ? action : undefined
  if (!scope && !launch) return null
  return { scope, form: scope === 'add' ? state.draft : edit?.form, launch,
    key: scope === 'add' ? 'add' : `${scope ?? 'launch'}:${action?.id ?? ''}`,
    title: scope === 'add' ? 'New to-do' : scope === 'edit' ? 'Edit to-do' : 'New Agent conversation',
    busy: scope ? state.savingForms.includes(scope) : !!launch?.busy }
}
function Contents({ state, kinds, notice }: { state: UiState; kinds: Kinds; notice?: ReactNode }) {
  const model = dialogModel(state)!
  const t = translator(state.prefs.language)
  return <><div className="dialog-header"><Dialog.Title asChild><h2 id="task-dialog-title">{t(model.title)}</h2></Dialog.Title><Button className="icon-button" act="dialog-close" scope={model.scope} disabled={model.busy} aria-label={t('Close')}><Mark kind="close" /></Button></div>
    {model.scope && model.form ? <TaskFields state={state} form={model.form} scope={model.scope} /> : model.launch ? <LaunchFields state={state} action={model.launch} kinds={kinds} /> : null}<div className="dialog-notices">{notice}</div></>
}
export function DialogView({ state, kinds, onDismiss, onClose, notice, container }: { state: UiState; kinds: Kinds; onDismiss: () => void; onClose: () => void; notice?: ReactNode; container?: HTMLElement }) {
  const model = dialogModel(state)
  const ref = useRef<HTMLDialogElement>(null)
  const attach = useCallback((dialog: HTMLDialogElement | null) => {
    ref.current = dialog
    // Portals mount after their parent; open only when the actual element is attached.
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  if (!model) return null
  return <Dialog.Root open modal><Dialog.Portal container={container}><Dialog.Content asChild aria-describedby={undefined}
    onOpenAutoFocus={e => { e.preventDefault(); ref.current?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true }) }}
    onCloseAutoFocus={e => { e.preventDefault(); onClose() }}
    onEscapeKeyDown={e => { e.preventDefault(); if (!e.isComposing && !model.busy) onDismiss() }}
    onInteractOutside={e => e.preventDefault()}>
    <dialog ref={attach} className={`task-dialog${model.scope ? ' composer' : ''}`} data-dialog-key={model.key} data-dialog-kind={model.scope ?? 'launch'} aria-labelledby="task-dialog-title" onCancel={e => e.preventDefault()}><Contents state={state} kinds={kinds} notice={notice} /></dialog>
  </Dialog.Content></Dialog.Portal></Dialog.Root>
}
