/** @jsxImportSource react */
import { Fragment, useCallback, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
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
import { Action, usePanelEvents, type ValueControl } from './panel-events.tsx'
import { Picker, type PickerOption } from './panel-picker.tsx'
import { Menu } from './panel-primitives.tsx'
import { QUICK_REFERENCE_CATEGORIES, quickDeadlinePast, quickReferencesReady, quickTargetReady } from './quick-entry.ts'

type Kinds = readonly { value: string; label: string }[]
type Scope = 'add' | 'edit'
type T = ReturnType<typeof translator>

// Adapted from Orca ui/input.tsx, textarea.tsx and button.tsx; see docs/ORCA-UI-SOURCE.md.
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="form-field"><span className="field-label">{label}</span>{children}</label>
}
function useTextControl<T extends ValueControl>(value: string) {
  const events = usePanelEvents()
  const ref = useRef<T>(null)
  const committed = useRef<string | undefined>(undefined)
  useLayoutEffect(() => {
    if (ref.current && ref.current.value !== value) ref.current.value = value
    if (committed.current !== value) committed.current = undefined
  }, [value])
  return {
    ref,
    onInput: ({ nativeEvent, currentTarget }: React.InputEvent<T>) => {
      if (nativeEvent.isComposing) return
      const duplicate = committed.current === currentTarget.value
      committed.current = undefined
      if (!duplicate) events?.input(currentTarget)
    },
    onCompositionEnd: ({ currentTarget }: React.CompositionEvent<T>) => {
      committed.current = currentTarget.value
      events?.input(currentTarget)
    },
  }
}
function Input({ value, className = '', ...props }: Omit<ComponentProps<'input'>, 'value'> & { value: string }) {
  const control = useTextControl<HTMLInputElement>(value)
  return <input {...props} defaultValue={value} className={`field ${className}`} {...control} />
}
function Textarea({ value, ...props }: Omit<ComponentProps<'textarea'>, 'value'> & { value: string }) {
  const control = useTextControl<HTMLTextAreaElement>(value)
  return <textarea {...props} defaultValue={value} className="field textarea" {...control} />
}
function Button({ className = '', ...props }: ComponentProps<typeof Action>) {
  return <Action {...props} className={`button ${className}`} />
}
function Mark({ kind }: { kind: 'check' | 'chevron' | 'close' }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: drawings[kind] }} />
}
function PickItem({ act, scope, value, selected, children }: { act: string; scope: Scope; value: string; selected: boolean; children: ReactNode }) {
  return <Action className="menu-item check-item" role="menuitemradio" aria-checked={selected} act={act} scope={scope} value={value} tabIndex={-1}><span className="tick">{selected && <Mark kind="check" />}</span><span className="grow truncate">{children}</span></Action>
}
function ProjectPicker({ state, form, scope, t }: { state: UiState; form: TaskForm; scope: Scope; t: T }) {
  const b = form.binding
  const open = state.popover === 'pick-project' && state.pickScope === scope
  const label = b ? `${b.projectName}${b.kind === 'workspace' ? ` › ${b.workspaceName}` : ''}${boundProject(state.projects, b) ? ` · ${b.hostId}` : ` (${t('not listed')})`}` : form.custom ? form.customProject || t('Other name…') : form.project || t('Not bound')
  const names = projectChoices(state)
  if (form.project && !b && !form.custom && !names.includes(form.project)) names.push(form.project)
  return <div className="anchor picker-anchor"><Action className="field picker-trigger" act="pick-project-toggle" scope={scope} popup="menu" aria-label={`${t('Project')}: ${label}`} aria-haspopup="menu" aria-expanded={open}><span className="grow scope-value">{label}</span><Mark kind="chevron" /></Action>
    {open && <Menu className="picker-popover" label={t('Project')}><PickItem act="pick-project" scope={scope} value="none" selected={!b && !form.custom && !form.project}>{t('Not bound')}</PickItem>
      {state.projects.length > 0 && <div className="menu-head"><span className="menu-title">{t('Orca projects')}</span></div>}
      {state.projects.map(p => <PickItem key={projectKey(p.hostId, p.id)} act="pick-project" scope={scope} value={projectKey(p.hostId, p.id)} selected={!!b && b.hostId === p.hostId && b.projectId === p.id}>{choiceName(p, state.projects.filter(peer => peer.hostId === p.hostId))} · {p.hostId}</PickItem>)}
      {names.length > 0 && <div className="menu-head"><span className="menu-title">{t('Text labels (not bound)')}</span></div>}
      {names.map(name => <PickItem key={name} act="pick-project" scope={scope} value={LABEL_PREFIX + name} selected={!b && !form.custom && form.project === name}>{name}</PickItem>)}
      <div className="menu-rule" /><PickItem act="pick-project" scope={scope} value="other" selected={form.custom}>{t('Other name…')}</PickItem>
    </Menu>}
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
  return <Field label={t('Workspace')}><div className="anchor picker-anchor"><Action className="field picker-trigger" act="pick-workspace-toggle" scope={scope} popup="menu" aria-label={`${t('Workspace')}: ${label}`} aria-haspopup="menu" aria-expanded={open} disabled={!parent}><span className="grow scope-value">{label}</span><Mark kind="chevron" /></Action>
    {open && <Menu className="picker-popover" label={t('Workspace')}><PickItem act="pick-workspace" scope={scope} value="" selected={!selected}>{t('Project only (no workspace)')}</PickItem>
      {workspaces.map(w => <PickItem key={w.id} act="pick-workspace" scope={scope} value={targetKey(b.hostId, b.projectId, w.id)} selected={b.kind === 'workspace' && b.workspaceId === w.id}>{t(w.kind === 'folder' ? 'Folder' : 'Worktree')}: {workspaceLabel(w, workspaces)}</PickItem>)}
      {b.kind === 'workspace' && !bound && <PickItem act="pick-workspace" scope={scope} value={selected} selected>{b.workspaceName} ({t('not listed')})</PickItem>}
    </Menu>}
  </div></Field>
}
function deadlineNotice(deadline: TaskForm['deadline'], t: T) {
  const local = deadline.kind === 'instant' ? localMinute(deadline.at) : deadline.kind === 'time' ? deadline.local : ''
  const candidates = localInstants(local)
  const invalid = !!local && !candidates.length
  const hint = !local ? '' : candidates.length > 1 ? t('This clock time occurs twice. Choose an offset.') :
    invalid ? t('This time does not exist in {zone}. Choose another time.', { zone: Intl.DateTimeFormat().resolvedOptions().timeZone }) : ''
  return { local, candidates, invalid, hint }
}
function quickDeadlineBlocker(deadline: TaskForm['deadline'], t: T): string {
  if (deadlineReady(deadline)) return ''
  const notice = deadlineNotice(deadline, t)
  return notice.invalid ? notice.hint : ''
}
function Deadline({ state, form, scope, t }: { state: UiState; form: TaskForm; scope: Scope; t: T }) {
  const d = form.deadline
  if (d.kind === 'day') return <Field label={t('Due time')}><Input type="date" className="date" data-input="due" data-scope={scope} aria-label={t('Due time')} value={d.day} /></Field>
  const { local, candidates, invalid, hint } = deadlineNotice(d, t)
  return <><Field label={t('Due time')}><Input type="datetime-local" data-input="deadline-local" data-scope={scope} aria-label={t('Due time')} aria-invalid={invalid} aria-describedby={hint ? `deadline-hint-${scope}` : undefined} value={local} /></Field>
    {candidates.length > 1 && <Picker state={state} scope={scope} field="deadline-offset" label={t('UTC offset')}
      value={d.kind === 'instant' ? String(candidates.find(at => Math.floor(at / 60000) === Math.floor(d.at / 60000)) ?? '') : ''}
      options={[{ value: '', label: t('Choose offset…') }, ...candidates.map(at => ({ value: String(at), label: offsetLabel(at) }))]} />}
    {hint && <span className="hint" id={`deadline-hint-${scope}`} role="status">{hint}</span>}</>
}
function reminderLabel(minutes: number, t: T): string {
  return minutes === 0 ? t('At deadline') : minutes === 60 ? t('1 hour before') : minutes === 1440 ? t('24 hours before') : t('{count} minutes before', { count: minutes })
}
function Reminder({ state, form, scope, t }: { state: UiState; form: TaskForm; scope: Scope; t: T }) {
  const d = form.deadline
  if (d.kind !== 'instant' && d.kind !== 'time') return null
  const minutes = form.remindBeforeMinutes
  const stamp = (at: number) => `${localMinute(at).replace('T', ' ')} · ${offsetLabel(at)}`
  const hint = minutes === undefined ? '' : d.kind === 'instant' ? t('Remind at {time}', { time: stamp(reminderTime(d.at, minutes)) }) : t('Choose a valid deadline to preview the reminder.')
  return <><Picker state={state} scope={scope} field="remind-before" label={t('Reminder')} name={t('Reminder timing')} describedBy={`remind-at-${scope}`} value={String(minutes ?? '')}
    options={[{ value: '', label: t('No reminder') }, ...REMINDER_MINUTES.map(m => ({
      value: String(m), disabled: d.kind === 'instant' && !validInstant(reminderTime(d.at, m)),
      label: reminderLabel(m, t)
    }))]} /><span className="hint" id={`remind-at-${scope}`} role="status">{hint}</span></>
}
type QuickRow = { label: string; value: string }
function quickRows(state: UiState, form: TaskForm, t: T): QuickRow[] {
  const rows: QuickRow[] = []
  const { deadline } = form
  if (deadline.kind === 'day') rows.push({ label: t('Due time'), value: deadline.day })
  else if (deadline.kind === 'instant') rows.push({ label: t('Due time'), value: localMinute(deadline.at).replace('T', ' ') })
  else if (deadline.kind === 'time') rows.push({ label: t('Due time'), value: deadline.local.replace('T', ' ') })
  if (form.remindBeforeMinutes !== undefined && (deadline.kind === 'instant' || deadline.kind === 'time')) {
    rows.push({ label: t('Reminder'), value: reminderLabel(form.remindBeforeMinutes, t) })
  }
  if (form.priority !== 'none') rows.push({ label: t('Priority'), value: t(PRIORITY_LABELS[form.priority]) })
  const tags = form.tags.split(/[\s,]+/).filter(Boolean)
  if (tags.length) rows.push({ label: t('Tags'), value: tags.map(tag => `#${tag}`).join(' ') })
  const binding = form.binding
  if (binding) {
    rows.push({ label: t('Project'), value: `${binding.projectName}${boundProject(state.projects, binding) ? ` · ${binding.hostId}` : ` (${t('not listed')})`}` })
    if (binding.kind === 'workspace') rows.push({ label: t('Workspace'), value: binding.workspaceName })
  } else if (form.custom) rows.push({ label: t('Project'), value: form.customProject || t('Other name…') })
  else if (form.project) rows.push({ label: t('Project'), value: form.project })
  return rows
}
function QuickPreview({ state, t }: { state: UiState; t: T }) {
  const quick = state.quick!
  const rows = quickRows(state, quick.form, t)
  const deadlineBlocker = quickDeadlineBlocker(quick.form.deadline, t)
  const binding = quick.form.binding
  const parent = binding && projectKey(binding.hostId, binding.projectId)
  const missingList = !state.prefs.lists.some(list => list.id === quick.list)
  const listOptions: PickerOption[] = state.prefs.lists.map(list => ({ value: list.id, label: list.title }))
  return <>
    <section className="quick-group" aria-labelledby="quick-source-heading">
      <h3 className="quick-group-title" id="quick-source-heading">{t('Source text')}</h3>
      <Field label={t('Quick entry text')}><Textarea rows={2} data-input="quick-source" data-scope="add" value={quick.source}
        placeholder={t('Fix login tomorrow 18:00 #bug !high')} aria-describedby="quick-entry-help" /></Field>
      <span className="hint" id="quick-entry-help">{t('Put markers at the end of one line, separated by spaces. Editing this text rebuilds the preview.')}</span>
    </section>
    <section className="quick-group" aria-labelledby="quick-summary-heading">
      <h3 className="quick-group-title" id="quick-summary-heading">{t('Parsed summary')}</h3>
      {rows.length > 0 && <dl className="quick-summary">{rows.map(row => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>}
      <div role="status" className="hint">
        {deadlineBlocker && <div id="quick-deadline-blocker">{deadlineBlocker}</div>}
        {quick.unrecognized.length > 0 && <div>{t('Kept in text: {tokens}', { tokens: quick.unrecognized.join(' · ') })}</div>}
        {quickDeadlinePast(quick, Date.now()) && <div>{t('This deadline is in the past.')}</div>}
        {!quickTargetReady(quick, state) && <div>{t('The selected list or target is no longer available. Choose another.')}</div>}
      </div>
      {QUICK_REFERENCE_CATEGORIES.map(category => {
        const reference = quick.references[category]
        if (!reference || reference.resolved) return null
        const workspace = category === 'workspace'
        const waiting = workspace && !!quick.references.target && !quick.references.target.resolved
        const placeholder = t(waiting ? 'Resolve the list or project first' : reference.choices.length > 1 ? 'Multiple matches. Choose one…' : 'Choose a match…')
        const options: PickerOption[] = [{ value: 'keep', label: t('Keep as text') }, ...reference.choices.map((choice, position) => ({
          value: String(position),
          disabled: choice.kind === 'workspace' && (parent ? choice.parent !== parent : !!quick.form.project || quick.form.custom),
          label: choice.kind === 'list' ? t('List: {name}', { name: choice.label }) :
            choice.kind === 'label' ? t('Project label: {name}', { name: choice.label }) : choice.label
        }))]
        return <Picker key={category} state={state} scope="add" field={`quick-reference-${category}`} label={reference.token} value="" options={options}
          disabled={waiting} placeholder={placeholder} wrapOptions />
      })}
      <Picker state={state} scope="add" field="quick-list" label={t('List')} value={quick.list} options={listOptions}
        placeholder={missingList ? t('Choose a list…') : undefined} wrapOptions />
    </section>
  </>
}
function QuickFields({ t, children }: { t: T; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return <section className="quick-group quick-fields" aria-labelledby="quick-fields-heading">
    <div className="quick-fields-head">
      <h3 className="quick-group-title" id="quick-fields-heading">{t('Structured fields')}</h3>
      <button type="button" className="text-button quick-fields-toggle" aria-expanded={open} aria-controls="quick-fields-body"
        onClick={() => setOpen(value => !value)}>{t(open ? 'Hide structured fields' : 'Show structured fields')}</button>
    </div>
    <div className="quick-fields-body" id="quick-fields-body" hidden={!open}>{children}</div>
  </section>
}

export function TaskFields({ state, form, scope }: { state: UiState; form: TaskForm; scope: Scope }) {
  const t = translator(state.prefs.language)
  const [title, ...details] = form.text.split('\n')
  const busy = state.savingForms.includes(scope)
  const quick = scope === 'add' ? state.quick : undefined
  const needsTarget = quick && (!quickReferencesReady(quick) || !quickTargetReady(quick, state))
  const deadlineBlocker = quick ? quickDeadlineBlocker(form.deadline, t) : ''
  const fields = <Fragment key={quick?.source}>
    <Field label={t('Task title (required)')}><Input data-input="task-title" data-scope={scope} aria-label={t('Task title')} aria-invalid={!title.trim()} placeholder={t('A short task title')} required value={title} /></Field>
    <Field label={t('Task content')}><Textarea rows={3} data-input="text" data-scope={scope} aria-label={t('Task content')} placeholder={t('Details or a checklist. Type / for formatting.')} value={details.join('\n')} /></Field>
    <Field label={t('Acceptance criteria (optional)')}><Textarea rows={2} data-input="acceptance" data-scope={scope} aria-label={t('Acceptance criteria (optional)')} placeholder={t('What must be true when this task is finished?')} value={form.acceptance ?? ''} /></Field>
    <div className="form-row"><Field label={t('Project')}><ProjectPicker state={state} form={form} scope={scope} t={t} /></Field><WorkspacePicker state={state} form={form} scope={scope} t={t} />
      {form.custom && <Field label={t('Project name')}><Input data-input="customProject" data-scope={scope} placeholder={t('New project name, e.g. website')} maxLength={60} aria-label={t('Project name')} value={form.customProject} /></Field>}</div>
    {(state.coverage.projects !== 'listed' || state.coverage.workspaces !== 'listed') && <div className="hint directory-hint">{t('The directory may be incomplete. You can still save a to-do.')} <Action className="text-button" act="refresh-directory">{t('Refresh')}</Action></div>}
    <div className="form-row"><Deadline state={state} form={form} scope={scope} t={t} /></div><Reminder state={state} form={form} scope={scope} t={t} />
    <div className="form-row"><Picker state={state} scope={scope} field="priority" label={t('Priority')} value={form.priority}
      options={(['none', ...PRIORITIES.filter(p => p !== 'none')] as const).map(p => ({ value: p, label: t(PRIORITY_LABELS[p]) }))} />
      <Field label={t('Tags')}><Input data-input="tags" data-scope={scope} aria-label={t('Tags')} placeholder={t('Tags, e.g. bug, idea')} autoComplete="off" spellCheck={false} value={form.tags} /></Field></div>
    </Fragment>
  return <div className="form" data-scope={scope}><div className="dialog-content" inert={!!quick && busy}>
    {scope === 'add' && <div><Button className="ghost" act="quick-toggle" disabled={busy}>{t(quick ? 'Structured form' : 'Quick entry')}</Button></div>}
    {quick && <QuickPreview state={state} t={t} />}
    {quick ? <QuickFields t={t}>{fields}</QuickFields> : fields}
  </div><div className="form-actions"><Button className="ghost" act="form-cancel" scope={scope} disabled={busy}>{t('Cancel')}</Button><Button className="primary" act="form-submit" scope={scope} aria-describedby={deadlineBlocker ? 'quick-deadline-blocker' : undefined} disabled={busy || !title.trim() || !deadlineReady(form.deadline) || needsTarget}>{t(busy ? 'Saving…' : quick ? 'Create to-do' : scope === 'add' ? 'Add' : 'Save')}</Button></div></div>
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
    {!preview && !result && <div className="launch-fields">
      <Picker state={state} field="launch-project" label={t('Project')} name={t('Launch Project')} disabled={busy} value={projectValue}
        options={[...(unavailable && !parent ? [{ value: projectValue, label: t('Not listed — reselect Project') }] : []), { value: '', label: t('Choose Project…') },
          ...state.projects.map(p => ({ value: projectKey(p.hostId, p.id), label: `${choiceName(p, state.projects.filter(peer => peer.hostId === p.hostId))} · ${p.hostId}` }))]} />
      <Picker state={state} field="launch-workspace" label={t('Worktree')} name={t('Launch Worktree')} disabled={busy}
        value={unavailable && workspaceId ? 'missing' : workspaceId && parent ? targetKey(parent.hostId, parent.id, workspaceId) : ''}
        options={[...(unavailable && workspaceId ? [{ value: 'missing', label: t('Not listed — reselect Worktree') }] : []), { value: '', label: t('Choose Worktree…') },
          ...(parent ? parent.workspaces.filter(w => w.kind === 'worktree').map(w => ({ value: targetKey(parent.hostId, parent.id, w.id), label: workspaceLabel(w, parent.workspaces) })) : [])]} />
      <Picker state={state} field="launch-agent" label={t('Agent')} name={t('Launch Agent')} disabled={busy} value={action.agent}
        options={kinds.some(k => k.value === action.agent) ? kinds : [{ value: action.agent, label: action.agent }, ...kinds]} />
      </div>}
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
  return { scope, form: scope === 'add' ? state.quick?.form ?? state.draft : edit?.form, launch,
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
    onOpenAutoFocus={e => { e.preventDefault(); ref.current?.querySelector<HTMLElement>('input, textarea, .picker-trigger:not(:disabled)')?.focus({ preventScroll: true }) }}
    onCloseAutoFocus={e => { e.preventDefault(); onClose() }}
    onEscapeKeyDown={e => { e.preventDefault(); if (!e.isComposing && !model.busy) onDismiss() }}
    onInteractOutside={e => e.preventDefault()}>
    <dialog ref={attach} className={`task-dialog${model.scope ? ' composer' : ''}`} data-dialog-key={model.key} data-dialog-kind={model.scope ?? 'launch'} aria-labelledby="task-dialog-title" onCancel={e => e.preventDefault()}><Contents state={state} kinds={kinds} notice={notice} /></dialog>
  </Dialog.Content></Dialog.Portal></Dialog.Root>
}
