import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { readFileSync } from 'node:fs'
import { registerPanelAccess } from './panel-access.ts'
import type { OrcaCli } from './cli.ts'

const destinations = [
  ['taskharbor.showToday', 'TaskHarbor: Show Today', { screen: 'tasks', scope: 'today' }],
  ['taskharbor.showReviewQueue', 'TaskHarbor: Show Pending Review', { screen: 'review-queue' }],
  ['taskharbor.showReview', 'TaskHarbor: Show Review', { screen: 'review' }],
] as const

test('the command palette offers Today, Pending Review and Review', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../orca-plugin.json', import.meta.url), 'utf8'))
  for (const [id, title] of destinations) {
    assert.deepEqual(manifest.contributes.commands.find((command: { id: string }) => command.id === id), { id, title })
  }
})

test('a cold navigation shares open and retains only the latest intent until acknowledged', async () => {
  const calls: string[][] = []
  const worker = await mountWorker({ default: orca => registerPanelAccess(orca, async args => {
    calls.push([...args])
    return [{ pluginKey: 'dev.taskharbor', isDev: true }, { pluginKey: 'published.taskharbor' }]
  }) }, { host: mockHost() })
  try {
    const commands = destinations.map(([id]) => worker.command(id))
    assert.deepEqual(await Promise.all(commands), ['', '', ''])
    assert.deepEqual(calls, [['plugin', 'list'], ['plugin', 'open', 'dev.taskharbor', '--panel=taskharbor']])
    const taken = await worker.request('navigation.take')
    assert.deepEqual(taken.intent, { screen: 'review' })
    assert.ok(taken.token)
    assert.deepEqual(await worker.request('navigation.take'), taken)
    await worker.request('navigation.ack', { token: taken.token })
    assert.deepEqual(await worker.request('navigation.take'), { intent: null, token: null })
    assert.equal(await worker.command('taskharbor.open'), '')
    assert.deepEqual(await worker.request('navigation.take'), { intent: null, token: null })
  } finally { await worker.deactivate() }
})

test('an open panel takes each destination without another plugin open', async () => {
  const calls: string[][] = []
  const worker = await mountWorker({ default: orca => registerPanelAccess(orca, async args => {
    calls.push([...args])
    return [{ pluginKey: 'local.taskharbor' }]
  }) }, { host: mockHost() })
  try {
    for (const [id, , intent] of destinations) {
      const [result, taken] = await Promise.all([worker.command(id), worker.request('navigation.take')])
      assert.equal(result, '')
      assert.deepEqual(taken.intent, intent)
      assert.ok(taken.token)
      assert.deepEqual(worker.posts.at(-1), { event: 'navigation', payload: {} })
      await worker.request('navigation.ack', { token: taken.token })
      assert.deepEqual(await worker.request('navigation.take'), { intent: null, token: null })
    }
    assert.deepEqual(calls, [])
  } finally { await worker.deactivate() }
})

test('an old acknowledgement cannot clear a newer navigation', async () => {
  const worker = await mountWorker({ default: orca => registerPanelAccess(orca, async () => []) }, { host: mockHost() })
  try {
    const [firstResult, first] = await Promise.all([worker.command('taskharbor.showToday'), worker.request('navigation.take')])
    assert.equal(firstResult, '')
    const [latestResult, latest] = await Promise.all([worker.command('taskharbor.showReview'), worker.request('navigation.take')])
    assert.equal(latestResult, '')
    assert.ok(first.token && latest.token && first.token !== latest.token)
    await worker.request('navigation.ack', { token: first.token })
    assert.deepEqual(await worker.request('navigation.take'), latest)
    await worker.request('navigation.ack', { token: latest.token })
    assert.deepEqual(await worker.request('navigation.take'), { intent: null, token: null })
  } finally { await worker.deactivate() }
})

test('a ready panel and a loading panel observe the same consumable compose request', async () => {
  const calls: string[][] = []
  const worker = await mountWorker({ default: orca => registerPanelAccess(orca, async args => {
    calls.push([...args])
    return [{ pluginKey: 'dev.taskharbor', isDev: true }, { pluginKey: 'published.taskharbor' }]
  }) }, { host: mockHost() })
  try {
    assert.equal(await worker.command('taskharbor.open'), '')
    assert.deepEqual(worker.posts, [])
    assert.deepEqual(await worker.request('compose.take'), { pending: false })
    for (let cycle = 0; cycle < 2; cycle++) {
      assert.equal(await worker.command('taskharbor.quickAdd'), '')
      assert.deepEqual(await worker.request('compose.take'), { pending: true })
      assert.deepEqual(await worker.request('compose.take'), { pending: false })
    }
    assert.deepEqual(calls, Array.from({ length: 3 }, () => [
      ['plugin', 'list'], ['plugin', 'open', 'dev.taskharbor', '--panel=taskharbor']
    ]).flat())
    assert.deepEqual(worker.posts, [{ event: 'compose', payload: {} }, { event: 'compose', payload: {} }])
    assert.deepEqual(worker.refusals, [])
  } finally { await worker.deactivate() }
})

