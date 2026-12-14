/** @jsxImportSource react */
import { useLayoutEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { Content, LoadState, Notice } from './panel-content.tsx'
import { Navigation } from './panel-header.tsx'
import { Summary } from './panel-summary.tsx'
import { Glyph } from './panel-primitives.tsx'
import { PanelEventProvider, usePanelEvents, type PanelEvents } from './panel-events.tsx'
import { DialogView, dialogModel } from './task-dialog.tsx'
import { effectiveLanguage, translator } from '../core/i18n.ts'
import { taskDataReady, type UiState } from './state.ts'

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
    <div className="toolbar" id="toolbar" hidden={state.screen === 'review' || state.screen === 'review-queue' || !state.searching}><label className="search"><Glyph name="search" />
      <input id="search" type="search" placeholder={t('Search to-dos')} aria-label={t('Search to-dos')} data-input="search" autoComplete="off" spellCheck={false} value={state.search}
        onChange={event => events.input(event.currentTarget)} />
      <button id="search-clear" type="button" data-act="search-clear" aria-label={t('Clear search')} hidden={!state.search} onClick={event => events.action('search-clear', event.currentTarget)}><Glyph name="close" /></button>
    </label></div>
    <div id="summary"><Summary state={state} now={now} /></div><div id="list"><LoadState state={state} />{taskDataReady(state) ? <Content state={state} now={now} /> : null}</div>
  </div>{!model && notice}
  <DialogView container={host} state={state} kinds={kinds} onDismiss={dismiss} onClose={closed} notice={notice} />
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
