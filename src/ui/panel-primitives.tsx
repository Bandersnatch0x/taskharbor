/** @jsxImportSource react */
import type { ReactNode } from 'react'
import { Action, usePopupBoundary, type PopupKind } from './panel-events.tsx'
import { drawings, type IconName } from './icons.ts'

export function Glyph({ name, className = '' }: { name: IconName; className?: string }) {
  return <svg className={`icon${className ? ` ${className}` : ''}`} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    focusable="false" dangerouslySetInnerHTML={{ __html: drawings[name] }} />
}

export function Tool({ act, name, label, task, ...props }: {
  act: string; name: IconName; label: string; task?: string; popup?: PopupKind
  'aria-expanded'?: boolean; 'aria-haspopup'?: 'menu' | 'dialog'; 'data-on'?: string; disabled?: boolean
}) {
  return <Action className="icon-button" act={act} task={task} title={label} aria-label={label} {...props}><Glyph name={name} /></Action>
}

export function Menu({ children, className = '', role = 'menu', label, id, popover }: {
  children: ReactNode; className?: string; role?: 'menu' | 'dialog'; label?: string; id?: string; popover?: 'manual'
}) {
  const ref = usePopupBoundary<HTMLDivElement>('menu')
  return <div ref={ref} className={`popover ${className}`} role={role} aria-label={label} id={id} popover={popover}>{children}</div>
}

export function Rule() { return <div className="menu-rule" role="separator" /> }