test('concurrent commands share an opening but a subsequent command discovers the new installation', async () => {
  let release!: (value: object) => void
  const discovered = new Promise<object>(resolve => { release = resolve })
  const calls: string[][] = []
  let count = 0
  const cli: OrcaCli = async args => {
    calls.push([...args])
    if (args[1] === 'list') return ++count === 1 ? discovered : { plugins: [{ pluginKey: 'new.taskharbor' }] }
    return {}
  }
  const worker = await mountWorker({ default: orca => registerPanelAccess(orca, cli) }, { host: mockHost() })
  try {
    const first = worker.command('taskharbor.open')
    const second = worker.command('taskharbor.quickAdd')
    assert.deepEqual(await worker.request('compose.take'), { pending: true })
    release({ plugins: [{ pluginKey: 'old.taskharbor' }] })
    assert.deepEqual(await Promise.all([first, second]), ['', ''])
    assert.equal(await worker.command('taskharbor.open'), '')
    assert.deepEqual(calls, [
      ['plugin', 'list'], ['plugin', 'open', 'old.taskharbor', '--panel=taskharbor'],
      ['plugin', 'list'], ['plugin', 'open', 'new.taskharbor', '--panel=taskharbor']
    ])
    assert.deepEqual(await worker.request('compose.take'), { pending: false })
  } finally { await worker.deactivate() }
})

test('unusable lists fail visibly without opening an unrelated or ambiguous plugin', async () => {
  const cases: [unknown, string][] = [
    [null, 'not an array'], [{ plugins: {} }, 'not an array'],
    [[null, 1, {}, { pluginKey: 'x.taskharbor-other' }], 'not available'],
    [[{ pluginKey: 'a.taskharbor' }, { pluginKey: 'b.taskharbor' }], 'More than one'],
    [[{ pluginKey: 'a.taskharbor', isDev: true }, { pluginKey: 'b.taskharbor', isDev: true }], 'More than one']
  ]
  for (const [response, message] of cases) {
    const calls: string[][] = []
    const worker = await mountWorker({ default: orca => registerPanelAccess(orca, async args => {
      calls.push([...args])
      return response
    }) }, { host: mockHost() })
    try {
      assert.ok(String(await worker.command('taskharbor.quickAdd')).includes(message))
      assert.deepEqual(calls, [['plugin', 'list']])
      assert.deepEqual(await worker.request('compose.take'), { pending: true })
    } finally { await worker.deactivate() }
  }
})

test('an open failure leaves compose available and retries discovery rather than a cached identity', async () => {
  let fail = true
  let count = 0
  const worker = await mountWorker({ default: orca => registerPanelAccess(orca, async args => {
    if (args[1] === 'list') { count++; return { plugins: [{ pluginKey: 'local.taskharbor' }, { pluginKey: 'local.taskharbor' }] } }
    if (fail) throw new Error('Panel host offline')
    return {}
  }) }, { host: mockHost() })
  try {
    assert.ok(String(await worker.command('taskharbor.quickAdd')).includes('Panel host offline'))
    fail = false
    assert.equal(await worker.command('taskharbor.open'), '')
    assert.equal(count, 2)
    assert.deepEqual(await worker.request('compose.take'), { pending: true })
    assert.deepEqual(await worker.request('compose.take'), { pending: false })
  } finally { await worker.deactivate() }
})

test('a command arriving while plugin open is unresolved joins the entire opening lifecycle', async () => {
  let finish!: (value: object) => void
  let opened!: () => void
  const opening = new Promise<object>(resolve => { finish = resolve })
  const started = new Promise<void>(resolve => { opened = resolve })
  const calls: string[][] = []
  const worker = await mountWorker({ default: orca => registerPanelAccess(orca, async args => {
    calls.push([...args])
    if (args[1] === 'list') return { plugins: [{ pluginKey: 'local.taskharbor' }] }
    opened()
    return opening
  }) }, { host: mockHost() })
  try {
    const first = worker.command('taskharbor.open')
    await started
    const second = worker.command('taskharbor.quickAdd')
    assert.deepEqual(await worker.request('compose.take'), { pending: true })
    assert.deepEqual(calls, [['plugin', 'list'], ['plugin', 'open', 'local.taskharbor', '--panel=taskharbor']])
    finish({})
    assert.deepEqual(await Promise.all([first, second]), ['', ''])
    assert.deepEqual(calls, [['plugin', 'list'], ['plugin', 'open', 'local.taskharbor', '--panel=taskharbor']])
  } finally { finish({}); await worker.deactivate() }
})
