import { assert, test } from 'orca/testing'
import { applySlash, planTaskInput, escapeHtml, matchSlash, renderMarkdown, SLASH_COMMANDS, slashQuery, taskProgress, toggleTaskBox } from './task-text.ts'

test('editor plans use an explicit caret and return the complete text and selection', () => {
  const samples = [
    ['+ verify|', 'Enter', '+ verify\n+ |'],
    ['  17) verify|', 'Enter', '  17) verify\n  18) |'],
    ['* [X] verify|', 'Enter', '* [X] verify\n* [ ] |'],
    ['first\n- |', 'Enter', 'first\n|'],
    ['- [ ] |', 'Enter', '|'],
    ['- verify|\nfooter', 'Enter', '- verify\n- |\nfooter'],
    ['- verify|\n\nfooter', 'Enter', '- verify\n- |\n\nfooter'],
    ['- |', '[', '- [ ] |'], ['4. |tail', '[', '4. [ ] |tail'], ['  + |\t tail', '[', '  + [ ] |tail']
  ] as const
  for (const [before, key, after] of samples) {
    const caret = after.indexOf('|')
    assert.deepEqual(planTaskInput(before.replace('|', ''), before.indexOf('|'), key), {
      text: after.replace('|', ''), selectionStart: caret, selectionEnd: caret
    })
  }
})

test('editor leaves native input alone outside an eligible list boundary', () => {
  const cases = [
    ['- verify |later', 'Enter'], ['note|', 'Enter'], ['- verify\n|\nfooter', 'Enter'],
    ['text |', '['], ['- |] tail', '['], ['- | ] tail', '['], ['- [ ] |', '['], ['- note |', '[']
  ] as const
  for (const [source, key] of cases) assert.equal(planTaskInput(source.replace('|', ''), source.indexOf('|'), key), null)
  for (const caret of [-1, 1.5, NaN, 99]) assert.equal(planTaskInput('- ', caret, '['), null)
})

test('text renderer and checkbox actions share fence and list grammar', () => {
  const source = '## Plan\r\n\r\n- [ ] ship\r\n  + [X] review\r\n```ts\r\n- [ ] literal\r\n```\r\n3) [ ] followup'
  const html = renderMarkdown(source, { boxId: 'task"<&', readOnly: true })
  assert.match(html, /<h4>Plan<\/h4>/)
  assert.match(html, /data-box="0" data-id="task&quot;&lt;&amp;" disabled/)
  assert.match(html, /task depth-1 ticked/)
  assert.match(html, /data-box="2"/)
  assert.equal((html.match(/data-box=/g) ?? []).length, 3)
  assert.match(html, /<pre><code>- \[ \] literal<\/code><\/pre>/)
  assert.equal(toggleTaskBox(source, 2), source.replace('3) [ ]', '3) [x]'))
  assert.equal(toggleTaskBox(source, 1), source.replace('+ [X]', '+ [ ]'))
  assert.equal(toggleTaskBox(source, 20), source)
  assert.equal(toggleTaskBox(source, -1), source)
  assert.deepEqual(taskProgress(source), { done: 1, total: 3 })
  assert.deepEqual(taskProgress('- [x]\n- [ ] '), { done: 1, total: 2 })
})

test('text renderer emits paragraphs, list groups, quotes and restricted emphasis', () => {
  assert.equal(renderMarkdown('alpha\nbeta\n\ngamma'), '<p>alpha<br>beta</p><p>gamma</p>')
  assert.equal(renderMarkdown('**bold** __bold__ *italic* _italic_ ~~old~~ `*literal*`'), '<p><strong>bold</strong> <strong>bold</strong> <em>italic</em> <em>italic</em> <del>old</del> <code>*literal*</code></p>')
  assert.equal(renderMarkdown('symbol_name_here 5*6*7'), '<p>symbol_name_here 5*6*7</p>')
  assert.equal(renderMarkdown('[**docs**](https://example.org/) **read `a*b`**'), '<p><a data-act="link" data-href="https://example.org/"><strong>docs</strong></a> <strong>read <code>a*b</code></strong></p>')
  assert.equal(renderMarkdown('> note\n- first\n  - next\n2. number'), '<blockquote>note</blockquote><ul><li class="depth-0">first</li><li class="depth-1">next</li></ul><ol><li class="depth-0">number</li></ol>')
  assert.equal(renderMarkdown('- item'), '<ul><li class="depth-0">item</li></ul>')
  assert.equal(renderMarkdown('```\n<tag> **literal**'), '<pre><code>&lt;tag&gt; **literal**</code></pre>')
})

