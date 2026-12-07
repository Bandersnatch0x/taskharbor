/** @jsxImportSource react */
import { renderToStaticMarkup } from 'react-dom/server.node'
import { dialogModel, TaskFields, LaunchFields } from './task-dialog.tsx'
import { translator } from '../core/i18n.ts'
import type { TaskForm, UiState, RowAction } from './state.ts'

// Isolated render checks use the same React fields as the mounted panel.
export function taskForm(state: UiState, form: TaskForm, scope: 'add' | 'edit'): string {
  return renderToStaticMarkup(<TaskFields state={state} form={form} scope={scope} />)
}
export function launchSection(state: UiState, action: Extract<RowAction, { kind: 'launch' }>, kinds: readonly { value: string; label: string }[]): string {
  return renderToStaticMarkup(<LaunchFields state={state} action={action} kinds={kinds} />)
}
export function composer(state: UiState, kinds: readonly { value: string; label: string }[] = []): string {
  const model = dialogModel(state)
  if (!model) return ''
  const t = translator(state.prefs.language)
  return renderToStaticMarkup(<dialog className={`task-dialog${model.scope ? ' composer' : ''}`} aria-labelledby="task-dialog-title" data-dialog-key={model.key} data-dialog-kind={model.scope ?? 'launch'}>
    <h2 id="task-dialog-title">{t(model.title)}</h2>
    {model.scope && model.form ? <TaskFields state={state} form={model.form} scope={model.scope} /> : model.launch ? <LaunchFields state={state} action={model.launch} kinds={kinds} /> : null}
  </dialog>)
}
