import { applySlash, matchSlash, planTaskInput, slashQuery } from '../core/task-text.ts'
import type { Language } from '../core/i18n.ts'
import { formatMenu } from './format-menu.ts'
import { translator } from '../core/i18n.ts'

// One menu owns its field, selection and listeners for the lifetime of the panel.
export function installTextCommands(host: HTMLElement, changed: (field: HTMLTextAreaElement) => void, language: () => Language) {
  const lifetime = new AbortController()
  type Session = { field: HTMLTextAreaElement; popup: HTMLDivElement; query: NonNullable<ReturnType<typeof slashQuery>>; commands: ReturnType<typeof matchSlash>; active: number }
  let session: Session | undefined

  function write(field: HTMLTextAreaElement, text: string, start: number, end = start): void {
    field.setRangeText(text, 0, field.value.length, 'end')
    field.setSelectionRange(start, end)
    changed(field)
  }

  function input(field: HTMLTextAreaElement): void {
    changed(field)
    update(field)
  }

  function close(): void {
    if (!session) return
    session.popup.remove()
    session.field.removeAttribute('aria-controls')
    session.field.removeAttribute('aria-activedescendant')
    session = undefined
  }

  function paint(): void {
    if (!session) return
    const { field, popup, commands, active } = session
    popup.innerHTML = formatMenu(commands, active, language())
    popup.querySelectorAll<HTMLElement>('[data-slash]').forEach((element, index) => { element.id = `task-command-${index}` })
    const selected = popup.querySelector<HTMLElement>('[aria-selected="true"]')
    if (selected) {
      field.setAttribute('aria-activedescendant', selected.id)
      selected.scrollIntoView({ block: 'nearest' })
    } else field.removeAttribute('aria-activedescendant')
  }

  function choose(index: number): void {
    if (!session || !Number.isInteger(index) || !session.commands[index]) return
    const { field, commands } = session
    const caret = field.selectionStart
    const query = field.selectionStart === field.selectionEnd ? slashQuery(field.value, caret) : null
    const command = query && matchSlash(query.query).find(candidate => candidate.id === commands[index].id)
    if (!query || !command) return close()
    const result = applySlash(field.value, query, caret, command)
    close()
    field.focus()
    write(field, result.text, result.selectionStart, result.selectionEnd)
  }

  function update(field: HTMLTextAreaElement): void {
    const query = field.selectionStart === field.selectionEnd ? slashQuery(field.value, field.selectionStart) : null
    const container = field.closest('dialog')
    if (!query || !container) return close()
    const commands = matchSlash(query.query)
    if (!commands.length && query.query.length > 2) return close()
    if (session?.field !== field) close()
    const popup = session?.popup ?? document.createElement('div')
    popup.className = 'popover slash-popover'
    popup.id = 'task-text-commands'
    popup.setAttribute('role', 'listbox')
    popup.setAttribute('aria-label', translator(language())('Text formats'))
    container.append(popup)
    const box = field.getBoundingClientRect()
    Object.assign(popup.style, { left: `${box.left}px`, width: `${box.width}px`, top: `${Math.min(box.bottom + 4, innerHeight - 104)}px`, maxHeight: `${Math.max(80, Math.min(250, innerHeight - box.bottom - 24))}px` })
    session = { field, popup, query, commands, active: 0 }
    field.setAttribute('aria-controls', popup.id)
    paint()
  }

  function key(event: KeyboardEvent): void {
    const field = event.target
    if (event.defaultPrevented || event.isComposing || !(field instanceof HTMLTextAreaElement) || field.dataset.input !== 'text' || !host.contains(field)) return
    if (session?.field === field) switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault()
        const count = session.commands.length
        if (count) session.active = (session.active + (event.key === 'ArrowDown' ? 1 : count - 1)) % count
        paint()
        return
      }
      case 'Enter':
      case 'Tab':
        if (!session.commands.length) return
        event.preventDefault()
        choose(session.active)
        return
      case 'Escape':
        event.preventDefault()
        close()
        return
      case 'ArrowLeft':
      case 'ArrowRight':
        close()
    }
    if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || field.selectionStart !== field.selectionEnd) return
    const edit = planTaskInput(field.value, field.selectionStart, 'Enter')
    if (!edit) return
    event.preventDefault()
    write(field, edit.text, edit.selectionStart, edit.selectionEnd)
  }
  host.addEventListener('beforeinput', event => {
    const field = event.target
    if (event.defaultPrevented || !event.cancelable || event.isComposing || event.inputType !== 'insertText' || event.data !== '[' ||
      !(field instanceof HTMLTextAreaElement) || field.dataset.input !== 'text' || !host.contains(field) || field.selectionStart !== field.selectionEnd) return
    const edit = planTaskInput(field.value, field.selectionStart, '[')
    if (!edit) return
    event.preventDefault()
    write(field, edit.text, edit.selectionStart, edit.selectionEnd)
    update(field)
  }, { signal: lifetime.signal })
  host.addEventListener('mousedown', event => {
    const item = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-slash]') : null
    if (!item || !session?.popup.contains(item)) return
    event.preventDefault() // Preserve the text selection until the command has applied.
    choose(Number(item.dataset.slash))
  }, { signal: lifetime.signal })
  host.addEventListener('focusout', event => { if (event.target === session?.field) close() }, { signal: lifetime.signal })
  window.addEventListener('resize', close, { signal: lifetime.signal })
  return { close, input, key, dispose: () => { close(); lifetime.abort() }, get field() { return session?.field } }
}