test('task text cannot inject HTML or executable link protocols', () => {
  assert.equal(escapeHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;')
  for (const protocol of ['javascript:', 'data:', 'file:', 'vbscript:', '//']) {
    const html = renderMarkdown(`[open](${protocol}payload)`)
    assert.ok(!html.includes('<a '), protocol)
  }
  assert.equal(renderMarkdown('[web](https://example.org/?a=1&b=2)'), '<p><a data-act="link" data-href="https://example.org/?a=1&amp;b=2">web</a></p>')
  assert.match(renderMarkdown('[mail](mailto:a@example.org)'), /data-href="mailto:/)
  assert.equal(renderMarkdown('<svg onload=evil()>'), '<p>&lt;svg onload=evil()&gt;</p>')
  assert.ok(!renderMarkdown('\u00000\u0000').includes('undefined'))
  assert.match(renderMarkdown('["<img>](https://example.org/"x)'), /&quot;&lt;img&gt;/)
})

test('unterminated link runs stay literal and later valid links still render', () => {
  const run = '['.repeat(64_000)
  for (const suffix of ['', ']not-a-link', '](javascript:blocked)']) {
    assert.equal(renderMarkdown(run + suffix), '<p>' + run + suffix + '</p>')
  }
  assert.equal(renderMarkdown('[broken\n[next](https://example.org)'), '<p>[broken<br><a data-act="link" data-href="https://example.org">next</a></p>')
  assert.equal(renderMarkdown('[] [valid](mailto:test@example.org)'), '<p>[] <a data-act="link" data-href="mailto:test@example.org">valid</a></p>')
})

test('slash detection is caret bounded and does not match paths or finished tokens', () => {
  for (const [source, caret, query, start] of [['/to', 3, 'to', 0], ['body\n/co tail', 8, 'co', 5], ['item /b', 7, 'b', 5]] as const) {
    assert.deepEqual(slashQuery(source, caret), { start, query })
  }
  for (const source of ['1/4', 'directory/file', '/command done', 'read /etc/hosts', '/a\nmore', '/' + 'a'.repeat(21)]) assert.equal(slashQuery(source, source.length), null)
  for (const caret of [-1, 99, NaN, 0.5]) assert.equal(slashQuery('/x', caret), null)
  assert.equal(matchSlash('').length, 11)
  assert.deepEqual(matchSlash('he').map(entry => entry.id), ['heading', 'todo'])
  assert.deepEqual(matchSlash('CODE').map(entry => entry.id), ['codeblock', 'code'])
  assert.deepEqual(matchSlash('list').map(entry => entry.id), ['bullet', 'number', 'todo'])
  assert.equal(matchSlash('co')[0]?.id, 'codeblock')
  assert.equal(matchSlash('em')[0]?.id, 'italic')
  assert.equal(matchSlash('s')[0]?.id, 'codeblock')
  assert.deepEqual(matchSlash('unrecognized'), [])
})

test('slash commands replace markers, select samples and fence without dropping surrounding text', () => {
  const cases = [
    ['draft /h', '', 'heading', '# draft ', ''],
    ['  7) draft /q', '\nrest', 'quote', '  > draft \nrest', ''],
    ['first\n/', '', 'todo', 'first\n- [ ] ', ''],
    ['  ### draft /t', '', 'todo', '  - [ ] draft ', ''],
    ['  - [X] draft /h', '', 'heading', '  # draft ', ''],
    ['  > draft /b', 'tail', 'bullet', '  - draft tail', ''],
    ['- draft /h', '', 'heading', '# draft ', ''],
    ['-draft /h', '', 'heading', '# -draft ', ''],
    ['first\r/h', '', 'heading', 'first\r# ', ''],
    ['make /b', ' now', 'bold', 'make **bold** now', 'bold'],
    ['/link', '', 'link', '[text](https://)', 'text'],
    ['/code', 'tail', 'codeblock', '```\n\n```\ntail', ''],
    ['text /code', '\r\nnext', 'codeblock', 'text \n```\n\n```\r\nnext', ''],
    ['prefix /code', '', 'codeblock', 'prefix \n```\n\n```', '']
  ]
  for (const [left, right, id, expected, selected] of cases) {
    const command = SLASH_COMMANDS.find(entry => entry.id === id)
    const query = slashQuery(left + right, left.length)
    if (!command || !query) throw new Error(`Invalid case: ${id}`)
    const result = applySlash(left + right, query, left.length, command)
    assert.equal(result.text, expected)
    assert.equal(result.text.slice(result.selectionStart, result.selectionEnd), selected)
    if (command.kind === 'block') assert.equal(result.selectionStart, expected.length - right.length)
    if (id === 'codeblock') assert.equal(result.text.slice(result.selectionStart - 1, result.selectionStart + 1), '\n\n')
  }
})
