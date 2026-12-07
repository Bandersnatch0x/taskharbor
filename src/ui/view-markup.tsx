/** @jsxImportSource react */
import { renderToStaticMarkup } from 'react-dom/server.node'
import { Content, LoadState, Notice } from './panel-content.tsx'
import { FilterMenu, ListsMenu, SettingsMenu } from './panel-menus.tsx'
import { Navigation } from './panel-header.tsx'
import { Summary } from './panel-summary.tsx'
import { TaskCard } from './task-card.tsx'
import type { UiState } from './state.ts'
import type { Todo } from '../core/types.ts'
export { scopeCascade } from './scope-markup.ts'
export { ageOf, isLong } from './task-card.tsx'

export const filterPopover = (state: UiState) => renderToStaticMarkup(<FilterMenu state={state} />)
export const settingsPopover = (state: UiState) => renderToStaticMarkup(<SettingsMenu state={state} />)
export const listsPopover = (state: UiState) => renderToStaticMarkup(<ListsMenu state={state} />)
export const header = (state: UiState, now: number) => renderToStaticMarkup(<Navigation state={state} now={now} />)
export const summary = (state: UiState, now: number) => renderToStaticMarkup(<Summary state={state} now={now} />)
export const row = (state: UiState, todo: Todo, now: number) => renderToStaticMarkup(<TaskCard state={state} task={todo} now={now} />)
export const list = (state: UiState, now: number) => renderToStaticMarkup(<Content state={state} now={now} />)
export const loadState = (state: UiState) => renderToStaticMarkup(<LoadState state={state} />)
export const toast = (state: UiState) => renderToStaticMarkup(<Notice state={state} />)
