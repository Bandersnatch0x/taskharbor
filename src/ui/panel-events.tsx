/** @jsxImportSource react */
import { createContext, useContext, useLayoutEffect, useMemo, useRef, type ComponentProps, type ReactNode } from 'react'

export type ValueControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
export type PopupKind = 'menu' | 'center'
export interface PanelEvents {
  action: (name: string, control: HTMLElement) => void
  input: (control: ValueControl) => void
  key: (event: KeyboardEvent) => void
  rename: (keep: boolean) => void
  backdrop: (target: Element) => void
  edit: (id: string) => void
  protect: (kind: PopupKind, node: HTMLElement) => () => void
}

const Events = createContext<PanelEvents | null>(null)
export const PanelEventProvider = Events.Provider
export function usePanelEvents() { return useContext(Events) }

export function usePopupBoundary<T extends HTMLElement>(kind?: PopupKind) {
  const events = usePanelEvents()
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    if (kind && ref.current) return events?.protect(kind, ref.current)
  }, [events, kind])
  return ref
}

export function Action({ act, value, task, scope, popup, children, ...props }:
  Omit<ComponentProps<'button'>, 'onClick' | 'value'> & {
    act: string; value?: string; task?: string; scope?: string; popup?: PopupKind; children?: ReactNode
  }) {
  const events = usePanelEvents()
  const ref = usePopupBoundary<HTMLButtonElement>(popup)
  return <button type="button" {...props} ref={ref} data-act={act} data-value={value} data-id={task} data-scope={scope}
    onClick={event => { event.stopPropagation(); events?.action(act, event.currentTarget) }}>{children}</button>
}

// These are project-generated, escaped views. Task Markdown gets a smaller allowlist.
export function Markup({ html, className, body = false, editTask }: { html: string; className?: string; body?: boolean; editTask?: string }) {
  const events = usePanelEvents()
  const ref = useRef<HTMLDivElement>(null)
  const markup = useMemo(() => ({ __html: html }), [html])
  useLayoutEffect(() => {
    const host = ref.current
    if (!host || !events) return
    const life = new AbortController()
    const release = body ? [] : [...host.querySelectorAll<HTMLElement>('.popover, [aria-haspopup]')]
      .map(node => events.protect('menu', node))
    // Unmanaged HTML fields have no React value tracker; consume their native events here.
    host.addEventListener('input', event => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) events.input(event.target)
    }, { signal: life.signal })
    host.addEventListener('change', event => {
      if (event.target instanceof HTMLSelectElement) events.input(event.target)
    }, { signal: life.signal })
    return () => { life.abort(); for (const dispose of release) dispose() }
  }, [events, html, body])
  return <div ref={ref} className={className} dangerouslySetInnerHTML={markup} onDoubleClick={event => {
    if (!editTask || !(event.target instanceof Element) || event.target.closest('[data-act], label')) return
    event.stopPropagation()
    window.getSelection()?.removeAllRanges()
    events?.edit(editTask)
  }} onClick={event => {
    if (!(event.target instanceof Element)) return
    const control = event.target.closest<HTMLElement>('[data-act]')
    if (!control || !event.currentTarget.contains(control) || control.matches(':disabled')) return
    const act = control.dataset.act
    if (!act || (body && act !== 'link' && act !== 'box')) return
    event.stopPropagation()
    if (act === 'link') event.preventDefault()
    events?.action(act, control)
  }} />
}
