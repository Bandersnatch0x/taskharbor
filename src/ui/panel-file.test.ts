import { assert, test } from 'orca/testing'
import { savePanelFile, type PanelFileRequest } from './panel-file.ts'

function fixture() {
  const calls: PanelFileRequest[] = []
  const notices: { tone: string; text: string; values?: Record<string, string | number> }[] = []
  let closed = 0
  return {
    calls,
    notices,
    get closed() { return closed },
    options: (files: { saveAs(options: PanelFileRequest): Promise<{ status: 'saved' | 'cancelled' }> } | undefined) => ({
      suggestedName: 'report.md', mimeType: 'text/markdown', data: '# Report', files,
      close: () => { closed++ },
      notify: (tone: 'success' | 'danger', text: string, values?: Record<string, string | number>) => { notices.push({ tone, text, values }) },
      formatError: (error: unknown) => `formatted:${String(error)}`,
    }),
  }
}

test('savePanelFile closes first and passes the exact save request', async () => {
  const state = fixture()
  const files = { saveAs: async (request: PanelFileRequest) => { state.calls.push(request); return { status: 'saved' as const } } }
  savePanelFile(state.options(files))
  await new Promise<void>(resolve => queueMicrotask(resolve))
  assert.equal(state.closed, 1)
  assert.deepEqual(state.calls, [{ suggestedName: 'report.md', mimeType: 'text/markdown', data: '# Report' }])
  assert.deepEqual(state.notices, [{ tone: 'success', text: 'Saved {name}.', values: { name: 'report.md' } }])
})

test('cancelled saves do not report success', async () => {
  const state = fixture()
  savePanelFile(state.options({ saveAs: async () => ({ status: 'cancelled' as const }) }))
  await new Promise<void>(resolve => queueMicrotask(resolve))
  assert.equal(state.closed, 1)
  assert.deepEqual(state.notices, [])
})

test('missing file support reports without calling a host', () => {
  const state = fixture()
  savePanelFile(state.options(undefined))
  assert.equal(state.closed, 1)
  assert.deepEqual(state.calls, [])
  assert.deepEqual(state.notices, [{ tone: 'danger', text: 'This Orca cannot save files from a plugin.', values: undefined }])
})

test('host rejection reports the formatted error', async () => {
  const state = fixture()
  savePanelFile(state.options({ saveAs: async () => { throw new Error('offline') } }))
  await new Promise<void>(resolve => queueMicrotask(resolve))
  await new Promise<void>(resolve => queueMicrotask(resolve))
  assert.deepEqual(state.notices, [{ tone: 'danger', text: 'Could not save: {error}', values: { error: 'formatted:Error: offline' } }])
})
