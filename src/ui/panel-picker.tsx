/** @jsxImportSource react */
import { useId, useLayoutEffect, useRef } from 'react'
import { Action } from './panel-events.tsx'
import { Choice } from './panel-menus.tsx'
import { Glyph, Menu } from './panel-primitives.tsx'
import type { PickerField, UiState } from './state.ts'

export type PickerOption = { value: string; label: string; disabled?: boolean }

export function Picker({ state, field, label, name = label, value, options, scope, task, describedBy, disabled, placeholder, wrapOptions }: {
  state: UiState; field: PickerField; label: string; name?: string; value: string; options: readonly PickerOption[]
  scope?: 'add' | 'edit'; task?: string; describedBy?: string; disabled?: boolean; placeholder?: string; wrapOptions?: boolean
}) {
  const anchor = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const act = `pick-${field}`
  const open = !disabled && state.popover === act
  const selected = options.find(option => option.value === value)?.label ?? placeholder ?? ''

  useLayoutEffect(() => {
    const trigger = anchor.current?.querySelector('button')
    const menu = anchor.current?.querySelector<HTMLElement>('.picker-popover')
    if (!trigger || !menu) return
    // The top layer keeps the menu reachable inside a scrolling native dialog.
    if (!menu.matches(':popover-open')) menu.showPopover()
    const place = () => {
      const box = trigger.getBoundingClientRect()
      const gap = parseFloat(getComputedStyle(menu).getPropertyValue('--popover-gap'))
      const edge = 8
      const below = innerHeight - box.bottom - gap - edge
      const above = box.top - gap - edge
      const naturalHeight = menu.scrollHeight + menu.offsetHeight - menu.clientHeight
      const upward = naturalHeight > below && above > below
      const room = upward ? above : below
      menu.style.maxHeight = room < naturalHeight ? `min(var(--popover-max-height), ${Math.max(0, room)}px)` : ''
      menu.style.top = `${upward ? box.top - gap - menu.offsetHeight : box.bottom + gap}px`
      menu.style.left = `${Math.max(edge, Math.min(box.left, innerWidth - menu.offsetWidth - edge))}px`
    }
    place()
    window.addEventListener('resize', place)
    document.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      document.removeEventListener('scroll', place, true)
    }
  })

  return <div className="form-field"><span className="field-label">{label}</span><div className="anchor picker-anchor" ref={anchor}>
    <Action className="field picker-trigger" act={`${act}-toggle`} scope={scope} task={task} popup="menu" disabled={disabled}
      aria-label={`${name}: ${selected}`} aria-describedby={describedBy} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}>
      <span className="grow scope-value">{selected}</span><Glyph name="chevron" />
    </Action>
    {open && <Menu className={`picker-popover${wrapOptions ? ' wrap-options' : ''}`} label={name} id={menuId} popover="manual">
      {options.map(option => <Choice key={option.value} act={act} scope={scope} task={task} value={option.value} text={option.label} checked={option.value === value} disabled={option.disabled} tabIndex={-1} radio />)}
    </Menu>}
  </div></div>
}
