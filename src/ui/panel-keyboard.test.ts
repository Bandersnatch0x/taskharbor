import { assert, test } from 'orca/testing'
import { initialState } from './state.ts'
import { handlePanelKeyboard, type PanelKeyboardContext } from './panel-keyboard.ts'

test('Escape cancels bulk delete and returns focus to its non-destructive trigger', () => {
  const state = { ...initialState(), confirmClear: true }
  const focused: string[] = []
  let prevented = false
  const target = { id: '', dataset: {}, closest: () => null } as unknown as HTMLElement
  const event = { key: 'Escape', target, defaultPrevented: false, preventDefault() { prevented = true } } as unknown as KeyboardEvent
  const context: PanelKeyboardContext = {
    state,
    textCommands: { key() {} },
    menuOrigin: () => undefined,
    focusAction: action => { if (action) focused.push(action.act) },
    publish() {},
    selectCalendarDay() {},
    nudgeFromGrip() {},
    endRename() {},
    setSearching() {},
    closeCenters() {},
    dismissRemoved() {},
    dismissMenus() {},
    dismissRow() {},
    closeAddForm() {},
    dismissClear: () => { state.confirmClear = false; focused.push('clear-ask') },
    submitForm() {},
  }
  handlePanelKeyboard(event, context)
  assert.equal(state.confirmClear, false)
  assert.equal(prevented, true)
  assert.deepEqual(focused, ['clear-ask'])
})
