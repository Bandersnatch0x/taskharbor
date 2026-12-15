/** @jsxImportSource react */
import { useLayoutEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { Content, LoadState, Notice } from './panel-content.tsx'
import { Navigation } from './panel-header.tsx'
import { Summary } from './panel-summary.tsx'
import { Glyph } from './panel-primitives.tsx'
import { Action, PanelEventProvider, usePanelEvents, type PanelEvents } from './panel-events.tsx'
import { DialogView, dialogModel } from './task-dialog.tsx'
import { effectiveLanguage, translator } from '../core/i18n.ts'
import { showsTaskFilters, taskDataReady, type UiState } from './state.ts'

interface PanelProps {
  host: HTMLElement
  state: UiState
  events: PanelEvents
  kinds: readonly { value: string; label: string }[]
  dismiss: () => void
  closed: () => void
  importFile: (file: File) => void
}

function Surface({ children }: { children: ReactNode }) {
  const events = usePanelEvents()
  return <div style={{ display: 'contents' }} onKeyDown={event => events?.key(event.nativeEvent)}
    onPointerDownCapture={event => { if (event.target instanceof Element) events?.backdrop(event.target) }}>{children}</div>
}

function openRescueDialog(dialog: HTMLDialogElement | null) {
  if (dialog && !dialog.open) dialog.showModal()
}

function RescueDialog({ state }: { state: UiState }) {
  const events = usePanelEvents()
  const preview = state.rescuePreview
  if (!preview) return null
  const t = translator(state.prefs.language)
  return <dialog ref={openRescueDialog} className="task-dialog" aria-labelledby="rescue-title" aria-describedby="rescue-rules rescue-empty"
    onCancel={event => {
      event.preventDefault()
      const cancel = event.currentTarget.querySelector<HTMLButtonElement>('[data-act="rescue-cancel"]')
      if (cancel) events?.action('rescue-cancel', cancel)
    }}>
    <div className="dialog-header"><h2 id="rescue-title">{t('Restore rescue backup')}</h2></div>
    <div className="dialog-content">
      <p id="rescue-rules">{t('The rescue file contains full prompts and paths. Restore requires an empty ledger and has no in-app undo.')}</p>
      <p id="rescue-empty">{t('An empty ledger has no task records, activity, launch history or custom preferences. Default preferences are allowed.')}</p>
      <p>{t('{todos} task records · {prefs} preference fields · {activity} activity records · {launches} launch records', {
        todos: preview.todos, prefs: preview.prefs, activity: preview.activity, launches: preview.launches
      })}</p>
      <p>{t('{count} history records refer to duplicate IDs. They remain associated with their old ID group.', { count: preview.unresolved })}</p>
      <ul aria-label={t('Duplicate legacy IDs')}>{preview.groups.map(group => <li key={group.id}>{t('{id} · {count} occurrences', { id: group.id, count: group.count })}</li>)}</ul>
      {!preview.canRestore && <p role="alert">{t('A rescue backup requires an empty ledger. Nothing was restored.')}</p>}
    </div>
    <div className="form-actions"><Action className="button ghost" act="rescue-cancel">{t(preview.canRestore ? 'Cancel' : 'Close')}</Action>
      {preview.canRestore && <Action className="button primary" act="rescue-confirm">{t('Restore backup')}</Action>}</div>
  </dialog>
}

function Panel({ host, state, events, kinds, dismiss, closed, importFile }: PanelProps) {
  const t = translator(state.prefs.language)
  const now = Date.now()
  const model = dialogModel(state)
  useLayoutEffect(() => {
    const release: (() => void)[] = []
    document.documentElement.lang = effectiveLanguage(state.prefs.language, navigator.language)
    for (const field of host.querySelectorAll<HTMLTextAreaElement>('textarea.textarea')) {
      field.style.height = 'auto'
      field.style.height = `${field.scrollHeight + 2}px`
    }
    for (const panel of host.querySelectorAll<HTMLElement>('.center-popover')) {
      release.push(events.protect('center', panel))
      if (typeof panel.showPopover === 'function' && !panel.matches(':popover-open')) panel.showPopover()
      const trigger = host.querySelector<HTMLElement>(`[aria-controls="${panel.id}"]`)
      if (!trigger) continue
      release.push(events.protect('center', trigger))
      const box = trigger.getBoundingClientRect()
      const below = innerHeight - box.bottom - 8
      const above = box.top - 8
      const upward = below < 180 && above > below
      Object.assign(panel.style, {
        left: `${Math.max(8, Math.min(box.left, innerWidth - panel.offsetWidth - 8))}px`,
        maxHeight: `${Math.max(80, upward ? above : below)}px`,
      })
      panel.style.top = `${upward ? Math.max(8, box.top - panel.offsetHeight - 4) : box.bottom + 4}px`
    }
    return () => { for (const dispose of release) dispose() }
  })
  const notice = <div id="toast"><Notice state={state} /></div>
  return <PanelEventProvider value={events}><Surface><div id="app">
    <div id="header"><Navigation state={state} now={now} /></div><div id="composer" />
    <div className="toolbar" id="toolbar" hidden={!showsTaskFilters(state.screen) || !state.searching}><label className="search"><Glyph name="search" />
      <input id="search" type="search" placeholder={t('Search to-dos')} aria-label={t('Search to-dos')} data-input="search" autoComplete="off" spellCheck={false} value={state.search}
        onChange={event => events.input(event.currentTarget)} />
      <button id="search-clear" type="button" data-act="search-clear" aria-label={t('Clear search')} hidden={!state.search} onClick={event => events.action('search-clear', event.currentTarget)}><Glyph name="close" /></button>
    </label></div>
    <div id="summary"><Summary state={state} now={now} /></div><div id="list"><LoadState state={state} />{taskDataReady(state) ? <Content state={state} now={now} /> : null}</div>
  </div>{!model && notice}
  <DialogView container={host} state={state} kinds={kinds} onDismiss={dismiss} onClose={closed} notice={notice} />
  <RescueDialog state={state} />
  <input id="import-file" type="file" accept=".json,.md,.markdown,.txt,application/json,text/markdown,text/plain" hidden onChange={event => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (file) importFile(file)
  }} /></Surface></PanelEventProvider>
}

export function mountPanel(host: HTMLElement) {
  const root = createRoot(host)
  return {
    render: (props: Omit<PanelProps, 'host'>) => flushSync(() => root.render(<Panel {...props} host={host} />)),
    dispose: () => root.unmount(),
  }
}
