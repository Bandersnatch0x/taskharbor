import { moveTodo } from './task-query.ts'
import type { Todo } from '../core/types.ts'

export function installTaskDrag(host: HTMLElement, model: {
  tasks: () => readonly Todo[]
  visible: () => readonly Todo[]
  commit: (tasks: Todo[]) => void
}): () => void {
  const lifetime = new AbortController()
  let active: { id: string; card: HTMLElement } | undefined
  const clearMarkers = () => host.querySelectorAll('.drop-before, .drop-after')
    .forEach(card => card.classList.remove('drop-before', 'drop-after'))
  function finish() {
    active?.card.classList.remove('dragging')
    active = undefined
    clearMarkers()
    document.body.classList.remove('is-dragging')
  }
  function destination(event: DragEvent) {
    if (!active || !(event.target instanceof Element)) return
    const card = event.target.closest<HTMLElement>('.row[data-id]')
    const id = card?.dataset.id
    if (!card || !id || id === active.id) return
    const visible = new Map(model.visible().map(task => [task.id, task]))
    const source = visible.get(active.id)
    const target = visible.get(id)
    if (!source || !target || source.done !== target.done) return
    const bounds = card.getBoundingClientRect()
    const edge = event.clientY - bounds.top < bounds.height / 2 ? 'before' : 'after'
    return { card, id, edge } as const
  }
  host.addEventListener('dragstart', event => {
    if (!(event.target instanceof Element) || !event.dataTransfer) return
    const handle = event.target.closest<HTMLElement>('[data-drag]')
    const card = handle?.closest<HTMLElement>('.row')
    const id = handle?.dataset.drag
    if (!card || !id || !model.visible().some(task => task.id === id)) return
    finish()
    const drag = { id, card }
    active = drag
    const bounds = card.getBoundingClientRect()
    event.dataTransfer.setData('text/plain', id)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setDragImage(card, event.clientX - bounds.left, event.clientY - bounds.top)
    requestAnimationFrame(() => {
      if (active !== drag) return
      card.classList.add('dragging')
      document.body.classList.add('is-dragging')
    })
  }, { signal: lifetime.signal })
  host.addEventListener('dragover', event => {
    clearMarkers()
    const target = destination(event)
    if (!target || !event.dataTransfer) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    target.card.classList.add('drop-' + target.edge)
  }, { signal: lifetime.signal })
  host.addEventListener('drop', event => {
    const target = destination(event)
    const source = active?.id
    finish()
    if (!target || !source) return
    event.preventDefault()
    model.commit(moveTodo(model.tasks(), model.visible(), source, target.id, target.edge))
  }, { signal: lifetime.signal })
  host.addEventListener('dragend', finish, { signal: lifetime.signal })
  return () => { lifetime.abort(); finish() }
}
