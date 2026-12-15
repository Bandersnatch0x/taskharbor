import type { OrcaWorkerApi } from 'orca/worker'
import { parseTodosWithPreserved, sameAgentLink, validAgentLinkRef, type StoredTodos } from '../core/todo-decoder.ts'
import { listOf, pendingReview, withDone } from '../core/todos.ts'
import { applyTodoChanges, applyTodoUndo, assertUniqueTodoWrites, patchBetween, uniqueTodo, type TodoUndo, type TodoUndoData } from '../core/todo-changes.ts'
import { parseTodoChanges, undoToken } from './todo-input.ts'
import { importFile, type ListName } from '../core/transfer.ts'
import { validId } from '../core/binding.ts'
import { createHash, randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { dayOf } from '../core/deadline.ts'
import { DEFAULT_LIST, PREFS_KEY, TODOS_KEY, type Todo } from '../core/types.ts'
import type { Directory, ImportResult, Outcome } from '../protocol.ts'
import { applyRemoval, parseRemovedTarget, removedWorkspace } from '../core/removal.ts'
import { hostDirectory } from './directory.ts'
import { checklistImport } from '../core/transfer.ts'
import type { InboxFile } from './files.ts'
import { DEFAULT_PREFS, mergePrefs, parsePrefs, type TodoList } from '../core/prefs.ts'
import { ACTIVITY_KEY, activitiesBetween, activityPage, parseActivity, type Activity, type ActivityActor } from '../core/activity.ts'
import { reviewSnapshot } from '../core/review.ts'
import { durableWrites, WRITE_JOURNAL_KEY } from './writes.ts'
import { backupHistory, DOWNLOAD_CHUNK_UNITS, DuplicateBackupIds, fullBackup, MAX_TRANSFER_BYTES, mergeHistory } from '../core/backup.ts'
import { parseRescueBackup, rescueContents, summarizeRescue } from '../core/rescue-backup.ts'
import { checkBackupDownloadSize, transferBuffers } from './transfers.ts'
import { LAUNCHES_KEY, parseLaunchJournal, type StoredLaunch } from '../core/launch-journal.ts'

interface TodoExtras {
  prefs?: object
  activity?: Activity[]
  launches?: StoredLaunch[]
  inboxReceipt?: string[]
  preserved?: unknown[]
}

function messageOf(error: unknown): string { return error instanceof Error ? error.message : String(error) }
async function attempt<T extends object>(run: () => Promise<T>): Promise<Outcome<T>> {
  try { return { ok: true, ...await run() } }
  catch (error) { return { ok: false, error: messageOf(error) } }
}
function rescueDigest(source: string): string {
  // Hash the exact code units carried by direct and chunked requests.
  return createHash('sha256').update(source, 'utf16le').digest('hex')
}

export function taskLedger(orca: OrcaWorkerApi, clock: () => number, newId: () => string) {
  let stopped = false
  const transfers = transferBuffers<ImportResult>(clock, randomUUID)
  const writes = durableWrites(orca.storage, message => orca.log(message))
  let queue: Promise<unknown> = writes.recover().catch(error => orca.log(`storage recovery: ${messageOf(error)}`))

  async function loadTodos(): Promise<StoredTodos> {
    const stored = parseTodosWithPreserved(await writes.read(TODOS_KEY))
    if (stored.preserved.length) orca.log(`保留了 ${stored.preserved.length} 条无法解码的记录；这些记录不参与任务操作。`)
    return stored
  }

  // Every change to the list is read, changed and written in turn, so a look at the inbox and
  // a look at the agents never write over each other.
  function queued<T>(run: () => Promise<T>, recover = true): Promise<T> {
    const task = queue.then(async () => {
      if (recover) await writes.recover()
      else if (await orca.storage.get(WRITE_JOURNAL_KEY) != null) throw new Error('A pending storage write must be recovered before using a rescue backup.')
      return run()
    })
    queue = task.catch(() => undefined)
    return task
  }
  async function commitTodos(before: StoredTodos, after: readonly Todo[], extra: TodoExtras, actor: ActivityActor): Promise<void> {
    const activities = activitiesBetween(before.todos, after, actor, clock(), randomUUID)
    const history = parseActivity(extra.activity ?? await writes.read(ACTIVITY_KEY))
    // ponytail: 结构去重为 O(n²)；大量损坏记录时改用结构哈希索引。
    const preserved = (extra.preserved ?? []).reduce<unknown[]>((records, record) =>
      records.some(old => isDeepStrictEqual(old, record)) ? records : [...records, record], before.preserved)
    await writes.write({
      [TODOS_KEY]: [...after, ...preserved],
      ...(extra.prefs ? { [PREFS_KEY]: extra.prefs } : {}),
      ...(extra.launches ? { [LAUNCHES_KEY]: extra.launches } : {}),
      ...(extra.inboxReceipt ? { 'inbox-receipt': extra.inboxReceipt } : {}),
      ...(activities.length || extra.activity ? { [ACTIVITY_KEY]: [...history, ...activities] } : {})
    } as never)
  }
  function changeTodos(change: (todos: Todo[], extra: TodoExtras) => readonly Todo[] | Promise<readonly Todo[]>, committed?: () => void, actor: ActivityActor = 'user'): Promise<void> {
    return queued(async () => {
      const before = await loadTodos()
      const extra: TodoExtras = {}
      const after = await change(before.todos, extra)
      assertUniqueTodoWrites(before.todos, after)
      const known = new Set(parsePrefs(extra.prefs ?? await writes.read(PREFS_KEY)).lists.map(list => list.id))
      const previous = new Map(before.todos.map(todo => [todo.id, listOf(todo)]))
      if (after.some(todo => !known.has(listOf(todo)) && previous.get(todo.id) !== listOf(todo))) throw new Error('That list was deleted. Choose another list.')
      if (after !== before.todos || Object.keys(extra).length) await commitTodos(before, after, extra, actor)
      committed?.()
    })
  }

  // Launch commands cross this seam once; serialization and journal writes stay here.
  function launches<T>(run: (todos: Todo[], entries: StoredLaunch[]) => Promise<{ value: T; entry?: StoredLaunch }>): Promise<T> {
    return queued(async () => {
      const result = await run((await loadTodos()).todos, parseLaunchJournal(await writes.read(LAUNCHES_KEY)))
      if (result.entry) {
        const entries = parseLaunchJournal(await writes.read(LAUNCHES_KEY))
        const index = entries.findIndex(entry => entry.preview.id === result.entry!.preview.id)
        if (index < 0) entries.push(result.entry)
        else entries[index] = result.entry
        await writes.write({ [LAUNCHES_KEY]: entries as never })
      }
      return result.value
    })
  }

  const undoReceipts = new Map<string, { data: TodoUndoData; list?: TodoList; expiresAt: number }>()
  let observedDirectory: Directory | undefined
  function refreshDirectory(): Promise<Directory> {
    return queued(async () => {
      const directory = await hostDirectory(orca.host, message => orca.log(message))
      observedDirectory = directory
      return directory
    })
  }
  void refreshDirectory().catch(error => orca.log(`directory: ${messageOf(error)}`))
  const removalWatch = orca.events.on('workspace.removed', async event => {
    if (stopped) return
    const beforeDirectory = observedDirectory
    let nextDirectory: Directory | undefined
    let count = 0
    try {
      await changeTodos(async todos => {
        nextDirectory = await hostDirectory(orca.host, message => orca.log(message))
        const proof = removedWorkspace(beforeDirectory, nextDirectory, event, clock())
        if (!proof) return todos
        const after = applyRemoval(todos, proof)
        count = after.filter((todo, index) => todo !== todos[index]).length
        return count ? after : todos
      }, () => { observedDirectory = nextDirectory }, 'system')
      if (count && orca.host.has('notifications.show')) {
        const result = await orca.host.call('notifications.show', { title: 'Workspace removed', body: `${count} to-dos kept. Review their targets in TaskHarbor.` })
        if (!result.delivered) orca.log('Workspace removal notice was not delivered; affected to-dos remain in the panel.')
      }
    } catch (error) {
      orca.log(`workspace.removed: ${messageOf(error)}`)
    }
  })
  function issueUndo(data: TodoUndoData, list?: TodoList): TodoUndo | undefined {
    if (!data.changes.length && !list) return undefined
    for (const [token, receipt] of undoReceipts) if (receipt.expiresAt <= clock()) undoReceipts.delete(token)
    // ponytail: 每个 worker 最多保留 50 次撤销，重启后旧回执失效。
    while (undoReceipts.size >= 50) undoReceipts.delete(undoReceipts.keys().next().value!)
    const token = randomUUID()
    undoReceipts.set(token, { data: structuredClone(data), ...(list ? { list: { ...list } } : {}), expiresAt: clock() + 10 * 60_000 })
    return { token, count: data.changes.length }
  }

  orca.panels.handle('todo.review', input => attempt(async () => {
    if (!input || typeof input.id !== 'string' || !input.id ||
      (input.action !== 'accept' && input.action !== 'changes_requested') ||
      !Number.isFinite(input.at) || !validAgentLinkRef(input.link)) {
      throw new Error('Invalid review request.')
    }
    let valid = false
    await changeTodos(todos => {
      const todo = uniqueTodo(todos, input.id)
      if (!todo || !sameAgentLink(todo.agent, input.link) || pendingReview(todo)?.at !== input.at) return todos
      const review = { status: input.action === 'accept' ? 'accepted' as const : 'changes_requested' as const, at: input.at }
      const updated = { ...todo, agent: { ...todo.agent!, review } }
      valid = true
      return input.action === 'accept' ? todos.map(candidate => candidate === todo ? withDone(updated, true, clock(), 'review') : candidate)
        : todos.map(candidate => candidate === todo ? updated : candidate)
    })
    if (!valid) throw new Error('This agent result is no longer current.')
    return {}
  }))
  orca.panels.handle('todo.change', input => attempt(async () => {
    let data: TodoUndoData = { changes: [] }
    let undo: TodoUndo | undefined
    let conflicts: string[] = []
    await changeTodos(async todos => {
      const changes = parseTodoChanges(input?.changes)
      const applied = applyTodoChanges(todos, changes)
      data = applied.undo
      conflicts = applied.conflicts
      return applied.todos
    }, () => { undo = issueUndo(data) })
    return { ...(undo ? { undo } : {}), conflicts }
  }))
  orca.panels.handle('todo.deleteList', input => attempt(async () => {
    if (!input || !validId(input.id) || input.id === DEFAULT_LIST || typeof input.title !== 'string' || !Array.isArray(input.todos)) throw new Error('That list cannot be deleted.')
    const id = input.id
    const changes = input.todos.length ? parseTodoChanges(input.todos.map(todo => ({ kind: 'delete', id: todo?.id, expected: todo }))) : []
    if (input.todos.some(todo => listOf(todo) !== id)) throw new Error('Invalid list deletion scope.')
    return queued(async () => {
      const raw = await writes.read(PREFS_KEY)
      const prefs = parsePrefs(raw)
      const removed = prefs.lists.find(row => row.id === id)
      if (!removed) throw new Error('That list no longer exists.')
      const before = await loadTodos()
      const applied = applyTodoChanges(before.todos, changes)
      if (removed.title !== input.title || before.todos.filter(todo => listOf(todo) === id).length !== changes.length || applied.conflicts.length) {
        throw new Error('The list changed since confirmation. No to-dos were deleted. Review it and try again.')
      }
      const lists = prefs.lists.filter(row => row.id !== id)
      const next = { ...raw as object, lists, list: prefs.list === id ? lists[0].id : prefs.list }
      await commitTodos(before, applied.todos, { prefs: next }, 'user')
      return { count: changes.length, undo: issueUndo(applied.undo, removed)! }
    })
  }))
  orca.panels.handle('prefs.change', input => attempt(async () => queued(async () => {
    if (!input || new TextEncoder().encode(JSON.stringify(input)).length > 32_768) throw new Error('Invalid preferences change.')
    const next = mergePrefs(await writes.read(PREFS_KEY), input.before, input.after)
    await writes.write({ [PREFS_KEY]: next as never })
    return {}
  })))
  orca.panels.handle('todo.snapshot', () => queued(async () => transfers.snapshot((await loadTodos()).todos)))
  orca.panels.handle('prefs.snapshot', () => queued(async () => transfers.snapshot(parsePrefs(await writes.read(PREFS_KEY)))))
  orca.panels.handle('launch.list', () => attempt(() => launches(async (_todos, entries) => ({ value: transfers.snapshot(entries.map(entry => entry.result)) }))))
  orca.panels.handle('activity.list', input => attempt(() => queued(async () => transfers.snapshot(activityPage(parseActivity(await writes.read(ACTIVITY_KEY)), input)))))
  orca.panels.handle('review.snapshot', input => attempt(() => queued(async () => {
    const { todos } = await loadTodos()
    const activity = parseActivity(await writes.read(ACTIVITY_KEY))
    return transfers.snapshot(reviewSnapshot(input, todos, activity, clock()))
  })))
  async function readCollections() {
    return {
      todos: await writes.read(TODOS_KEY), prefs: await writes.read(PREFS_KEY),
      activity: await writes.read(ACTIVITY_KEY), launches: await writes.read(LAUNCHES_KEY)
    }
  }
  async function emptyRescueTarget(): Promise<boolean> {
    const { todos, prefs, activity, launches } = await readCollections()
    return !(todos as unknown[] | null)?.length && !(activity as unknown[] | null)?.length && !(launches as unknown[] | null)?.length &&
      (prefs === null || (typeof prefs === 'object' && !Array.isArray(prefs) && Object.entries(prefs).every(([key, value]) =>
        Object.hasOwn(DEFAULT_PREFS, key) && isDeepStrictEqual(value, DEFAULT_PREFS[key as keyof typeof DEFAULT_PREFS]))))
  }
  orca.panels.handle('backup.prepare', async input => {
    try {
      return await queued(async () => {
        const raw = await readCollections()
        const { todos, preserved } = parseTodosWithPreserved(raw.todos)
        try {
          const source = fullBackup(todos, parsePrefs(raw.prefs).lists,
            { activity: parseActivity(raw.activity), launches: parseLaunchJournal(raw.launches) }, clock(), preserved)
          if (input?.rescue) throw new Error('A rescue backup requires duplicate legacy to-do IDs.')
          return { ok: true, ...transfers.download(source) } as const
        } catch (error) {
          if (!(error instanceof DuplicateBackupIds)) throw error
          const source = JSON.stringify(rescueContents(raw))
          if (input?.rescue) return { ok: true, ...transfers.download(source) } as const
          checkBackupDownloadSize(source)
          return { ok: false, error: error.message, rescueAvailable: true } as const
        }
      }, false)
    } catch (error) { return { ok: false, error: messageOf(error) } as const }
  })
  orca.panels.handle('backup.read', input => attempt(async () => transfers.read(input?.id, input?.offset, DOWNLOAD_CHUNK_UNITS)))
  orca.panels.handle('import.begin', input => attempt(async () => transfers.upload(input?.length)))
  orca.panels.handle('import.append', input => attempt(async () => transfers.append(input?.id, input?.offset, input?.chunk)))
  orca.panels.handle('transfer.release', input => attempt(async () => { transfers.release(input?.id); return {} }))
  orca.panels.handle('todo.deleteRemoved', input => attempt(async () => {
    if (!Array.isArray(input?.todos) || !input.todos.length || input.todos.some(todo => !todo || todo.binding || parseRemovedTarget(todo.removedTarget)?.status !== 'pending')) throw new Error('Choose confirmed removed targets to delete.')
    const changes = parseTodoChanges(input.todos.map(todo => ({ kind: 'delete', id: todo.id, expected: todo })))
    let data: TodoUndoData = { changes: [] }
    let undo: TodoUndo | undefined
    await changeTodos(todos => {
      const result = applyTodoChanges(todos, changes)
      if (result.conflicts.length) throw new Error('The affected to-dos changed since confirmation. Nothing was deleted. Review them again.')
      data = result.undo
      return result.todos
    }, () => { undo = issueUndo(data) })
    return { count: data.changes.length, undo: undo! }
  }))
  orca.panels.handle('todo.keepRemoved', input => attempt(async () => {
    const removedTarget = parseRemovedTarget(input?.removedTarget)
    if (!validId(input?.id) || !removedTarget || removedTarget.status !== 'pending') throw new Error('Invalid removed target.')
    let data: TodoUndoData = { changes: [] }
    let undo: TodoUndo | undefined
    await changeTodos(todos => {
      const todo = uniqueTodo(todos, input.id)
      if (!todo || todo.binding || JSON.stringify(todo.removedTarget) !== JSON.stringify(removedTarget)) throw new Error('This target changed. Refresh before reviewing it.')
      const patch = patchBetween(todo, { ...todo, removedTarget: { ...removedTarget, status: 'kept' } })!
      const result = applyTodoChanges(todos, [patch])
      data = result.undo
      return result.todos
    }, () => { undo = issueUndo(data) })
    return { ...(undo ? { undo } : {}) }
  }))
  orca.panels.handle('todo.undo', input => attempt(async () => {
    const token = undoToken(input)
    let restored = 0
    await changeTodos(async (todos, extra) => {
      const receipt = undoReceipts.get(token)
      if (!receipt || receipt.expiresAt <= clock()) throw new Error('This undo receipt is unknown or expired.')
      const raw = await writes.read(PREFS_KEY)
      const prefs = parsePrefs(raw)
      if (receipt.list) {
        const existing = prefs.lists.find(list => list.id === receipt.list!.id)
        if (existing && existing.title !== receipt.list.title) throw new Error('That list ID is now in use. Undo did not change it.')
        if (!existing) prefs.lists.push(receipt.list)
      }
      const applied = applyTodoUndo(todos, receipt.data)
      if (receipt.list) extra.prefs = { ...raw as object, lists: prefs.lists }
      restored = applied.restored
      return applied.todos
    }, () => { undoReceipts.delete(token) }, 'undo')
    return { restored }
  }))
  function importSourceOf(input: { source: string } | { transferId: string }): string {
    if (!input || typeof input !== 'object') throw new Error('Invalid import file.')
    if ('transferId' in input) return transfers.uploadedSource(input.transferId)
    const { source } = input
    if (typeof source !== 'string' || new TextEncoder().encode(source).length > MAX_TRANSFER_BYTES) throw new Error('Invalid import file or file exceeds 16 MiB.')
    return source
  }
  orca.panels.handle('import.preview', input => attempt(async () => {
    const source = importSourceOf(input)
    const rescue = parseRescueBackup(source)
    if (!rescue) return transfers.snapshot(null)
    const canRestore = await queued(emptyRescueTarget, false)
    return transfers.snapshot({ ...summarizeRescue(rescue), canRestore, digest: rescueDigest(source) })
  }))
  orca.panels.handle('todo.import', input => attempt(async () => {
    const source = importSourceOf(input)
    const rescue = parseRescueBackup(source)
    if (!rescue) {
      if (input.digest !== undefined) throw new Error('Review this rescue backup again before restoring.')
      return 'transferId' in input ? transfers.commit(input.transferId, importSource) : importSource(source)
    }
    if (!input.digest || input.digest !== rescueDigest(source)) throw new Error('Review this rescue backup again before restoring.')
    const restore = () => queued(async (): Promise<ImportResult> => {
      if (!await emptyRescueTarget()) throw new Error('A rescue backup requires an empty ledger. Nothing was restored.')
      const launches = rescue.launches?.map(entry => ({ ...entry, imported: true, result: { ...entry.result, canRecover: false } })) ?? null
      await writes.write({ todos: rescue.todos, prefs: rescue.prefs, activity: rescue.activity, launches } as never)
      return { count: rescue.todos.length, lists: [], activityCount: rescue.activity?.length ?? 0, launchCount: launches?.length ?? 0, rescued: true }
    }, false)
    return 'transferId' in input ? transfers.commit(input.transferId, restore) : restore()
  }))
  async function importSource(source: string): Promise<ImportResult> {
    const incoming = backupHistory(source)
    let count = 0
    let activityCount = 0
    let launchCount = 0
    let importedLists: ListName[] = []
    let data: TodoUndoData = { changes: [] }
    let undo: TodoUndo | undefined
    await changeTodos(async (todos, extra) => {
      const raw = await writes.read(PREFS_KEY)
      const { lists, list } = parsePrefs(raw)
      const now = clock()
      const imported = importFile(source, todos, lists, list, newId, now, dayOf(now))
      if (incoming) {
        const current = { activity: parseActivity(await writes.read(ACTIVITY_KEY)), launches: parseLaunchJournal(await writes.read(LAUNCHES_KEY)) }
        const merged = mergeHistory(current, incoming)
        activityCount = merged.activity.length - current.activity.length
        launchCount = merged.launches.length - current.launches.length
        extra.activity = merged.activity
        extra.launches = merged.launches
      }
      const have = new Set(todos.map(todo => todo.id))
      const added = imported.todos.filter(todo => {
        if (!validId(todo.id) || have.has(todo.id)) return false
        have.add(todo.id)
        return true
      })
      importedLists = imported.lists
      if (importedLists.length) extra.prefs = { ...raw as object, lists: [...lists, ...importedLists] }
      if (incoming?.preserved.length) extra.preserved = incoming.preserved
      if (!added.length) return todos
      count = added.length
      const applied = applyTodoChanges(todos, added.map(todo => ({ kind: 'create' as const, todo })))
      data = applied.undo
      return applied.todos
    }, () => { undo = issueUndo(data) }, 'import')
    return { count, lists: importedLists, ...(incoming ? { activityCount, launchCount } : {}), ...(undo ? { undo } : {}) }
  }
  orca.panels.handle('todo.complete', input => attempt(async () => {
    if (!input || typeof input.id !== 'string' || !input.id || typeof input.done !== 'boolean') {
      throw new Error('Invalid completion request.')
    }
    await changeTodos(todos => {
      const todo = uniqueTodo(todos, input.id)
      if (!todo || todo.archivedAt !== undefined) throw new Error('This to-do is no longer available.')
      if (todo.done === input.done) return todos
      if (input.done && todo.completionPolicy === 'review_required') {
        throw new Error('Accept the agent result to complete this to-do.')
      }
      const updated = withDone(todo, input.done, clock())
      return todos.map(candidate => candidate === todo ? updated : candidate)
    })
    return {}
  }))
  /** Takes in what agents appended to the inbox file. */
  async function takeInbox(inbox: InboxFile): Promise<void> {
    await queued(async () => {
      const batch = await inbox.take()
      if (!batch) return
      const receipt = await writes.read('inbox-receipt')
      if (receipt !== null && (!Array.isArray(receipt) || receipt.length !== 1 || typeof receipt[0] !== 'string' || !receipt[0])) {
        throw new Error('Invalid inbox receipt; batch retained.')
      }
      if (!Array.isArray(receipt) || receipt[0] !== batch.id) {
        const before = await loadTodos()
        const { list } = parsePrefs(await writes.read(PREFS_KEY))
        const now = clock()
        const added = checklistImport(batch.text, list, newId, now, dayOf(now), 'agent')
        await commitTodos(before, [...before.todos, ...added], { inboxReceipt: [batch.id] }, 'agent')
      }
      await inbox.ack(batch.id)
    })
  }

  return {
    tasks: () => queued(async () => (await loadTodos()).todos),
    update: (change: (todos: Todo[]) => readonly Todo[], actor: ActivityActor) => changeTodos(change, undefined, actor),
    refreshDirectory,
    takeInbox,
    async stop() {
      stopped = true
      try { removalWatch.dispose() }
      finally { await queue }
    },
    launches,
    recordLaunch: (entry: StoredLaunch) => queued(async () => {
      const entries = parseLaunchJournal(await writes.read(LAUNCHES_KEY))
      const index = entries.findIndex(existing => existing.preview.id === entry.preview.id)
      if (index < 0) throw new Error('The recorded launch operation is missing. No launch was retried.')
      entries[index] = entry
      await writes.write({ [LAUNCHES_KEY]: entries as never })
      const receipt = entry.result.receipt
      if (!receipt) return entry.result
      const before = await loadTodos()
      const target = uniqueTodo(before.todos, entry.preview.todoId)
      const after = before.todos.map(todo => {
        if (todo !== target || todo.launch?.id === receipt.id || todo.done || todo.archivedAt !== undefined) return todo
        const sameAgent = !todo.agent && !entry.before.agent || sameAgentLink(todo.agent, entry.before.agent)
        if (!sameAgent || todo.launch?.id !== entry.before.launchId || JSON.stringify(todo.binding) !== JSON.stringify(entry.before.binding)) return todo
        const { agent: _agent, ...rest } = todo
        const terminal = receipt.outcome.kind === 'terminal' && receipt.promptOutcome === 'handed-to-terminal' && /^term_[\w-]+$/.test(receipt.outcome.handle)
        const identity = terminal ? { terminalId: receipt.outcome.handle } : receipt.outcome.kind === 'structured' && receipt.promptOutcome === 'journaled'
          ? { sessionId: receipt.outcome.sessionId, hostId: receipt.target.binding.hostId, workspaceId: receipt.target.binding.workspaceId } : undefined
        return { ...rest, launch: receipt, ...(identity ? { agent: { ...identity, title: receipt.agent, sentAt: receipt.at, ...(receipt.target.environment !== 'local' ? { environmentId: receipt.target.environment } : {}) } } : {}) }
      })
      await commitTodos(before, after, {}, 'system')
      return entry.result
    })
  }
}

export type TaskLedger = ReturnType<typeof taskLedger>
