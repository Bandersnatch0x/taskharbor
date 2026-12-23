"""用临时浏览器会话跑真实侧边栏；不启动 Orca、不接触插件存储。需要 Node 22.13+ 和 Playwright Chromium。"""
import json
import runpy
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import Page, TimeoutError as PlaywrightTimeoutError, expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://panel.test'
MOCK = """(() => {
  const dir = ['local', 'ssh:build'].map(hostId => ({ hostId, id: 'p1', name: 'web', kind: 'git', path: '/srv/web',
    workspaces: [{id:'w', name:hostId === 'local' ? 'local fix' : 'remote fix', kind:'worktree', branch:'fix', path:'/srv/fix', uniqueId:false}] }));
  dir.push({hostId:'local', id:'docs', name:'Notes', path:'/notes', kind:'folder', workspaces:[{id:'notes-dir', name:'Notes', kind:'folder', path:'/notes', branch:null, uniqueId:true}]});
  const listeners = [];
  const panelEvents = new Map();
  let receiptNumber = 0;
  const receipts = new Map();
  window.fixture = { projects:dir, calls:[], pending:0, receipts,
    post(event) { for (const fn of panelEvents.get(event) || []) fn({}); } };
  window.orca = { on(){}, files:{async saveAs(options){fixture.saved=options;return {status:'saved'}}}, storage:{ async get(k){
    const value = JSON.parse(sessionStorage.getItem(k));
    if (k==='todos' && fixture.readGate) {
      const gate = fixture.readGate; fixture.readGate = null; await gate;
    }
    return value;
  },
    async set(k,v){
      if (k===fixture.failStorageKey) throw Error('Storage unavailable');
      if (k==='draft') JSON.stringify(v, (_key, value) => {
        if (value === undefined) throw Error('value: Invalid input');
        return value;
      });
      if(k==='todos' && fixture.recordActivity) {
        const {activitiesBetween}=await import('/src/core/activity.ts');
        const history=JSON.parse(sessionStorage.getItem('activity')) || [];
        history.push(...activitiesBetween(JSON.parse(sessionStorage.getItem('todos')) || [],v,'user',Date.now(),()=>`event-${++receiptNumber}`));
        sessionStorage.setItem('activity',JSON.stringify(history));
        for(const fn of listeners) fn({key:'activity'});
      }
      sessionStorage.setItem(k, JSON.stringify(v)); for(const fn of listeners) fn({key:k});
    },
    onDidChange(fn){listeners.push(fn)} },
    plugin:{ on(event,fn){
      if (!panelEvents.has(event)) panelEvents.set(event,new Set());
      const subscribers=panelEvents.get(event);
      subscribers.add(fn);
      return {dispose:()=>subscribers.delete(fn)};
    }, async request(k,v,internal=false){
      if(!internal) {
        if(new TextEncoder().encode(JSON.stringify({name:k,input:v})).length>64*1024) throw Error('Panel request exceeds 64 KiB');
        fixture.calls.push([k,v]);
      }
      if(k.endsWith('.snapshot') || k==='launch.list' || k==='activity.list' || k.startsWith('backup.') || k.startsWith('import.') || k==='transfer.release' || (k==='todo.import' && v.transferId)) {
        const {transferBuffers}=await import('/src/worker/transfers.ts');
        fixture.transfers ??= transferBuffers(Date.now,()=>`transfer-${++receiptNumber}`);
        try {
          if(k==='backup.read') return {ok:true,...fixture.transfers.read(v.id,v.offset,64*1024)};
          if(k==='import.begin') return {ok:true,...fixture.transfers.upload(v.length)};
          if(k==='import.append') return {ok:true,...fixture.transfers.append(v.id,v.offset,v.chunk)};
          if(k==='import.preview') {
            const {parseRescueBackup,summarizeRescue}=await import('/src/core/rescue-backup.ts');
            const source=v.transferId ? fixture.transfers.uploadedSource(v.transferId) : v.source;
            const backup=parseRescueBackup(source);
            if(!backup) return {ok:true,value:null};
            fixture.previewedSource=source;
            const canRestore=!(await orca.storage.get('todos'))?.length && !(await orca.storage.get('activity'))?.length;
            return {ok:true,...fixture.transfers.snapshot({...summarizeRescue(backup),canRestore,digest:'previewed-rescue-file'})};
          }
          if(k==='transfer.release') {fixture.transfers.release(v.id);return {ok:true};}
          if(k==='todo.import') return await fixture.transfers.commit(v.transferId,source=>orca.plugin.request('todo.import',{source,digest:v.digest},true));
        } catch(error) {return {ok:false,error:error.message};}
      }
      if(k==='compose.take') return {pending:false};
      if(k.startsWith('navigation.')) {
        const reply=fixture.navigationHandlers?.get(k)?.(v) ?? {intent:null,token:null};
        if(k==='navigation.take' && fixture.navigationGate) {
          const gate=fixture.navigationGate; fixture.navigationGate=null;
          fixture.navigationPaused=true;
          await gate;
        }
        return reply;
      }
      if(k==='projects.list') return {ok:true, projects:fixture.projects, labels:['web'], coverage:{projects:'listed', workspaces:'listed'}};
      if(k==='workspace.open') return {ok:true};
      if(k==='launch.list') return {ok:true,...fixture.transfers.snapshot(JSON.parse(sessionStorage.getItem('launches')) || [])};
      if(k==='launch.prepare') {
        if(fixture.prepareGate) await fixture.prepareGate;
        if(fixture.prepareError) return {ok:false,error:fixture.prepareError};
        const todo=(await orca.storage.get('todos')).find(todo=>todo.id===v.todoId);
        const project=fixture.projects.find(project=>project.hostId===v.target.hostId && project.id===v.target.projectId);
        const workspace=project?.workspaces.find(workspace=>workspace.id===v.target.workspaceId);
        if(!workspace) return {ok:false,error:'Target unavailable'};
        const binding={kind:'workspace',hostId:project.hostId,projectId:project.id,projectName:project.name,workspaceId:workspace.id,workspaceName:workspace.name};
        fixture.preview={id:'preview-operation',todoId:todo.id,agent:v.agent,text:todo.text,prompt:'Configured prefix\\n\\n'+todo.text,target:{binding,path:workspace.path,environment:'local',worktree:'identity:verified'}};
        return {ok:true,preview:fixture.preview};
      }
      if(k==='launch.recover') {
        const rows=JSON.parse(sessionStorage.getItem('launches')) || [];
        const existing=rows.find(result=>result.id===v.id);
        if(!existing?.canRecover) return {ok:false,error:'No replayable operation'};
        const result={...existing,state:'unknown',message:'Original operation still unknown. No fresh launch.'};
        await orca.storage.set('launches',rows.map(row=>row.id===v.id?result:row));
        return {ok:true,result};
      }
      if(k==='launch.submit') {
        const existing=(JSON.parse(sessionStorage.getItem('launches')) || []).find(result=>result.id===v.id);
        if(existing) return {ok:true,result:existing};
        if(fixture.launchGate) await fixture.launchGate;
        if(!fixture.preview || !fixture.launchReply) throw Error('Missing launch fixture');
        const preview=fixture.preview;
        const result={id:v.id,todoId:preview.todoId,target:preview.target,...fixture.launchReply};
        if(result.state==='launched') {
          result.receipt={id:v.id,at:100,agent:preview.agent,target:preview.target,outcome:{kind:'structured',handle:'agent_real',sessionId:'actual-chat'},promptOutcome:'journaled',detail:'Started a chat.'};
          const rows=await orca.storage.get('todos');
          await orca.storage.set('todos',rows.map(todo=>todo.id===preview.todoId?{...todo,launch:result.receipt}:todo));
        }
        await orca.storage.set('launches',[result]);
        return {ok:true,result};
      }
      if(k==='prefs.change') {
        const {mergePrefs} = await import('/src/core/prefs.ts');
        try {
          await orca.storage.set('prefs', mergePrefs(await orca.storage.get('prefs'), v.before, v.after));
          return {ok:true};
        } catch (error) { return {ok:false,error:error.message}; }
      }
      if(k==='todo.snapshot') return fixture.transfers.snapshot(await orca.storage.get('todos') || []);
      if(k==='prefs.snapshot') {
        const {parsePrefs}=await import('/src/core/prefs.ts');
        return fixture.transfers.snapshot(parsePrefs(await orca.storage.get('prefs')));
      }
      if(k==='activity.list') {
        const {activityPage}=await import('/src/core/activity.ts');
        return {ok:true,...fixture.transfers.snapshot(activityPage(JSON.parse(sessionStorage.getItem('activity')) || [],v))};
      }
      if(k==='review.snapshot') {
        if(fixture.reviewGate) await fixture.reviewGate;
        if(fixture.reviewError) return {ok:false,error:fixture.reviewError};
        const {reviewSnapshot}=await import('/src/core/review.ts');
        try {return {ok:true,...fixture.transfers.snapshot(reviewSnapshot(v,JSON.parse(sessionStorage.getItem('todos')) || [],JSON.parse(sessionStorage.getItem('activity')) || [],Date.now()))};}
        catch(error) {return {ok:false,error:error.message};}
      }
      if(k==='backup.prepare') {
        const {DuplicateBackupIds,fullBackup}=await import('/src/core/backup.ts');
        const {rescueContents}=await import('/src/core/rescue-backup.ts');
        const {parsePrefs}=await import('/src/core/prefs.ts');
        const {parseTodosWithPreserved}=await import('/src/core/todo-decoder.ts');
        const raw={todos:await orca.storage.get('todos'),prefs:await orca.storage.get('prefs'),activity:await orca.storage.get('activity'),launches:await orca.storage.get('launches')};
        try {
          const {todos,preserved}=parseTodosWithPreserved(raw.todos);
          return {ok:true,...fixture.transfers.download(fullBackup(todos,parsePrefs(raw.prefs).lists,raw,Date.now(),preserved))};
        }
        catch(error) {
          if(!(error instanceof DuplicateBackupIds)) return {ok:false,error:error.message};
          if(!v?.rescue) return {ok:false,error:error.message,rescueAvailable:true};
          return {ok:true,...fixture.transfers.download(JSON.stringify(rescueContents(raw)))};
        }
      }
      if(k==='todo.keepRemoved') {
        const {patchBetween,applyTodoChanges} = await import('/src/core/todo-changes.ts');
        const current = JSON.parse(sessionStorage.getItem('todos')) || [];
        const todo = current.find(todo=>todo.id===v.id);
        if(!todo || todo.binding || JSON.stringify(todo.removedTarget)!==JSON.stringify(v.removedTarget)) return {ok:false,error:'This target changed.'};
        const applied = applyTodoChanges(current,[patchBetween(todo,{...todo,removedTarget:{...v.removedTarget,status:'kept'}})]);
        await orca.storage.set('todos',applied.todos);
        const token = `receipt-${++receiptNumber}`;
        receipts.set(token,applied.undo);
        return {ok:true,undo:{token,count:1}};
      }
      if(k==='todo.deleteRemoved') {
        const {applyTodoChanges} = await import('/src/core/todo-changes.ts');
        const current = JSON.parse(sessionStorage.getItem('todos')) || [];
        const applied = applyTodoChanges(current,v.todos.map(todo=>({kind:'delete',id:todo.id,expected:todo})));
        if(applied.conflicts.length) return {ok:false,error:'The affected to-dos changed since confirmation. Nothing was deleted. Review them again.'};
        await orca.storage.set('todos',applied.todos);
        const token = `receipt-${++receiptNumber}`;
        receipts.set(token,applied.undo);
        return {ok:true,count:v.todos.length,undo:{token,count:v.todos.length}};
      }
      if(k==='todo.change' || k==='todo.undo') {
        fixture.pending++;
        try {
          if (fixture.writeGate) await fixture.writeGate;
          if (fixture.writeError) return {ok:false,error:fixture.writeError};
          const {applyTodoChanges,applyTodoUndo} = await import('/src/core/todo-changes.ts');
          const current = JSON.parse(sessionStorage.getItem('todos')) || [];
          if (k==='todo.undo') {
            if (!v || typeof v.token !== 'string' || Object.keys(v).length !== 1) return {ok:false,error:'Invalid undo request.'};
            const data = receipts.get(v.token);
            if (!data) return {ok:false,error:'This undo receipt is unknown or expired.'};
            const applied = applyTodoUndo(current, data);
            if(data.list) {
              const prefs = JSON.parse(sessionStorage.getItem('prefs'));
              if(!prefs.lists.some(list=>list.id===data.list.id)) await orca.storage.set('prefs', {...prefs, lists:[...prefs.lists,data.list]});
            }
            receipts.delete(v.token);
            await orca.storage.set('todos', applied.todos);
            return {ok:true, restored:applied.restored};
          }
          const applied = applyTodoChanges(current, v.changes);
          await orca.storage.set('todos', applied.todos);
          let undo;
          if (applied.undo.changes.length) {
            const token = `receipt-${++receiptNumber}`;
            receipts.set(token, applied.undo);
            undo = {token, count:applied.undo.changes.length};
          }
          return {ok:true, ...(undo ? {undo} : {}), conflicts:applied.conflicts};
        } finally { fixture.pending--; }
      }
      if(k==='todo.import') {
        fixture.pending++;
        try {
          if (fixture.writeError) return {ok:false,error:fixture.writeError};
          if (v.digest) {
            const {parseRescueBackup}=await import('/src/core/rescue-backup.ts');
            if(v.digest!=='previewed-rescue-file' || v.source!==fixture.previewedSource) throw Error('Rescue confirmation did not match the preview');
            const backup=parseRescueBackup(v.source);
            for(const key of ['todos','prefs','activity','launches']) await orca.storage.set(key,backup[key]);
            return {ok:true,rescued:true,count:backup.todos.length,lists:[]};
          }
          const {applyTodoChanges} = await import('/src/core/todo-changes.ts');
          const {importFile} = await import('/src/core/transfer.ts');
          const {parseTodosWithPreserved} = await import('/src/core/todo-decoder.ts');
          const stored = parseTodosWithPreserved(JSON.parse(sessionStorage.getItem('todos')));
          const current = stored.todos;
          const prefs = JSON.parse(sessionStorage.getItem('prefs')) || {};
          const knownLists = Array.isArray(prefs.lists) ? prefs.lists : [];
          const imported = importFile(v.source, current, knownLists, prefs.list || 'default', () => `import-${++receiptNumber}`, Date.now(), '2026-11-19');
          const {backupHistory,mergeHistory}=await import('/src/core/backup.ts');
          const incoming=backupHistory(v.source);
          let historyCounts={};
          if(incoming) {
            const history={activity:await orca.storage.get('activity') || [],launches:await orca.storage.get('launches') || []};
            const merged=mergeHistory(history,incoming);
            historyCounts={activityCount:merged.activity.length-history.activity.length,launchCount:merged.launches.length-history.launches.length};
            await orca.storage.set('activity',merged.activity);
            await orca.storage.set('launches',merged.launches);
          }
          const preserved = (incoming?.preserved ?? []).reduce((records, record) =>
            records.some(old => JSON.stringify(old) === JSON.stringify(record)) ? records : [...records, record], stored.preserved);
          const have = new Set(current.map(todo => todo.id));
          const added = imported.todos.filter(todo => !have.has(todo.id));
          if (!added.length) {
            if (preserved.length !== stored.preserved.length) await orca.storage.set('todos', [...current, ...preserved]);
            return {ok:true, count:0, lists:[],...historyCounts};
          }
          const applied = applyTodoChanges(current, added.map(todo => ({kind:'create', todo})));
          if (imported.lists.length) await orca.storage.set('prefs', {...prefs, lists:[...knownLists, ...imported.lists]});
          await orca.storage.set('todos', [...applied.todos, ...preserved]);
          const token = `receipt-${++receiptNumber}`;
          receipts.set(token, applied.undo);
          return {ok:true, count:added.length, lists:imported.lists, ...historyCounts, undo:{token, count:added.length}};
        } finally { fixture.pending--; }
      }
      if(k==='todo.deleteList') {
        fixture.pending++;
        try {
          if (fixture.writeGate) await fixture.writeGate;
          if (fixture.writeError) return {ok:false,error:fixture.writeError};
          if (!v || typeof v.id !== 'string' || !Array.isArray(v.todos) || v.id === 'default') return {ok:false,error:'That list cannot be deleted.'};
          const current = JSON.parse(sessionStorage.getItem('todos')) || [];
          const prefs = JSON.parse(sessionStorage.getItem('prefs')) || {lists:[]};
          const lists = (Array.isArray(prefs.lists) ? prefs.lists : []).filter(list => list && typeof list.id === 'string');
          if (!lists.some(list => list.id === v.id)) return {ok:false,error:'That list no longer exists.'};
          const next = {...prefs, lists: lists.filter(list => list.id !== v.id)};
          if (next.list === v.id) next.list = next.lists[0].id;
          const {applyTodoChanges} = await import('/src/core/todo-changes.ts');
          const applied = applyTodoChanges(current, v.todos.map(todo=>({kind:'delete',id:todo.id,expected:todo})));
          if (applied.conflicts.length || current.filter(todo=>(todo.list||'default')===v.id).length!==v.todos.length || lists.find(list=>list.id===v.id).title!==v.title) return {ok:false,error:'The list changed since confirmation. No to-dos were deleted. Review it and try again.'};
          await orca.storage.set('todos', applied.todos);
          try {
            await orca.storage.set('prefs', next);
          } catch (error) {
            await orca.storage.set('todos', current);
            throw error;
          }
          const token = `receipt-${++receiptNumber}`;
          receipts.set(token,{...applied.undo,list:lists.find(list=>list.id===v.id)});
          return {ok:true, count:v.todos.length,undo:{token,count:v.todos.length}};
        } finally { fixture.pending--; }
      }
      if(k==='todo.review' || k==='todo.complete') {
        if(!fixture.completionReply) throw Error('Missing completion fixture');
        const reply = fixture.completionReply; fixture.completionReply = null;
        if(reply.ok) await orca.storage.set('todos', reply.todos);
        return reply.ok ? {ok:true} : {ok:false,error:reply.error};
      }
      if(k==='reminder.act') {
        if(!fixture.reply) throw Error('Missing reminder fixture');
        const reply = fixture.reply; fixture.reply = null;
        if(reply.ok) await orca.storage.set('reminded', reply.entries);
        return reply.ok ? {ok:true} : {ok:false,error:reply.error};
      }
      throw Error('Unexpected request: '+k);
    }} };
})();"""


def assets():
    # Windows 上的 Volta 入口只传递 -e 的第一行。
    source = (
        "const {readFileSync}=require('node:fs'), {stripTypeScriptTypes}=require('node:module');"
        "const paths=JSON.parse(readFileSync(0,'utf8'));"
        "process.stdout.write(JSON.stringify(paths.map(p=>stripTypeScriptTypes(readFileSync(p,'utf8')))));"
    )
    paths = sorted(p for p in (ROOT / 'src').rglob('*.ts') if '.test.' not in p.name and p.name != 'worker.ts' and ('worker' not in p.parts or p.name in {'panel-access.ts', 'transfers.ts'}))
    result = subprocess.run(['node', '-e', source], input=json.dumps([str(p) for p in paths]), capture_output=True, text=True, encoding='utf-8', check=True)
    files = {f'/{p.relative_to(ROOT).as_posix()}': ('text/javascript', src) for p, src in zip(paths, json.loads(result.stdout), strict=True)}
    for name, mime in [('index.html', 'text/html'), ('panel.css', 'text/css')]:
        files[f'/panel/{name}'] = (mime, (ROOT / 'panel' / name).read_text(encoding='utf-8'))
    for name, mime in [('app.js', 'text/javascript'), ('controls.css', 'text/css')]:
        files[f'/panel/build/{name}'] = (mime, (ROOT / 'panel/build' / name).read_text(encoding='utf-8'))
    files['/panel/fonts/Geist-Variable.woff2'] = ('font/woff2', (ROOT / 'panel' / 'fonts' / 'Geist-Variable.woff2').read_bytes())
    return files


def serve(route, files):
    key = route.request.url.removeprefix(ORIGIN)
    if key in files and route.request.url.startswith(ORIGIN + '/'):
        mime, body = files[key]
        route.fulfill(content_type=mime if isinstance(body, bytes) else f'{mime}; charset=utf-8', body=body)
    else:
        route.abort()


def saved_after(page, button):
    scope = button.get_attribute('data-scope')
    button.click()
    page.wait_for_function('fixture.pending === 0')
    expect(page.locator(f'[data-act="form-submit"][data-scope="{scope}"]')).not_to_be_visible(timeout=20000)


def pick_project(page, scope, name):
    """Opens the project cascade for `scope` and picks the item containing `name`."""
    page.locator(f'[data-act="pick-project-toggle"][data-scope="{scope}"]').click()
    page.locator(f'.picker-popover [data-act="pick-project"][data-scope="{scope}"]').filter(has_text=name).click()


def pick_workspace(page, scope, name):
    """Opens the workspace cascade for `scope` and picks the item containing `name`."""
    page.locator(f'[data-act="pick-workspace-toggle"][data-scope="{scope}"]').click()
    page.locator(f'.picker-popover [data-act="pick-workspace"][data-scope="{scope}"]').filter(has_text=name).click()


def check(page):
    page.goto(ORIGIN + '/panel/index.html')
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    project = page.get_by_label('Project', exact=True)
    workspace = page.get_by_label('Workspace', exact=True)
    stored = lambda: page.evaluate("JSON.parse(sessionStorage.getItem('todos'))[0]")
    edit = lambda: page.locator('.row .md').first.dblclick()
    button('New to-do').click()
    page.get_by_role('textbox', name='Task title').fill('Verify refund')
    pick_project(page, 'add', 'web · ssh:build')
    pick_workspace(page, 'add', 'remote fix')
    trigger = page.locator('[data-act="pick-workspace-toggle"][data-scope="add"]')
    assert 'remote fix' in trigger.inner_text()
    page.wait_for_function("JSON.parse(sessionStorage.getItem('draft'))?.binding?.hostId === 'ssh:build'")
    page.reload()
    button('New to-do').click()
    assert 'remote fix' in page.locator('[data-act="pick-workspace-toggle"][data-scope="add"]').inner_text()
    saved_after(page, button('Add'))
    original = stored()['binding']
    assert (original['hostId'], original['projectId'], original['workspaceId']) == ('ssh:build', 'p1', 'w')
    print('PASS: 先选项目，仅显示其工作区；草稿刷新与保存保留 SSH 身份。')

    edit()
    pick_project(page, 'edit', 'web · local')
    assert 'remote fix' not in page.locator('[data-act="pick-workspace-toggle"][data-scope="edit"]').inner_text()
    button('Cancel').click()
    assert stored()['binding'] == original
    page.evaluate("fixture.projects = fixture.projects.filter(p => p.hostId === 'local')")
    button('New to-do').click()
    page.wait_for_function("document.querySelector('.binding-line')?.textContent.includes('not listed')")
    button('Cancel').click()
    edit()
    assert 'not listed' in page.locator('[data-act="pick-project-toggle"][data-scope="edit"]').inner_text()
    page.get_by_role('textbox', name='Task title').fill('Verify refund again')
    saved_after(page, button('Save'))
    assert stored()['binding'] == original
    print('PASS: 更换项目清空旧工作区；取消和离线编辑正文不改原绑定。')

    edit()
    pick_project(page, 'edit', 'Notes')
    assert 'Worktree:' not in page.locator('[data-act="pick-workspace-toggle"][data-scope="edit"]').inner_text()
    saved_after(page, button('Save'))
    assert stored()['binding']['kind'] == 'project' and 'workspaceId' not in stored()['binding']
    edit()
    pick_workspace(page, 'edit', 'Notes')
    saved_after(page, button('Save'))
    page.locator('.binding-line[data-act="jump"]').click()
    calls = page.evaluate("fixture.calls.filter(([k]) => k==='workspace.open')")
    assert calls == [['workspace.open', {'hostId': 'local', 'projectId': 'docs', 'workspaceId': 'notes-dir'}]]
    edit()
    pick_project(page, 'edit', 'Other name')
    page.get_by_label('Project name', exact=True).fill('web')
    saved_after(page, button('Save'))
    assert stored()['project'] == 'web' and 'binding' not in stored()
    assert page.locator('.binding-line').count() == 0
    print('PASS: 仅项目与文件夹可区分，定位发送完整身份，手填同名标签不绑定。')


def check_slash_selection(page):
    page.goto(ORIGIN + '/panel/index.html')
    page.get_by_role('button', name='New to-do', exact=True).click()
    field = page.get_by_role('textbox', name='Task content', exact=True)
    options = page.locator('.slash-popover [data-slash]')

    def compose(text: str) -> None:
        field.evaluate("""(el, text) => {
          el.dispatchEvent(new CompositionEvent('compositionstart', {bubbles:true}))
          el.value = text
          el.dispatchEvent(new InputEvent('input', {isComposing:true, bubbles:true}))
          el.dispatchEvent(new CompositionEvent('compositionend', {data:text, bubbles:true}))
        }""", text)
        expect(options.first).to_be_visible()

    field.focus()
    compose('/')
    field.press('ArrowDown')
    expect(options.nth(1)).to_have_attribute('aria-selected', 'true')
    field.evaluate("el => el.dispatchEvent(new InputEvent('input', {isComposing:false, bubbles:true}))")
    expect(options.nth(1)).to_have_attribute('aria-selected', 'true')
    compose('alpha /h')
    options.first.click()
    expect(field).to_have_value('# alpha ')
    field.fill('alpha /h')
    expect(options.first).to_be_visible()
    field.click(position={'x': 2, 'y': 6})
    assert field.evaluate('element => element.selectionStart') == 0
    options.first.click()
    expect(field).to_have_value('alpha /h')
    expect(page.locator('.slash-popover')).to_have_count(0)
    print('PASS: 光标离开 Slash token 后选择旧菜单项不会重复或改写正文。')


def check_preference_boundary(page):
    page.goto(ORIGIN + '/panel/index.html')
    page.locator('#app').wait_for()
    page.evaluate('fixture.calls.length = 0')

    def reject(act, value='bogus'):
        # Mutate an actual React-owned control; fabricated data-act nodes have no handler.
        page.locator(f'[data-act="{act}"]').first.evaluate("""(control, value) => {
          const before = control.dataset.value, disabled = control.disabled;
          control.dataset.value = value; control.disabled = false;
          try { control.click(); }
          finally { control.dataset.value = before; control.disabled = disabled; }
        }""", value)

    reject('tab')
    page.keyboard.press('Escape')
    page.locator('[data-act="filter-toggle"]').click()
    for act in ['filter-priority', 'filter-due', 'filter-all', 'filter-none']:
        reject(act)
    page.keyboard.press('Escape')
    page.locator('[data-act="lists-toggle"]').click()
    reject('list-pick', 'missing-list')
    assert page.evaluate("fixture.calls.filter(([name]) => name === 'prefs.change').length") == 0
    page.keyboard.press('Escape')
    page.locator('[data-act="filter-toggle"]').click()
    page.locator('[data-act="filter-due"][data-value="none"]').click()
    page.wait_for_function("fixture.calls.some(([name,input]) => name === 'prefs.change' && input.after.due === 'none')")
    assert page.evaluate("fixture.calls.filter(([name]) => name === 'todo.change').length") == 0
    print('PASS: 真实点击入口拒绝非法筛选、排序、页签及列表选择；有效期限筛选仅提交偏好。')


def check_draft_json_storage(page):
    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate('sessionStorage.setItem("draft",JSON.stringify({deadline:{kind:"day",day:"2026-11-19"}}))')
    page.reload()
    page.get_by_role('button', name='New to-do', exact=True).first.click()
    page.get_by_role('textbox', name='Task title', exact=True).fill('Keep my deadline draft')
    pick_project(page, 'add', 'Notes')
    page.get_by_label('Due time', exact=True).fill('2026-11-20')
    page.wait_for_function('''() => {
      const draft = JSON.parse(sessionStorage.getItem('draft'));
      return draft?.deadline.kind === 'day' && draft.deadline.day === '2026-11-20';
    }''')
    page.reload()
    page.get_by_role('button', name='New to-do', exact=True).first.click()
    expect(page.get_by_role('textbox', name='Task title', exact=True)).to_have_value('Keep my deadline draft')
    expect(page.get_by_label('Due time', exact=True)).to_have_value('2026-11-20')
    expect(page.locator('[data-act="pick-project-toggle"][data-scope="add"]')).to_contain_text('Notes')
    page.get_by_label('Due time', exact=True).fill('')
    page.get_by_label('Due time', exact=True).fill('2026-11-20T17:30')
    pick_value(page, 'remind-before', '15')
    page.wait_for_function('JSON.parse(sessionStorage.getItem("draft"))?.remindBeforeMinutes === 15')
    pick_value(page, 'remind-before', '')
    pick_project(page, 'add', '未绑定') if page.locator('[data-act="pick-project"][data-scope="add"]').count() else pick_project(page, 'add', 'Not bound')
    page.wait_for_function('''() => {
      const draft = JSON.parse(sessionStorage.getItem('draft'));
      return draft?.deadline.kind === 'instant' && !('remindBeforeMinutes' in draft) && !('binding' in draft);
    }''')
    page.reload()
    page.get_by_role('button', name='New to-do', exact=True).first.click()
    expect(page.get_by_label('Due time', exact=True)).to_have_value('2026-11-20T17:30')
    expect(page.locator('[data-act="pick-remind-before-toggle"]')).to_have_text('No reminder')
    expect(page.locator('[data-act="pick-project-toggle"][data-scope="add"]')).to_contain_text('Not bound')
    expect(page.get_by_role('textbox', name='Task title', exact=True)).to_have_value('Keep my deadline draft')
    expect(page.get_by_role('status').filter(has_text='Could not save:')).to_have_count(0)
    print('PASS: 严格JSON草稿边界下切换期限、取消提醒和解除绑定后重开，正文、日期及清空结果保持。')


def check_draft_write_order(page):
    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate('''async () => {
      fixture.panel = (await import('/panel/build/app.js')).panel;
      await fixture.panel.ready;
      const set = orca.storage.set.bind(orca.storage);
      fixture.draftWrites = [];
      fixture.releaseDraft = null;
      fixture.draftGate = new Promise(resolve => fixture.releaseDraft = resolve);
      fixture.draftSettled = 0;
      let holdFirst = true;
      orca.storage.set = async (key, value) => {
        if (key === 'draft') {
          fixture.draftWrites.push(value.text);
          if (holdFirst) { holdFirst = false; await fixture.draftGate; }
          await set(key, value);
          fixture.draftSettled++;
          return;
        }
        return set(key, value);
      };
    }''')
    page.get_by_role('button', name='New to-do', exact=True).first.click()
    field = page.get_by_role('textbox', name='Task title', exact=True)
    field.fill('Older draft')
    page.wait_for_function('fixture.draftWrites.length === 1')
    field.fill('Latest draft')
    page.wait_for_timeout(450)
    assert page.evaluate('fixture.draftWrites.length') == 1, 'a second draft write started before the first settled'
    assert page.evaluate("sessionStorage.getItem('draft')") is None
    page.evaluate('fixture.releaseDraft()')
    page.wait_for_function('fixture.draftWrites.length === 2')
    page.wait_for_function('fixture.draftSettled === 2')
    assert page.evaluate("JSON.parse(sessionStorage.getItem('draft')).text") == 'Latest draft', 'older storage completion overwrote the latest draft'
    field.fill('Flush on dispose')
    page.evaluate('fixture.panel.dispose()')
    page.wait_for_function('fixture.draftWrites.length === 3')
    page.wait_for_function('fixture.draftSettled === 3')
    assert page.evaluate("JSON.parse(sessionStorage.getItem('draft')).text") == 'Flush on dispose', 'disposing the panel did not flush the latest draft'
    print('PASS: 逆序延迟写入仍保留最新草稿，面板销毁立即 flush 最终草稿。')


def pick_value(panel, field, value):
    panel.locator(f'button[data-act="pick-{field}-toggle"]').click()
    panel.locator(f'.picker-popover [data-act="pick-{field}"][data-value={json.dumps(value)}]').click()


def check_deadlines(page):
    page.evaluate('sessionStorage.clear()')
    page.reload()
    page.get_by_role('button', name='New to-do', exact=True).click()
    page.get_by_role('textbox', name='Task title').fill('DST review')
    local = page.get_by_label('Due time')
    add = page.get_by_role('button', name='Add', exact=True)
    local.fill('2026-03-08T02:30')
    assert add.is_disabled() and 'does not exist' in page.locator('#deadline-hint-add').inner_text()
    page.get_by_role('textbox', name='Task title').press('Control+Enter')
    assert page.evaluate("sessionStorage.getItem('todos')") is None
    local.fill('2026-11-01T01:30')
    offsets = page.locator('[data-act="pick-deadline-offset-toggle"]')
    offsets.click()
    assert add.is_disabled() and page.get_by_role('menuitemradio').all_text_contents() == ['Choose offset…', 'UTC-04:00', 'UTC-05:00']
    page.get_by_role('menuitemradio', name='UTC-05:00', exact=True).click()
    reminder = page.locator('[data-act="pick-remind-before-toggle"]')
    assert reminder.count() == 1, '精确期限没有提醒选择入口'
    expect(reminder).to_have_text('No reminder')
    pick_value(page, 'remind-before', '15')
    assert '2026-11-01 01:15 · UTC-05:00' in page.locator('#remind-at-add').inner_text()
    saved_after(page, add)
    saved = page.evaluate("JSON.parse(sessionStorage.getItem('todos'))[0]")
    assert saved['deadlineAt'] == 1793514600000 and saved['remindBeforeMinutes'] == 15 and 'due' not in saved
    page.reload()
    page.locator('[data-act="edit-deadline"]').click()
    assert local.input_value() == '2026-11-01T01:30'
    expect(offsets).to_have_text('UTC-05:00')
    expect(reminder).to_have_text('15 minutes before')
    page.get_by_role('button', name='Cancel', exact=True).click()
    print('PASS: 纽约跳时不能提交；重复的 01:30 选第二个偏移，提前 15 分钟预览为 01:15 UTC-05:00。')
    return saved


def check_groups(page):
    group = {'kind': 'workspace', 'hostId': 'local', 'projectId': 'p1', 'projectName': 'web', 'workspaceId': 'w', 'workspaceName': 'fix'}
    now = 1793514600000  # 纽约第二个 01:30
    seed = lambda name, **fields: dict(id=name, text=name, done=False, createdAt=1, **fields)
    rows = [seed('next', deadlineAt=now, binding=group), seed('other host', due='2026-11-01', binding={**group, 'hostId': 'ssh:build'}),
            seed('day only', due='2026-11-01', binding=group), seed('already late', deadlineAt=now-60_000, binding=group),
            seed('free', binding=group), {**seed('done', deadlineAt=now, binding=group), 'done': True},
            seed('archive', due='2026-11-01', archivedAt=1, binding=group), seed('other list', due='2026-11-01', list='else', binding=group)]
    page.evaluate("rows => {sessionStorage.clear(); sessionStorage.setItem('todos',JSON.stringify(rows));}", rows)
    page.reload()
    page.clock.install(time='2026-11-01T06:29:00Z')
    page.clock.pause_at('2026-11-01T06:29:45Z')
    page.reload()
    groups = page.locator('.workspace-group')
    expect(groups).to_have_count(2)
    local = groups.filter(has_text='already late')
    assert local.get_by_role('button', name='1 overdue', exact=True).is_visible()
    assert local.get_by_role('button', name='2 due today', exact=True).is_visible()
    page.clock.run_for(14_999)
    assert local.get_by_role('button', name='1 overdue', exact=True).is_visible()
    page.clock.run_for(1)
    local.get_by_role('button', name='2 overdue', exact=True).click()
    assert page.locator('.rows .row .md').all_text_contents() == ['next', 'already late']
    assert groups.count() == 1
    page.get_by_role('button', name='Clear filters', exact=True).click()
    local.get_by_role('button', name='1 due today', exact=True).click()
    assert page.locator('.row .md').all_text_contents() == ['day only']
    page.get_by_role('button', name='Clear filters', exact=True).click()
    page.locator('[data-act="pick-scope-toggle"]').click()
    page.locator('.picker-popover [data-act="pick-scope"][data-value="current"]').click()
    assert page.locator('.row').count() == 0 and 'cannot verify' in page.locator('#list').inner_text()
    page.get_by_role('button', name='Clear filters', exact=True).click()
    page.locator('[data-act="pick-sort-toggle"]').click()
    page.locator('[data-act="sort"][data-value="manual"]').click()
    assert groups.count() == 0
    expected = ['next', 'other host', 'day only', 'already late', 'free']
    assert page.locator('.row .md').all_text_contents() == expected
    for card in page.locator('.rows .row').all():
        assert card.locator('.record-heading').count() == 1
        toolbar = card.get_by_role('banner')
        assert card.locator('.record-toolbar').count() == 1
        assert toolbar.count() == 1
        assert 'record-toolbar' in toolbar.get_attribute('class').split()
    page.locator('[data-drag="other host"]').press('ArrowUp')
    page.wait_for_function("JSON.parse(sessionStorage.getItem('todos'))[0].id === 'other host' && fixture.pending === 0")
    page.reload()
    expect(page.locator('.row .md')).to_have_text(['other host', 'next', *expected[2:]])
    assert groups.count() == 0
    print('PASS: 到点组头自动更新；跨主机的计数与点入结果一致；无法核实的当前工作区不显示全表；手动顺序重开不变。')


def check_reminder_center(page, saved):
    rows = [{**saved, 'list': 'work', 'text': 'Refund review'}]
    ref = {'id': saved['id'], 'version': f"{saved['deadlineAt']}:15", 'at': saved['deadlineAt'] - 15 * 60_000}
    page.evaluate('''([rows, ref]) => {
      sessionStorage.clear(); sessionStorage.setItem('todos', JSON.stringify(rows));
      sessionStorage.setItem('prefs', JSON.stringify({lists:[{id:'work',title:'Work'}],list:'default'}));
      sessionStorage.setItem('reminded', JSON.stringify([{...ref,state:'undelivered'}]));
    }''', [rows, ref])
    page.reload()
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    button('Reminders (1)').click()
    center = page.get_by_role('region', name='Reminders')
    assert 'Desktop notification not delivered' in center.inner_text() and page.locator('.row').count() == 0
    page.evaluate("fixture.reply = {ok:false,error:'Reminder changed'}")
    assert button('Snooze 5 min').count() == 1, '提醒中心缺少 5 分钟选项'
    button('Snooze 5 min').click()
    assert 'Reminder changed' in page.locator('#toast').inner_text()
    assert button('Snooze 5 min').is_visible()
    assert button('Snooze until tomorrow').is_visible()
    later = {**ref, 'at': ref['at'] + 30 * 60_000, 'state': 'snoozed'}
    page.evaluate("entry => { fixture.reply = {ok:true, entries:[entry]} }", later)
    button('Snooze 30 min').press('Enter')
    page.wait_for_function("document.querySelector('.reminder-center')?.innerText.includes('Snoozed until')")
    assert 'UTC+09:00' in center.inner_text()
    assert button('Snooze 5 min').count() == 0
    button('View to-do').click()
    assert page.locator('.row .md').all_text_contents() == ['Refund review']
    assert page.evaluate("document.activeElement?.dataset.id") == ref['id']
    button('Reminders (1)').click()
    page.evaluate("fixture.reply = {ok:true,entries:[]}")
    center.get_by_role('button', name='Dismiss', exact=True).click()
    button('Reminders (1)').wait_for(state='detached')
    calls = page.evaluate("fixture.calls.filter(([k]) => k === 'reminder.act').map(([,v]) => v)")
    assert calls == [
        {**ref, 'action': 'snooze', 'delay': '5'}, {**ref, 'action': 'snooze', 'delay': '30'},
        {**ref, 'at': later['at'], 'action': 'dismiss'},
    ]
    assert page.evaluate("JSON.parse(sessionStorage.getItem('todos'))") == rows
    print('PASS: 通知未送达可从其他列表查看；稍后与忽略携带本次提醒身份，失败保留入口，操作不改待办。')

    page.evaluate("ref => sessionStorage.setItem('reminded', JSON.stringify([{...ref,state:'quiet'}]))", ref)
    page.reload()
    button('Reminders (1)').click()
    assert 'Desktop notification skipped during quiet hours' in center.inner_text()
    page.evaluate("entry => { fixture.reply = {ok:true, entries:[entry]} }", {**later, 'at': ref['at'] + 86_400_000})
    button('Snooze until tomorrow').click()
    page.wait_for_function("document.querySelector('.reminder-center')?.innerText.includes('Snoozed until')")
    assert page.evaluate('fixture.calls.at(-1)') == ['reminder.act', {**ref, 'action': 'snooze', 'delay': 'tomorrow'}]
    assert page.evaluate("JSON.parse(sessionStorage.getItem('todos'))") == rows
    print('PASS: 免打扰回执仍能从面板选择明天，实际请求携带选项且不写待办。')


def check_due_soon(page):
    page.clock.install(time='2026-11-18T06:14:00Z')
    page.clock.pause_at('2026-11-18T06:15:00.249Z')
    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate('''() => {
      sessionStorage.setItem('todos', JSON.stringify([{
        id:'refund', text:'核对退款边界', done:false, createdAt:1,
        deadlineAt:Date.parse('2026-11-18T06:30:00.250Z'), remindBeforeMinutes:15
      }]));
    }''')
    page.reload()
    deadline = page.locator('[data-act="edit-deadline"]')
    group = page.locator('.group-heading')
    assert '15:30' in deadline.inner_text() and 'Due soon' not in deadline.inner_text()
    assert group.get_by_role('button', name='1 due today', exact=True).is_visible()
    assert 'due soon' not in page.locator('#header').inner_text()
    page.clock.run_for(1)
    assert page.locator('.due-soon-notice').count() == 0
    assert 'Due soon' in deadline.inner_text()
    page.clock.run_for(15 * 60_000 - 1)
    assert 'Overdue' not in deadline.inner_text()
    page.clock.run_for(1)
    assert 'Overdue' in deadline.inner_text() and 'Due soon' not in deadline.inner_text()
    assert page.evaluate("sessionStorage.getItem('reminded')") is None
    print('PASS: 卡片在提前量起点显示软提醒，截止时切为逾期状态。')


def check_due_soon_edits(page):
    page.clock.install(time='2026-11-18T06:14:00Z')
    page.clock.pause_at('2026-11-18T06:15:00.249Z')
    page.goto(ORIGIN + '/panel/index.html')
    alarm = {'id': 'refund', 'text': '核对退款边界', 'done': False, 'createdAt': 1,
             'deadlineAt': 1794983400250, 'remindBeforeMinutes': 15}
    seed = lambda row: page.evaluate('''row => {
      sessionStorage.clear(); sessionStorage.setItem('todos', JSON.stringify([row]));
    }''', row)
    seed(alarm)
    page.reload()
    page.locator('[data-act="edit-deadline"]').click()
    field = page.get_by_role('textbox', name='Task title')
    field.fill('未保存的正文')
    field.evaluate('el => el.setSelectionRange(2, 4)')
    page.clock.run_for(1)
    assert field.input_value() == '未保存的正文'
    assert field.evaluate('el => [el.selectionStart, el.selectionEnd, document.activeElement === el]') == [2, 4, True]
    notice = page.locator('.due-soon-notice')
    assert notice.count() == 0, '同一到期状态只在任务卡上显示'
    assert 'due soon' not in page.locator('#header').inner_text()
    page.get_by_role('button', name='Cancel', exact=True).click()
    assert notice.count() == 0 and 'Due soon' in page.locator('[data-act="edit-deadline"]').inner_text()
    assert page.evaluate("JSON.parse(sessionStorage.getItem('todos'))[0]") == alarm
    print('PASS: 编辑期间按时显示软提醒，未保存正文、光标和原待办保持完整。')

    for action in ['done', 'archive', 'delete', 'reschedule', 'no-reminder', 'at-deadline']:
        seed(alarm)
        page.reload()
        expect(notice).to_have_count(0)
        if action == 'done':
            page.evaluate("row => {fixture.completionReply = {ok:true,todos:[{...row,done:true,doneAt:Date.now(),completedBy:'manual'}]}}", alarm)
            page.locator('[data-act="done"]').click()
        elif action in ['archive', 'delete']:
            page.locator('[data-act="menu"]').click()
            page.locator(f'[data-act="{action}"]').click()
            if action == 'delete':
                page.locator('[data-act="delete-yes"]').click()
        else:
            page.locator('[data-act="edit-deadline"]').click()
            if action == 'reschedule':
                page.get_by_label('Due time').fill('2026-11-18T16:30')
            else:
                pick_value(page, 'remind-before', '' if action == 'no-reminder' else '0')
            saved_after(page, page.get_by_role('button', name='Save', exact=True))
        page.wait_for_function('fixture.pending === 0')
        expect(notice).to_have_count(0)
        assert 'Due soon' not in page.locator('#list').inner_text()
        assert page.evaluate("sessionStorage.getItem('reminded')") is None
    print('PASS: 完成、归档、删除、改期及取消提前量立即移除原软提醒，不写通知回执。')

    legacy = {'id': 'legacy', 'text': 'Old calendar task', 'done': False, 'createdAt': 1, 'due': '2026-11-19'}
    seed(legacy)
    page.reload()
    old_deadline = page.locator('[data-act="edit-deadline"]')
    assert 'due-soon' in old_deadline.get_attribute('class').split()
    assert 'due-reminder' not in old_deadline.get_attribute('class').split()
    assert page.locator('.due-soon-notice').count() == 0
    print('PASS: 旧日历期限保留原样式，不进入精确软提醒窗口。')


def install_navigation_worker(page):
    page.evaluate('''async () => {
      const {registerPanelAccess}=await import('/src/worker/panel-access.ts');
      const commands=new Map();
      const handlers=fixture.navigationHandlers=new Map();
      fixture.command=id => {void commands.get(id)();};
      registerPanelAccess({
        commands:{register:(id,handler)=>commands.set(id,handler)},
        panels:{handle:(kind,handler)=>handlers.set(kind,handler),post:event=>fixture.post(event)},
      }, async () => []);
    }''')


def check_command_navigation(page, evidence=None):
    # UTC is already November 21, but it is still November 20 in New York.
    page.clock.install(time='2026-11-21T02:00:00Z')
    page.goto(ORIGIN + '/panel/index.html')
    todos = [
        {'id': name, 'text': name, 'done': False, 'createdAt': 1, 'due': due, 'priority': priority, 'tags': tags}
        for name, due, priority, tags in [
            ('audit today', '2026-11-20', 'high', ['work']),
            ('audit tomorrow', '2026-11-21', 'high', ['work']),
            ('audit low', '2026-11-20', 'low', ['work']),
            ('audit other tag', '2026-11-20', 'high', ['home']),
            ('read today', '2026-11-20', 'high', ['work']),
        ]
    ]
    page.evaluate('''todos => {
      sessionStorage.setItem('todos', JSON.stringify(todos));
      sessionStorage.setItem('prefs', JSON.stringify({scope:'unbound', hiddenPriorities:['low'], tags:['work']}));
    }''', todos)
    page.reload()
    install_navigation_worker(page)
    page.evaluate('''async () => {
      const {panel,startPanel}=await import('/panel/build/app.js');
      await panel.ready;
      panel.dispose();
      fixture.command('taskharbor.showReviewQueue');
      window.commandPanel=startPanel(document.getElementById('panel-root'));
      await commandPanel.ready;
    }''')
    nav = lambda value: page.locator(f'[data-act="screen"][data-value="{value}"]')
    expect(nav('review-queue')).to_have_attribute('aria-pressed', 'true')
    expect(nav('review-queue')).to_be_focused()
    assert page.evaluate("fixture.navigationHandlers.get('navigation.take')().intent") is None

    nav('tasks').click()
    page.get_by_role('button', name='New to-do').click()
    title = page.get_by_role('textbox', name='Task title', exact=True)
    title.fill('Keep this command draft')
    page.keyboard.press('Escape')
    page.get_by_role('button', name='Search', exact=True).click()
    search = page.get_by_role('searchbox', name='Search to-dos')
    search.fill('audit')
    expect(page.locator('#list .row')).to_have_count(2)

    def send(command):
        page.evaluate("command => fixture.command('taskharbor.'+command)", command)

    send('showReview')
    expect(nav('review')).to_have_attribute('aria-pressed', 'true')
    expect(nav('review')).to_be_focused()
    expect(page.locator('.review-metrics')).to_be_visible()
    if evidence:
        page.screenshot(path=evidence / 'review.png')
    send('showReviewQueue')
    expect(nav('review-queue')).to_be_focused()
    expect(nav('review-queue')).to_have_attribute('aria-pressed', 'true')
    if evidence:
        page.screenshot(path=evidence / 'review-queue.png')
    send('showToday')
    expect(nav('tasks')).to_be_focused()
    expect(search).to_have_value('audit')
    expect(page.locator('#list .row')).to_have_count(1)
    expect(page.locator('#list .row')).to_contain_text('audit today')
    page.wait_for_function("JSON.parse(sessionStorage.getItem('prefs')).due==='today'")
    prefs = page.evaluate("JSON.parse(sessionStorage.getItem('prefs'))")
    assert [prefs['scope'], prefs['hiddenPriorities'], prefs['tags']] == ['unbound', ['low'], ['work']]
    if evidence:
        page.screenshot(path=evidence / 'today.png')
    page.get_by_role('button', name='New to-do').click()
    expect(title).to_have_value('Keep this command draft')
    send('showReview')
    expect(nav('review')).to_have_attribute('aria-pressed', 'true')
    expect(title).to_have_value('Keep this command draft')
    page.keyboard.press('Escape')
    expect(nav('review')).to_be_focused()
    expect(page.locator('.review-metrics')).to_be_visible()

    # A duplicate signal after consumption cannot apply the previous intent again.
    count = page.evaluate("fixture.calls.filter(([kind])=>kind==='review.snapshot').length")
    nav('tasks').click()
    takes = page.evaluate("fixture.calls.filter(([kind])=>kind==='navigation.take').length")
    page.evaluate("fixture.post('navigation')")
    page.wait_for_function("count=>fixture.calls.filter(([kind])=>kind==='navigation.take').length===count+1", arg=takes)
    expect(nav('tasks')).to_have_attribute('aria-pressed', 'true')
    page.evaluate('''async () => {
      const {startPanel}=await import('/panel/build/app.js');
      commandPanel.dispose();
      window.commandPanel=startPanel(document.getElementById('panel-root'));
      await commandPanel.ready;
    }''')
    assert page.evaluate("fixture.calls.filter(([kind])=>kind==='review.snapshot').length") == count
    expect(nav('tasks')).to_have_attribute('aria-pressed', 'true')
    page.reload()
    page.evaluate("async () => {const {panel}=await import('/panel/build/app.js'); await panel.ready;}")
    expect(nav('tasks')).to_have_attribute('aria-pressed', 'true')
    assert not page.evaluate("fixture.calls.some(([kind])=>kind==='review.snapshot')")
    print('PASS: 命令导航冷启动、实时切换和焦点；今天按本地日历过滤，保留搜索、筛选与草稿；重复信号、重挂载和重载不重放。')


def check_navigation_remount(page):
    page.goto(ORIGIN + '/panel/index.html')
    install_navigation_worker(page)
    page.evaluate('''async () => {
      const {panel,startPanel}=await import('/panel/build/app.js');
      await panel.ready;
      panel.dispose();
      fixture.command('taskharbor.showReview');
      fixture.navigationGate=new Promise(resolve=>fixture.releaseNavigation=resolve);
      window.oldPanel=startPanel(document.getElementById('panel-root'));
    }''')
    page.wait_for_function('fixture.navigationPaused')
    page.evaluate('''async () => {
      const {startPanel}=await import('/panel/build/app.js');
      oldPanel.dispose();
      const newPanel=startPanel(document.getElementById('panel-root'));
      await newPanel.ready;
      fixture.releaseNavigation();
      await oldPanel.ready;
    }''')
    review = page.locator('[data-act="screen"][data-value="review"]')
    expect(review).to_have_attribute('aria-pressed', 'true')
    expect(review).to_be_focused()
    assert page.evaluate("fixture.calls.filter(([kind])=>kind==='review.snapshot').length") == 1
    assert page.evaluate("fixture.calls.filter(([kind])=>kind==='navigation.ack').length") == 1
    assert page.evaluate("fixture.navigationHandlers.get('navigation.take')().intent") is None
    print('PASS: 导航响应在途时重挂载，新面板应用并确认一次，已卸载的面板不再应用。')


def check_completion(page):
    page.goto(ORIGIN + '/panel/index.html')
    todo = {'id': 'review', 'text': '核对退款结果', 'done': False, 'createdAt': 1,
            'completionPolicy': 'review_required',
            'agent': {'terminalId': 'term_review', 'environmentId': 'env-build', 'title': 'Refund',
                      'sentAt': 7, 'started': True, 'startedAt': 20, 'state': 'done',
                      'outcome': 'success', 'outcomeAt': 30, 'settled': True,
                      'review': {'status': 'pending', 'at': 30}}}
    page.evaluate('row => {sessionStorage.clear(); sessionStorage.setItem("todos", JSON.stringify([row]))}', todo)
    page.reload()
    assert 'Needs review' in page.locator('.task-status').inner_text()
    assert page.locator('[data-act="done"]').count() == 0
    page.get_by_role('button', name='New to-do').click()
    draft = page.get_by_role('textbox', name='Task title', exact=True)
    draft.fill('Keep this draft across views')
    page.keyboard.press('Escape')
    page.get_by_role('button', name='Search', exact=True).click()
    search = page.get_by_role('searchbox', name='Search to-dos', exact=True)
    search.fill('A query that matches no task')
    expect(page.locator('#list .row')).to_have_count(0)
    queue = page.get_by_role('button', name='Pending review', exact=True)
    queue.press('Enter', timeout=3000)
    expect(queue).to_have_attribute('aria-pressed', 'true')
    expect(queue).to_be_focused()
    expect(search).to_be_hidden()
    expect(page.get_by_role('button', name='Tasks', exact=True)).to_have_attribute('aria-pressed', 'false')
    expect(page.locator('#list .row')).to_have_count(1)
    review_card = page.locator('#list .row')
    assert review_card.locator('.record-heading').count() == 1
    toolbar = review_card.get_by_role('banner')
    assert review_card.locator('.record-toolbar').count() == 1
    assert toolbar.count() == 1
    assert 'record-toolbar' in toolbar.get_attribute('class').split()
    expect(page.locator('#list [data-drag]')).to_have_count(0)
    link = {'terminalId': 'term_review', 'environmentId': 'env-build', 'sentAt': 7}
    rejected = {**todo, 'agent': {**todo['agent'], 'review': {'status': 'changes_requested', 'at': 30}}}
    page.evaluate('row => {fixture.completionReply = {ok:true,todos:[row]}}', rejected)
    page.get_by_role('button', name='Needs changes', exact=True).click()
    expect(page.locator('#list .row')).to_have_count(0)
    assert page.locator('[data-act="review-accept"]').count() == 0
    assert page.evaluate('fixture.calls.findLast(([kind])=>kind==="todo.review")') == ['todo.review', {'id': 'review', 'link': link, 'at': 30, 'action': 'changes_requested'}]
    assert not page.evaluate('JSON.parse(sessionStorage.getItem("todos"))[0].done')
    print('PASS: Agent 结束后仍开放，人工需要修改只提交当前轮次，不向会话输入。')

    await_review = {**todo, 'agent': {**todo['agent'], 'startedAt': 40, 'outcomeAt': 50, 'review': {'status': 'pending', 'at': 50}}}
    page.evaluate('row => orca.storage.set("todos",[row])', todo)
    page.wait_for_function('document.querySelector(".task-status")?.textContent.includes("Needs review")')
    page.evaluate('row => {fixture.oldButton = document.querySelector("[data-act=review-accept]"); sessionStorage.setItem("todos", JSON.stringify([row])); fixture.completionReply = {ok:false,error:"This agent result is no longer current."}}', await_review)
    assert page.evaluate('fixture.oldButton.isConnected && fixture.oldButton.dataset.reviewAt') == '30'
    page.evaluate('fixture.oldButton.click()')
    page.wait_for_function('document.querySelector(".task-status")?.textContent.includes("Needs review") && JSON.parse(sessionStorage.getItem("todos"))[0].agent.outcomeAt === 50')
    assert page.evaluate('fixture.calls.findLast(([kind])=>kind==="todo.review")') == ['todo.review', {'id': 'review', 'link': link, 'at': 30, 'action': 'accept'}]
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))[0]') == await_review
    assert 'no longer current' in page.locator('#toast').inner_text()
    accepted = {**await_review, 'done': True, 'doneAt': 100, 'completedBy': 'review',
                'agent': {**await_review['agent'], 'review': {'status': 'accepted', 'at': 50}}}
    page.evaluate('row => {fixture.completionReply = {ok:true,todos:[row]}}', accepted)
    page.get_by_role('button', name='Accept and complete', exact=True).click()
    page.wait_for_function('JSON.parse(sessionStorage.getItem("todos"))[0].done')
    assert page.evaluate('fixture.calls.findLast(([kind])=>kind==="todo.review")') == ['todo.review', {'id': 'review', 'link': link, 'at': 50, 'action': 'accept'}]
    expect(page.locator('#list .row')).to_have_count(0)
    page.get_by_role('button', name='Tasks', exact=True).click()
    expect(search).to_be_visible()
    expect(search).to_have_value('A query that matches no task')
    search.fill('')
    print('PASS: 待验收队列跨过任务搜索，返回任务视图时恢复搜索文本。')
    page.get_by_role('button', name='New to-do').click()
    expect(draft).to_have_value('Keep this draft across views')
    page.keyboard.press('Escape')
    print('PASS: 旧按钮保留旧轮次并显示拒绝原因，当前轮次通过验收后完成。')

    manual = {'id': 'manual', 'text': '人工完成', 'done': False, 'createdAt': 1, 'completionPolicy': 'manual'}
    page.evaluate('row => orca.storage.set("todos",[row])', manual)
    page.wait_for_function('document.querySelector("[data-act=done]") !== null')
    page.evaluate('row => {fixture.completionReply = {ok:true,todos:[{...row,done:true,doneAt:100,completedBy:"manual"}]}}', manual)
    page.locator('[data-act="done"]').click()
    page.wait_for_function('JSON.parse(sessionStorage.getItem("todos"))[0].done')
    assert page.evaluate('fixture.calls.findLast(([kind])=>kind==="todo.complete")') == ['todo.complete', {'id': 'manual', 'done': True}]
    assert not page.evaluate('fixture.calls.some(([k]) => k === "agent.send" || k === "agent.launch")')
    print('PASS: 手动待办通过 worker 完成；验收全程未启动或输入 Agent。')


def check_chat_review(page):
    page.goto(ORIGIN + '/panel/index.html')
    agent = {'sessionId': 'actual-chat', 'hostId': 'ssh:build', 'workspaceId': 'p::/repo/fix', 'title': 'Codex chat', 'sentAt': 10,
             'state': 'done', 'startedAt': 20, 'outcomeAt': 30, 'outcome': 'success', 'settled': True, 'review': {'status': 'pending', 'at': 30}}
    todo = {'id': 'chat-review', 'text': 'Check chat output', 'done': False, 'createdAt': 1, 'completionPolicy': 'review_required', 'agent': agent}
    page.evaluate('rows => sessionStorage.setItem("todos",JSON.stringify(rows))', [todo])
    page.reload()
    accept = page.locator('[data-act="review-accept"]')
    expect(accept).to_have_attribute('data-session-id', 'actual-chat')
    expect(accept).not_to_have_attribute('data-terminal-id', 'actual-chat')
    completed = {**todo, 'done': True, 'doneAt': 100, 'completedBy': 'review', 'agent': {**agent, 'review': {'status': 'accepted', 'at': 30}}}
    page.evaluate('todos => fixture.completionReply={ok:true,todos}', [completed])
    accept.click()
    page.wait_for_function('JSON.parse(sessionStorage.getItem("todos"))[0].done')
    review = page.evaluate('fixture.calls.find(([kind])=>kind==="todo.review")[1]')
    assert review == {'id': 'chat-review', 'link': {'sessionId': 'actual-chat', 'hostId': 'ssh:build', 'workspaceId': 'p::/repo/fix', 'sentAt': 10}, 'at': 30, 'action': 'accept'}
    assert not page.evaluate('fixture.calls.some(([kind])=>["launch.submit","agent.send","agent.launch"].includes(kind))')
    print('PASS: 聊天验收发送真实会话、主机、工作区和轮次身份，不伪装终端句柄，也不向会话输入。')


def check_save_conflicts(page):
    page.goto(ORIGIN + '/panel/index.html')
    binding = {'kind': 'workspace', 'hostId': 'local', 'projectId': 'p1',
               'projectName': 'web', 'workspaceId': 'w', 'workspaceName': 'local fix'}
    old = {'id': 'a', 'text': 'Old wording', 'done': False, 'createdAt': 1, 'binding': binding}
    added = {'id': 'b', 'text': 'Added elsewhere', 'done': False, 'createdAt': 2}
    page.evaluate('row => orca.storage.set("todos", [row])', old)
    row = page.locator('.row[data-id="a"]')
    edit = page.get_by_role('textbox', name='Task title')
    save = page.get_by_role('button', name='Save', exact=True)
    row.locator('.md').dblclick()
    edit.fill('My first edit')
    observed = {**old, 'priority': 'high', 'agent': {'terminalId': 't', 'title': 'Review', 'sentAt': 4, 'state': 'working'}}
    page.evaluate('rows => orca.storage.set("todos", rows)', [observed, added])
    expect(page.get_by_text(added['text'])).to_be_visible()
    saved_after(page, save)
    merged = page.evaluate('JSON.parse(sessionStorage.getItem("todos"))')
    assert merged == [{**observed, 'text': 'My first edit'}, added], merged
    print('PASS: 旧表单只提交改过的正文，保留并行修改的优先级、Agent 状态和新增待办。')

    row.locator('.md').dblclick()
    edit.fill('My unsaved edit')
    edit.evaluate('el => el.setSelectionRange(3, 8)')
    current = [{**merged[0], 'text': 'Edited elsewhere'}, added, {**added, 'id': 'c', 'text': 'Another update'}]
    page.evaluate('rows => orca.storage.set("todos", rows)', current)
    expect(page.get_by_text('Another update')).to_be_visible()
    edit.press('Control+Enter')
    page.wait_for_function('fixture.pending === 0')
    stored = page.evaluate('JSON.parse(sessionStorage.getItem("todos"))')
    assert stored == current, stored
    expect(edit).to_have_value('My unsaved edit')
    assert edit.evaluate('el => [el.selectionStart, el.selectionEnd, document.activeElement === el]') == [3, 8, True]
    assert 'local fix' in page.locator('[data-act="pick-workspace-toggle"][data-scope="edit"]').inner_text()
    print('PASS: 同字段冲突不覆盖已存正文，原来的草稿、工作区和光标仍在编辑器中。')
    page.get_by_role('button', name='Cancel', exact=True).click()


def check_save_failure(page):
    page.goto(ORIGIN + '/panel/index.html')
    page.get_by_role('button', name='New to-do', exact=True).click()
    field = page.get_by_role('textbox', name='Task title')
    add = page.locator('[data-act="form-submit"][data-scope="add"]')
    field.fill('Keep this draft')
    pick_project(page, 'add', 'Notes')
    pick_workspace(page, 'add', 'Folder')
    page.evaluate('fixture.writeError = "Storage unavailable"')
    field.press('Control+Enter')
    expect(page.get_by_text('Storage unavailable', exact=False).first).to_be_visible()
    expect(field).to_have_value('Keep this draft')
    page.wait_for_function('JSON.parse(sessionStorage.getItem("draft"))?.binding?.workspaceId === "notes-dir"')
    assert page.evaluate('sessionStorage.getItem("todos")') is None
    page.evaluate('''() => {
      fixture.writeError = null;
      fixture.writeGate = new Promise(resolve => { fixture.releaseWrite = resolve });
    }''')
    field.press('Control+Enter')
    expect(add).to_be_disabled()
    field.press('Control+Enter')
    assert page.evaluate('fixture.pending') == 1
    page.evaluate('fixture.releaseWrite()')
    expect(field).not_to_be_visible()
    records = page.evaluate('JSON.parse(sessionStorage.getItem("todos"))')
    assert len(records) == 1 and records[0]['binding']['workspaceId'] == 'notes-dir', records
    print('PASS: 写入失败保留正文和目标；保存中重复提交只创建一条待办。')


def check_late_reads(page):
    page.goto(ORIGIN + '/panel/index.html')
    page.wait_for_function('fixture.calls.some(([kind]) => kind === "compose.take")')
    old = {'id': 'a', 'text': 'An old read', 'done': False, 'createdAt': 1}
    new = {**old, 'text': 'The latest copy'}
    page.evaluate('''async ([old, latest]) => {
      fixture.readGate = new Promise(resolve => { fixture.releaseRead = resolve });
      await orca.storage.set('todos', [old]);
      await orca.storage.set('todos', [latest]);
    }''', [old, new])
    expect(page.get_by_text(new['text'])).to_be_visible()
    page.evaluate('async () => { fixture.releaseRead(); await new Promise(requestAnimationFrame) }')
    expect(page.get_by_text(old['text'])).to_have_count(0)
    expect(page.get_by_text(new['text'])).to_be_visible()
    print('PASS: 延迟返回的旧存储快照不覆盖已显示的新正文。')


def check_draft_retention(page):
    page.goto(ORIGIN + '/panel/index.html')
    todo = {'id': 'draft', 'text': 'Original', 'done': False, 'createdAt': 1}
    prefs = {'lists': [{'id': 'default', 'title': 'Inbox'}, {'id': 'work', 'title': 'Work'}], 'list': 'default'}
    page.evaluate('([rows, settings]) => { sessionStorage.setItem("todos", JSON.stringify(rows)); sessionStorage.setItem("prefs", JSON.stringify(settings)); }', [[todo], prefs])
    page.reload()
    page.locator('.row .md').dblclick()
    field = page.get_by_role('textbox', name='Task title')
    field.fill('Keep draft after move')
    moved = {**todo, 'list': 'work'}
    page.evaluate('row => orca.storage.set("todos", [row])', moved)
    expect(field).to_be_visible()
    expect(field).to_have_value('Keep draft after move')
    saved_after(page, page.get_by_role('button', name='Save', exact=True))
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [{**moved, 'text': 'Keep draft after move'}]
    print('PASS: 待办并发移出当前列表时编辑器和草稿仍在，保存不回写旧列表。')

    page.evaluate('row => sessionStorage.setItem("todos", JSON.stringify([row]))', todo)
    page.reload()
    page.locator('.row .md').dblclick()
    field.fill('Keep draft after delete')
    page.evaluate('orca.storage.set("todos", [])')
    expect(field).to_have_value('Keep draft after delete')
    page.get_by_role('button', name='Save', exact=True).click()
    expect(page.get_by_text('removed elsewhere', exact=False)).to_be_visible()
    expect(field).to_have_value('Keep draft after delete')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == []
    content = page.locator('dialog .form-actions').bounding_box()
    notification = page.locator('dialog #toast').bounding_box()
    assert content['y'] + content['height'] <= notification['y'], 'notification must not cover the editor actions'
    page.get_by_role('button', name='Cancel', exact=True).click()
    print('PASS: 待办被其他操作删除后草稿仍可读，保存明确拒绝且不复活记录。')

    page.evaluate('row => sessionStorage.setItem("todos", JSON.stringify([row]))', todo)
    page.reload()
    page.locator('.row .md').dblclick()
    saved_after(page, page.get_by_role('button', name='Save', exact=True))
    assert not page.evaluate('fixture.calls.some(([kind]) => kind === "todo.change")')
    print('PASS: 未修改的编辑表单保存后关闭，不写待办也不签发撤销回执。')


def check_panel_undo(page):
    page.goto(ORIGIN + '/panel/index.html')
    todo = {'id': 'undo-task', 'text': 'Undo only by receipt', 'done': False, 'createdAt': 1}
    page.evaluate('rows => sessionStorage.setItem("todos", JSON.stringify(rows))', [todo])
    page.reload()
    page.locator('.row button[data-act="menu"]').click()
    page.get_by_role('menuitem', name='Delete', exact=True).click()
    page.locator('button[data-act="delete-yes"]').click()
    page.locator('.toast-undo').click()
    page.wait_for_function('fixture.pending === 0')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [todo]
    calls = page.evaluate('fixture.calls.filter(([kind]) => kind === "todo.undo")')
    assert len(calls) == 1 and set(calls[0][1]) == {'token'} and calls[0][1]['token'].startswith('receipt-'), calls
    print('PASS: 面板撤销仅发送 worker 签发的 token，worker 按回执恢复待办。')


def check_list_delete(page):
    page.goto(ORIGIN + '/panel/index.html')
    prefs = {'lists': [{'id': 'default', 'title': 'Inbox'}, {'id': 'work', 'title': 'Work'}], 'list': 'work', 'view': 'all'}
    todo = {'id': 'a', 'text': 'Keep task visible', 'done': False, 'createdAt': 1, 'list': 'work'}
    page.evaluate('([rows, settings]) => { sessionStorage.setItem("todos", JSON.stringify(rows)); sessionStorage.setItem("prefs", JSON.stringify(settings)); }', [[todo], prefs])
    page.reload()
    page.locator('button[data-act="lists-toggle"]').click()
    page.get_by_role('menuitem', name='Delete this list').click()
    page.locator('button[data-act="list-delete-yes"]').click()
    page.wait_for_function('JSON.parse(sessionStorage.getItem("prefs")).list === "default"')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == []
    assert page.evaluate('fixture.calls.filter(([kind]) => kind === "todo.deleteList").length') == 1
    page.locator('.toast-undo').click()
    page.wait_for_function('JSON.parse(sessionStorage.getItem("prefs")).lists.some(list=>list.id==="work")')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [todo]
    print('PASS: 一个 worker 请求删除列表及待办，撤销同时恢复记录和列表入口。')

    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate('([rows, settings]) => { sessionStorage.setItem("todos", JSON.stringify(rows)); sessionStorage.setItem("prefs", JSON.stringify(settings)); }', [[todo], prefs])
    page.reload()
    page.evaluate('fixture.writeError = "Storage unavailable"')
    page.locator('button[data-act="lists-toggle"]').click()
    page.get_by_role('menuitem', name='Delete this list').click()
    page.locator('button[data-act="list-delete-yes"]').click()
    expect(page.get_by_text('Storage unavailable', exact=False)).to_be_visible()
    assert page.evaluate('JSON.parse(sessionStorage.getItem("prefs")).list') == 'work'
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [todo]
    page.evaluate('fixture.writeError = null')
    print('PASS: 列表删除失败时保留列表入口和待办。')

    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate('([rows, settings]) => { sessionStorage.setItem("todos", JSON.stringify(rows)); sessionStorage.setItem("prefs", JSON.stringify(settings)); }', [[todo], prefs])
    page.reload()
    page.evaluate('''() => { fixture.writeGate = new Promise(resolve => { fixture.releaseWrite = resolve }) }''')
    page.locator('button[data-act="lists-toggle"]').click()
    page.get_by_role('menuitem', name='Delete this list').click()
    page.locator('button[data-act="list-delete-yes"]').click()
    page.wait_for_function('fixture.pending === 1')
    added = {**todo, 'id': 'added', 'text': 'Added while deleting'}
    page.evaluate('async rows => { await orca.storage.set("todos", rows); fixture.releaseWrite(); }', [todo, added])
    expect(page.get_by_text('No to-dos were deleted.', exact=False)).to_be_visible()
    assert page.evaluate('JSON.parse(sessionStorage.getItem("prefs")).list') == 'work'
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [todo, added]
    print('PASS: 删除确认后的新增待办导致整次删除被拒绝，保留全部记录。')

    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate('([rows, settings]) => { sessionStorage.setItem("todos", JSON.stringify(rows)); sessionStorage.setItem("prefs", JSON.stringify(settings)); }', [[todo], prefs])
    page.reload()
    page.evaluate('fixture.failStorageKey = "prefs"')
    page.locator('button[data-act="lists-toggle"]').click()
    page.get_by_role('menuitem', name='Delete this list').click()
    page.locator('button[data-act="list-delete-yes"]').click()
    expect(page.get_by_text('Storage unavailable', exact=False)).to_be_visible()
    assert page.evaluate('JSON.parse(sessionStorage.getItem("prefs")).list') == 'work'
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [todo]
    page.evaluate('fixture.failStorageKey = null')
    print('PASS: 列表偏好写入失败时待办和列表都不变。')


def check_list_preferences(page):
    page.goto(ORIGIN + '/panel/index.html')
    page.locator('button[data-act="lists-toggle"]').click()
    page.get_by_role('menuitem', name='New list', exact=True).click()
    title = page.locator('input[data-input="title"]')
    title.fill('Review work')
    title.press('Enter')
    page.wait_for_function('JSON.parse(sessionStorage.getItem("prefs"))?.lists.some(list=>list.title==="Review work")')
    page.reload()
    expect(page.get_by_role('button', name='Rename the list, now "Review work"', exact=True)).to_be_visible()
    page.get_by_role('button', name='Rename the list, now "Review work"', exact=True).click()
    page.locator('input[data-input="title"]').fill('Wrong target')
    page.evaluate('''async () => {
      const prefs = JSON.parse(sessionStorage.getItem('prefs'));
      await orca.storage.set('prefs', {...prefs,list:'default',lists:prefs.lists.filter(list=>list.id==='default')});
    }''')
    page.locator('input[data-input="title"]').press('Enter')
    expect(page.get_by_role('status')).to_contain_text('changed elsewhere.')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("prefs")).lists[0].title') == 'Inbox'
    assert page.evaluate('fixture.calls.some(([kind])=>kind==="todo.deleteList")') is False
    print('PASS: 新建并立即重命名的列表通过 worker 串行保存，刷新后仍选中正确列表。')


def check_agent_receipt(page):
    todo = {'id': 'agent-task', 'text': 'Check receipt', 'done': False, 'createdAt': 1}
    for mode in ['delayed', 'failed', 'unknown']:
        page.goto(ORIGIN + '/panel/index.html')
        page.evaluate('rows => { sessionStorage.setItem("todos", JSON.stringify(rows)); sessionStorage.removeItem("launches"); }', [todo])
        page.reload()
        page.evaluate('''mode => {
          fixture.launchReply = mode === 'delayed' ? {state:'launched',message:'Launch receipt recorded.'} : {state:mode,message:mode==='unknown'?'Launch outcome unknown. No automatic retry.':'Launch refused before starting.'};
          if(mode === 'delayed') fixture.launchGate = new Promise(resolve=>fixture.releaseLaunch=resolve);
        }''', mode)
        page.get_by_role('button', name='New Agent conversation for "Check receipt"', exact=True).click()
        expect(page.get_by_role('button', name='Review launch', exact=True)).to_be_disabled()
        pick_value(page, 'launch-project', '["ssh:build","p1"]')
        pick_value(page, 'launch-workspace', '["ssh:build","p1","w"]')
        page.get_by_role('button', name='Review launch', exact=True).click()
        expect(page.get_by_text('Review the actual prompt below. Session form follows Orca settings.', exact=True)).to_be_visible()
        expect(page.locator('.actual-prompt')).to_have_text('Configured prefix\n\nCheck receipt')
        assert not page.evaluate('fixture.calls.some(([kind])=>kind==="launch.submit")')
        page.get_by_role('button', name='Start new session', exact=True).click()
        if mode == 'delayed':
            expect(page.get_by_role('button', name='Starting…', exact=True)).to_be_disabled()
            expect(page.get_by_text('Launch receipt recorded.', exact=True)).to_have_count(0)
            page.evaluate('fixture.releaseLaunch()')
            expect(page.get_by_text('Launch receipt recorded.', exact=True)).to_be_visible()
            expect(page.get_by_text('Chat session: actual-chat', exact=True)).to_be_visible()
        elif mode == 'unknown':
            expect(page.get_by_text('Launch outcome unknown. No automatic retry.', exact=True)).to_be_visible()
        else:
            expect(page.locator('dialog').get_by_text('Launch refused before starting.', exact=True)).to_be_visible()
        assert page.evaluate('fixture.calls.filter(([kind])=>kind==="launch.submit").length') == 1
        assert not page.evaluate('fixture.calls.some(([kind])=>["agents.list","agent.launch","agent.send","todo.link"].includes(kind))')
        if mode == 'unknown':
            page.reload()
            page.get_by_role('button', name='New Agent conversation for "Check receipt"', exact=True).click()
            expect(page.get_by_text('Launch outcome unknown. No automatic retry.', exact=True)).to_be_visible()
            expect(page.get_by_role('button', name='Start new session', exact=True)).to_have_count(0)
            assert not page.evaluate('fixture.calls.some(([kind])=>kind==="launch.submit")')
            page.get_by_role('button', name='Check recorded outcome', exact=True).click()
            expect(page.get_by_text('Launch outcome unknown. No automatic retry.', exact=True)).to_be_visible()
            assert page.evaluate('fixture.calls.filter(([kind])=>kind==="launch.submit").map(([,value])=>value)') == [{'id': 'preview-operation'}]
    print('PASS: 新对话先明确选择目标并预览真实提示词；确认期间禁用重复点击，回执区分聊天、拒绝和未知，重载不重发。')
    page.evaluate('async () => { const rows=await orca.storage.get("launches"); rows[0].operationId="1795096800000-0123456789abcdef0123456789abcdef"; rows[0].canRecover=true; await orca.storage.set("launches",rows); }')
    page.reload()
    page.get_by_role('button', name='New Agent conversation for "Check receipt"', exact=True).click()
    expect(page.get_by_role('button', name='Recover original launch', exact=True)).to_be_enabled()
    assert not page.evaluate('fixture.calls.some(([kind])=>kind==="launch.recover")')
    page.get_by_role('button', name='Recover original launch', exact=True).click()
    expect(page.get_by_text('Original operation still unknown. No fresh launch.', exact=True)).to_be_visible()
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="launch.recover").map(([,value])=>value)') == [{'id': 'preview-operation'}]
    assert not page.evaluate('fixture.calls.some(([kind])=>kind==="launch.submit")')
    print('PASS: 原生恢复仅在存在可信操作回执时显示，必须显式点击，发送原操作引用且不降级成新启动。')


def check_panel_import(page):
    page.goto(ORIGIN + '/panel/index.html')
    existing = {'id': 'same', 'text': 'Keep original', 'done': False, 'createdAt': 1}
    historical = {'id': 'imported', 'text': 'Imported history', 'done': True, 'createdAt': 2, 'doneAt': 3, 'completedBy': 'review', 'list': 'work'}
    backup = {'format': 'taskharbor', 'version': 1, 'lists': [{'id': 'work', 'title': 'Work'}], 'todos': [{**existing, 'text': 'Do not replace'}, historical]}
    page.evaluate('rows => sessionStorage.setItem("todos", JSON.stringify(rows))', [existing])
    page.reload()
    page.locator('#import-file').set_input_files({'name': 'backup.json', 'mimeType': 'application/json', 'buffer': json.dumps(backup).encode('utf-8')})
    expect(page.locator('.toast .grow')).to_have_text('Imported 1 to-do.')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [existing, historical]
    assert page.evaluate('JSON.parse(sessionStorage.getItem("prefs")).lists.filter(list => list.id === "work").length') == 1
    calls = page.evaluate('fixture.calls.filter(([kind]) => kind === "todo.import")')
    assert len(calls) == 1 and set(calls[0][1]) == {'source'}, calls
    page.locator('.toast-undo').click()
    page.wait_for_function('fixture.pending === 0')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [existing]
    print('PASS: JSON 通过 worker 导入且不覆盖同 ID 待办，可用 token 撤销新增待办。')


def check_target_attention(page):
    page.goto(ORIGIN + '/panel/index.html')
    binding = {'kind': 'workspace', 'hostId': 'ssh:build', 'projectId': 'removed-project', 'projectName': 'Previous project', 'workspaceId': 'gone', 'workspaceName': 'Old worktree'}
    removed = {'id': 'archived', 'text': 'Archived affected task', 'done': True, 'createdAt': 1, 'doneAt': 3, 'archivedAt': 4, 'list': 'history',
               'removedTarget': {'binding': binding, 'path': '/old/worktree', 'at': 5, 'status': 'pending'}}
    unknown = {'id': 'unknown', 'text': 'Unverified target', 'done': False, 'createdAt': 1, 'binding': binding}
    page.evaluate('rows => { sessionStorage.setItem("todos",JSON.stringify(rows)); sessionStorage.setItem("prefs",JSON.stringify({list:"default",lists:[{id:"default",title:"Inbox"},{id:"history",title:"History"}]})); }', [removed, unknown])
    page.reload()
    center = page.get_by_role('region', name='Targets needing attention')
    center.get_by_role('button', name='Targets need attention (2)', exact=True).click()
    expect(center.get_by_text('History · Archived', exact=True)).to_be_visible()
    expect(center.get_by_text('/old/worktree', exact=True)).to_be_visible()
    expect(center.locator('[data-act="target-delete"][data-id="unknown"]')).to_have_count(0)
    center.locator('[data-act="target-keep"][data-id="archived"]').click()
    expect(page.locator('.toast .grow')).to_have_text('Kept "Archived affected task" without a binding.')
    expect(center.get_by_role('button', name='Targets need attention (1)', exact=True)).to_be_visible()
    page.locator('.toast-undo').click()
    expect(center.get_by_role('button', name='Targets need attention (2)', exact=True)).to_be_visible()
    print('PASS: 目标处理入口覆盖其他列表的归档记录；保留可撤销，未核实目标不提供清理动作。')

    center.locator('[data-act="target-edit"][data-id="archived"]').click()
    pick_project(page, 'edit', 'web · local')
    pick_workspace(page, 'edit', 'local fix')
    saved_after(page, page.get_by_role('button', name='Save', exact=True))
    updated = page.evaluate('JSON.parse(sessionStorage.getItem("todos")).find(todo=>todo.id==="archived")')
    assert updated['binding']['hostId'] == 'local' and updated['archivedAt'] == 4 and updated['doneAt'] == 3
    assert updated['removedTarget'] == removed['removedTarget']
    print('PASS: 可从目标入口重绑归档待办，保留原完成、归档与移除来源。')

    page.evaluate('rows => orca.storage.set("todos",rows)', [removed, unknown])
    center.get_by_role('button', name='Targets need attention (2)', exact=True).click()
    center.locator('[data-act="target-delete"][data-id="archived"]').click()
    page.evaluate('async () => { const rows=await orca.storage.get("todos"); rows[0].text="Changed after confirmation"; await orca.storage.set("todos",rows); }')
    page.get_by_role('button', name='Delete confirmed to-dos', exact=True).click()
    expect(page.get_by_text('Nothing was deleted.', exact=False)).to_be_visible()
    assert len(page.evaluate('JSON.parse(sessionStorage.getItem("todos"))')) == 2
    center.locator('[data-act="target-delete"][data-id="archived"]').click()
    page.get_by_role('button', name='Delete confirmed to-dos', exact=True).click()
    expect(page.locator('.toast .grow')).to_have_text('Deleted 1 affected to-dos.')
    page.locator('.toast-undo').click()
    expect(center.get_by_role('button', name='Targets need attention (2)', exact=True)).to_be_visible()
    restored = page.evaluate('JSON.parse(sessionStorage.getItem("todos")).find(todo=>todo.id==="archived")')
    assert restored['text'] == 'Changed after confirmation' and restored['removedTarget'] == removed['removedTarget']
    print('PASS: 删除使用确认时快照；并发修改阻止删除，重新确认后可删除并完整撤销。')
    center.get_by_role('button', name='Delete confirmed removals…', exact=True).click()
    confirmation = page.get_by_role('group', name='Confirm removed target cleanup')
    expect(confirmation.get_by_text('History · Archived', exact=True)).to_be_visible()
    expect(confirmation.get_by_text('Changed after confirmation', exact=True)).to_be_visible()
    expect(confirmation.get_by_text('Unverified target', exact=True)).to_have_count(0)
    page.evaluate('async () => { const rows=await orca.storage.get("todos"); rows.find(todo=>todo.id==="archived").text="Changed during batch"; await orca.storage.set("todos",rows); }')
    confirmation.get_by_role('button', name='Delete confirmed to-dos', exact=True).click()
    expect(page.get_by_text('Nothing was deleted.', exact=False)).to_be_visible()
    center.get_by_role('button', name='Delete confirmed removals…', exact=True).click()
    confirmation.get_by_role('button', name='Delete confirmed to-dos', exact=True).click()
    expect(page.locator('.toast .grow')).to_have_text('Deleted 1 affected to-dos.')
    page.locator('.toast-undo').click()
    expect(center.get_by_role('button', name='Targets need attention (2)', exact=True)).to_be_visible()
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos")).find(todo=>todo.id==="archived").text') == 'Changed during batch'
    print('PASS: 一并删除先列出各列表和归档状态，快照变化整批拒绝，成功后可撤销且不影响待核实项。')


def check_activity_backup(page):
    page.goto(ORIGIN + '/panel/index.html')
    todo = {'id': 'history-task', 'text': 'Audit <script> task\n' + 'Task detail. ' * 9000, 'done': False, 'createdAt': 1}
    preserved = [{'id': 'damaged-task', 'text': 42, 'raw': {'keep': '<original>'}}]
    records = [{'id': f'event-{index}', 'todoId': todo['id'], 'at': 1000 + index, 'kind': 'updated', 'actor': 'user', 'title': f'History {index} <tag>', 'list': 'default', 'detail': 'Observed detail. ' * 170} for index in range(55)]
    page.evaluate('data=>{sessionStorage.setItem("todos",JSON.stringify([data.todo,...data.preserved]));sessionStorage.setItem("activity",JSON.stringify(data.records));}', {'todo': todo, 'preserved': preserved, 'records': records})
    page.reload()
    center = page.get_by_role('region', name='Activity history')
    center.get_by_role('button', name='Activity history', exact=True).click()
    expect(center.locator('li')).to_have_count(50)
    expect(center.get_by_text('History 54 <tag>', exact=True)).to_be_visible()
    assert center.locator('tag').count() == 0
    center.get_by_role('button', name='Older activity', exact=True).click()
    expect(center.locator('li')).to_have_count(55)
    expect(center.get_by_role('button', name='Older activity', exact=True)).to_have_count(0)
    page.keyboard.press('Escape')
    page.get_by_role('button', name='Backup', exact=True).click()
    expect(page.get_by_role('button', name='Save prepared backup', exact=True)).to_be_visible(timeout=20000)
    assert not page.evaluate('!!fixture.saved')
    page.get_by_role('button', name='Save prepared backup', exact=True).click()
    expect(page.get_by_text('Saved taskharbor-backup.json.', exact=True)).to_be_visible()
    saved = page.evaluate('JSON.parse(fixture.saved.data)')
    assert page.evaluate('new TextEncoder().encode(fixture.saved.data).length') > 240 * 1024
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="backup.read").length') > 1
    assert saved['version'] == 2 and saved['activity'] == records and saved['todos'] == [todo] and saved['launches'] == []
    assert saved['preserved'] == preserved, f'Backup lost preserved records: {saved["preserved"]!r}'
    page.evaluate('sessionStorage.setItem("activity","[]")')
    page.evaluate('sessionStorage.setItem("todos","[]")')
    page.reload()
    page.locator('#import-file').set_input_files({'name': 'full-backup.json', 'mimeType': 'application/json', 'buffer': json.dumps(saved).encode('utf-8')})
    page.wait_for_function('JSON.parse(sessionStorage.getItem("activity")).length===55', timeout=20000)
    expect(page.get_by_text('55 activity record(s)', exact=False)).to_be_visible()
    center.get_by_role('button', name='Activity history', exact=True).click()
    expect(center.locator('li')).to_have_count(50)
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))[0].text') == todo['text']
    restored = page.evaluate('JSON.parse(sessionStorage.getItem("todos")).slice(1)')
    assert restored == preserved, f'Import lost preserved records: {restored!r}'
    assert page.evaluate('fixture.calls.some(([kind,input])=>kind==="todo.import" && input.transferId)')
    print('PASS: 活动分页并转义；超过240 KiB的备份分块往返，每个请求小于64 KiB，独立点击保存，下载保留无法解码原文，恢复历史不改现有正文。')


def check_rescue_backup(page):
    page.goto(ORIGIN + '/panel/index.html')
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    rows = [{'id': 'legacy', 'text': 'Old item\n' + 'Saved text ' * 800, 'done': False, 'createdAt': 1}] * 2
    page.evaluate("row => orca.storage.set('todos', [row])", rows[0])
    button('Backup').click()
    expect(button('Save prepared backup')).to_be_visible()
    expect(button('Save rescue backup')).to_have_count(0)
    button('Cancel').click()
    page.evaluate("rows => orca.storage.set('todos', rows)", rows)
    button('Backup').click()
    expect(button('Save rescue backup')).to_be_focused()
    button('Save rescue backup').click()
    button('Save prepared rescue file').click()
    saved = page.evaluate('fixture.saved')
    assert saved['suggestedName'].startswith('taskharbor-rescue-') and saved['suggestedName'].endswith('.json')
    assert json.loads(saved['data'])['todos'] == rows
    button('Cancel').click()

    def choose_file():
        page.locator('#import-file').set_input_files({
            'name': saved['suggestedName'], 'mimeType': 'application/json', 'buffer': saved['data'].encode('utf-8')
        })

    dialog = page.get_by_role('dialog', name='Restore rescue backup')
    choose_file()
    expect(dialog.get_by_role('alert')).to_contain_text('requires an empty ledger')
    expect(dialog.get_by_role('button', name='Restore backup')).to_have_count(0)
    dialog.get_by_role('button', name='Close').click()
    expect(button('Import')).to_be_focused()
    assert page.evaluate("JSON.parse(sessionStorage.getItem('todos'))") == rows

    page.evaluate("orca.storage.set('todos', [])")
    choose_file()
    expect(dialog).to_contain_text('legacy · 2 occurrences')
    expect(dialog).to_contain_text('2 task records')
    expect(dialog.get_by_role('button', name='Cancel')).to_be_focused()
    page.keyboard.press('Escape')
    expect(dialog).not_to_be_visible()
    expect(button('Import')).to_be_focused()
    assert page.evaluate("JSON.parse(sessionStorage.getItem('todos'))") == []
    assert not page.evaluate("fixture.calls.some(([kind]) => kind==='todo.import')")

    choose_file()
    dialog.get_by_role('button', name='Restore backup').click()
    expect(page.get_by_text('Rescue backup restored.', exact=False)).to_be_visible()
    assert page.evaluate("JSON.parse(sessionStorage.getItem('todos'))") == rows
    assert page.evaluate('''() => {
      const writes=fixture.calls.filter(([kind])=>kind==='todo.import');
      const preview=fixture.calls.filter(([kind])=>kind==='import.preview').at(-1);
      return writes.length===1 && preview[1].transferId===writes[0][1].transferId && writes[0][1].digest==='previewed-rescue-file';
    }''')
    expect(page.locator('[data-act="undo"]')).to_have_count(0)
    print('PASS: 救援文件可见性、独立保存名、分块预览与确认绑定、键盘取消、焦点归还及非空拒绝。')


def check_large_snapshot(page):
    page.goto(ORIGIN + '/panel/index.html')
    rows = [{'id': f'large-{index}', 'text': f'Task {index}\n' + 'body content ' * 1100, 'done': False, 'createdAt': index + 1} for index in range(80)]
    page.evaluate('rows=>sessionStorage.setItem("todos",JSON.stringify(rows))', rows)
    page.reload()
    expect(page.locator('.rows .row')).to_have_count(80, timeout=20000)
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="backup.read").length') > 1
    assert page.evaluate('fixture.calls.some(([kind])=>kind==="transfer.release")')
    page.get_by_role('button', name='New to-do', exact=True).click()
    page.get_by_role('textbox', name='Task title', exact=True).fill('Added after reading large snapshot')
    saved_after(page, page.get_by_role('button', name='Add', exact=True))
    expect(page.locator('.rows .row')).to_have_count(81, timeout=20000)
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))[0].text') == rows[0]['text']
    print('PASS: 大列表经分块快照完整显示，随后新增保留原80条待办，临时快照及时释放。')


def check_chinese_secondary_flows(page):
    page.goto(ORIGIN + '/panel/index.html')
    binding = {'kind': 'workspace', 'hostId': 'local', 'projectId': 'p1', 'projectName': 'web', 'workspaceId': 'w', 'workspaceName': 'local fix'}
    todo = {'id': 'localized', 'text': 'Save <draft>', 'done': False, 'createdAt': 1, 'list': 'work', 'binding': binding}
    prefs = {'language': 'zh-CN', 'list': 'work', 'lists': [{'id': 'default', 'title': 'Inbox'}, {'id': 'work', 'title': 'Work <list>'}]}
    page.evaluate('([todo,prefs])=>{sessionStorage.setItem("todos",JSON.stringify([todo]));sessionStorage.setItem("prefs",JSON.stringify(prefs));}', [todo, prefs])
    page.reload()
    page.get_by_role('button', name='“Save <draft>”的更多操作', exact=True).click()
    page.get_by_role('menuitem', name='删除', exact=True).click()
    expect(page.get_by_text('删除这条任务？', exact=True)).to_be_visible()
    page.get_by_role('button', name='保留', exact=True).click()
    page.get_by_role('button', name='列表管理', exact=True).click()
    page.get_by_role('menuitem', name='删除此列表', exact=True).click()
    expect(page.get_by_text('删除“Work <list>”及其 1 项任务（含已完成和归档）？', exact=True)).to_be_visible()
    assert page.locator('list').count() == 0
    page.get_by_role('button', name='保留', exact=True).click()
    page.locator('[data-act="lists-toggle"]').click()
    page.get_by_role('button', name='为“Save <draft>”新建 Agent 对话', exact=True).click()
    page.get_by_role('button', name='预览启动', exact=True).click()
    expect(page.get_by_text('请核对下方实际提示词，会话形式遵循 Orca 设置。', exact=True)).to_be_visible()
    expect(page.locator('.actual-prompt')).to_contain_text('Save <draft>')
    assert page.locator('draft').count() == 0
    page.get_by_role('button', name='取消', exact=True).click()
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [todo]
    assert not page.evaluate('fixture.calls.some(([kind])=>["todo.change","todo.deleteList","launch.submit"].includes(kind))')
    print('PASS: 中文删除与列表确认可取消，原始名称安全展示；启动说明本地化但实际提示词与目标保持原样。')


def check_chinese_feedback(page):
    page.goto(ORIGIN + '/panel/index.html')
    prefs = {'language': 'zh-CN', 'list': 'default', 'lists': [{'id': 'default', 'title': 'Inbox'}, {'id': 'work', 'title': 'Done {count}'}]}
    page.evaluate('prefs=>sessionStorage.setItem("prefs",JSON.stringify(prefs))', prefs)
    page.reload()
    page.locator('#header').get_by_role('button', name='添加任务', exact=True).click()
    page.get_by_role('textbox', name='任务标题', exact=True).fill('Save title')
    field = page.get_by_role('textbox', name='任务内容', exact=True)
    field.fill('/bu')
    page.get_by_role('option', name='事项条目', exact=True).click()
    expect(field).to_have_value('- ')
    field.fill('Save <draft> {name}')
    page.evaluate('fixture.writeError = "quota <full> {count}"')
    field.press('Control+Enter')
    expect(page.locator('.toast .grow')).to_have_text('无法保存任务：quota <full> {count}')
    expect(field).to_have_value('Save <draft> {name}')
    assert page.locator('full').count() == 0
    # 收起草稿才能操作背景设置，切换后的错误仍用原值安全翻译。
    page.get_by_role('button', name='取消', exact=True).click()
    page.locator('[data-act="settings-toggle"]').click()
    page.locator('[data-act="settings-language"][data-value="en"]').click()
    expect(page.locator('.toast .grow')).to_have_text('Could not save to-dos: quota <full> {count}')
    page.locator('[data-act="settings-toggle"]').click()
    page.locator('[data-act="settings-language"][data-value="zh-CN"]').click()
    expect(page.locator('.toast .grow')).to_have_text('无法保存任务：quota <full> {count}')
    page.locator('[data-act="add-toggle"]').first.click()
    expect(field).to_have_value('Save <draft> {name}')
    page.evaluate('fixture.writeError = null')
    saved_after(page, page.get_by_role('button', name='添加', exact=True))
    expect(page.locator('.rows .row')).to_have_count(1)
    page.locator('.row button[data-act="menu"]').click()
    page.get_by_role('menuitem', name='移至列表…', exact=True).click()
    operation = page.locator('.record-operation')
    expect(operation).to_be_visible()
    pick_value(operation, 'move-destination', 'work')
    operation.get_by_role('button', name='移至列表', exact=True).click()
    page.wait_for_function("JSON.parse(sessionStorage.getItem('todos'))[0].list === 'work'")
    expect(page.locator('.toast .grow')).to_have_text('已将“Save title”移至Done {count}。')
    page.locator('[data-act="undo"]').click()
    expect(page.locator('.rows .row')).to_have_count(1)
    backup = {'format': 'taskharbor', 'version': 1, 'lists': [], 'todos': [
        {'id': 'import-a', 'text': 'Save <import>', 'done': False, 'createdAt': 1},
        {'id': 'import-b', 'text': 'Done', 'done': False, 'createdAt': 2}
    ]}
    page.locator('#import-file').set_input_files({'name': 'backup.json', 'mimeType': 'application/json', 'buffer': json.dumps(backup).encode('utf-8')})
    expect(page.locator('.toast .grow')).to_have_text('已导入 2 项任务。')
    expect(page.locator('.rows .row')).to_have_count(3)
    page.evaluate('''async () => {
        const rows = await orca.storage.get('todos');
        rows.find(todo=>todo.id==='import-a').text='External edit';
        await orca.storage.set('todos',rows);
    }''')
    page.locator('[data-act="undo"]').click()
    expect(page.locator('.toast .grow')).to_have_text('已撤销 2 项适用更改中的 1 项。')
    expect(page.locator('.rows .row')).to_have_count(2)
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos")).find(todo=>todo.id==="import-a").text') == 'External edit'
    page.get_by_role('button', name='Markdown', exact=True).click()
    expect(page.locator('.toast .grow')).to_have_text('已保存 inbox.md。')
    assert 'Save <draft> {name}' in page.evaluate('fixture.saved.data')
    assert page.locator('draft, import').count() == 0
    print('PASS: 中文失败保留草稿并可重试；提示随语言切换，原始错误安全保留；移动、导入、部分撤销和文件保存反馈正确。')


def check_calendar(page, zone):
    page.clock.install(time='2026-03-08T12:00:00Z')
    page.goto(ORIGIN + '/panel/index.html')
    binding = {'kind': 'workspace', 'hostId': 'local', 'projectId': 'p1', 'projectName': 'web', 'workspaceId': 'w', 'workspaceName': 'local fix'}
    base = {'done': False, 'createdAt': 1, 'binding': binding}
    todos = [
        {**base, 'id': 'day', 'text': 'Date only', 'due': '2026-03-08'},
        {**base, 'id': 'early', 'text': 'Before NY midnight', 'deadlineAt': 1772944200000},
        {**base, 'id': 'dst', 'text': 'After NY DST', 'deadlineAt': 1772955000000},
        {**base, 'id': 'undated', 'text': 'Undated task'},
        {**base, 'id': 'remote', 'text': 'Remote task', 'due': '2026-03-08', 'binding': {**binding, 'hostId': 'ssh:build'}},
        {**base, 'id': 'done', 'text': 'Finished task', 'done': True, 'doneAt': 2, 'due': '2026-03-08'},
        {**base, 'id': 'done-other', 'text': 'Finished other day', 'done': True, 'doneAt': 2, 'due': '2026-03-09'},
        {**base, 'id': 'archived', 'text': 'Archived task', 'done': True, 'doneAt': 2, 'archivedAt': 3, 'due': '2026-03-08'},
        {**base, 'id': 'another-list', 'text': 'Another list', 'list': 'elsewhere', 'due': '2026-03-08'}
    ]
    prefs = {'scope': '["local","p1","w"]', 'language': 'en'}
    page.evaluate('([todos,prefs])=>{sessionStorage.setItem("todos",JSON.stringify(todos));sessionStorage.setItem("prefs",JSON.stringify(prefs));}', [todos, prefs])
    page.reload()
    # The calendar is a drawer off the tasks nav now, not a primary tab.
    page.locator('[data-act="calendar-toggle"]').click()
    day = lambda value: page.locator(f'[data-calendar-day="{value}"]')
    expected = 2 if zone == 'America/New_York' else 3
    expect(page.locator('.calendar-agenda .row')).to_have_count(expected)
    expect(day('2026-03-08')).to_have_attribute('aria-label', f'Sunday, March 8, 2026 · {expected} tasks')
    if zone == 'America/New_York':
        day('2026-03-07').click()
        expect(page.locator('.calendar-agenda .row')).to_have_count(1)
        expect(page.locator('.calendar-agenda')).to_contain_text('Before NY midnight')
    day('2026-03-01').click()
    day('2026-03-01').press('ArrowLeft')
    expect(day('2026-02-28')).to_be_focused()
    day('2026-02-28').press('PageUp')
    expect(day('2026-01-28')).to_be_focused()
    day('2026-01-28').press('PageDown')
    day('2026-02-28').press('Home')
    expect(day('2026-02-23')).to_be_focused()
    day('2026-02-23').press('End')
    expect(day('2026-03-01')).to_be_focused()
    expect(page.locator('[data-calendar-day][tabindex="0"]')).to_have_count(1)
    page.get_by_role('button', name='Today', exact=True).click()
    expect(day('2026-03-08')).to_have_attribute('aria-pressed', 'true')
    page.get_by_role('button', name='Next month', exact=True).click()
    expect(page.locator('.calendar-toolbar h2')).to_have_text('April 2026')
    page.get_by_role('button', name='Previous month', exact=True).click()
    expect(page.locator('.calendar-toolbar h2')).to_have_text('March 2026')
    page.locator('[data-act="pick-scope-toggle"]').click()
    page.locator('.picker-popover [data-act="pick-scope"][data-value=\'["ssh:build","p1","w"]\']').click()
    expect(page.locator('.calendar-agenda .row')).to_have_count(1)
    expect(page.locator('.calendar-agenda')).to_contain_text('Remote task')
    page.locator('[data-act="calendar-undated"]').click()
    expect(page.locator('.calendar-agenda .row')).to_have_count(0)
    page.locator('[data-act="pick-scope-toggle"]').click()
    page.locator('.picker-popover [data-act="pick-scope"][data-value=\'["local","p1","w"]\']').click()
    expect(page.locator('.calendar-agenda .row')).to_have_count(1)
    expect(page.locator('.calendar-agenda')).to_contain_text('Undated task')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == todos
    page.locator('[data-act="settings-toggle"]').click()
    page.locator('[data-act="settings-language"][data-value="zh-CN"]').click()
    expect(page.locator('.calendar-toolbar h2')).to_have_text('2026年3月')
    expect(page.get_by_role('button', name='添加无期限任务', exact=True)).to_be_visible()
    page.locator('[data-act="settings-toggle"]').click()
    page.locator('[data-act="settings-language"][data-value="en"]').click()
    if zone == 'Asia/Tokyo':
        print('PASS: 日历东京落日与纽约不同，仅日期不偏移；中文月份、跨月键盘、工作区与无期限筛选正确。')
        return
    day('2026-03-09').click()
    page.get_by_role('button', name='Add on this date', exact=True).click()
    field = page.get_by_role('textbox', name='Task title', exact=True)
    expect(page.get_by_label('Due time', exact=True)).to_have_value('2026-03-09')
    field.fill('Calendar <draft>')
    pick_project(page, 'add', 'web · local')
    pick_workspace(page, 'add', 'local fix')
    page.evaluate('fixture.writeError = "Calendar storage unavailable"')
    field.press('Control+Enter')
    expect(page.locator('.toast')).to_contain_text('Calendar storage unavailable')
    page.get_by_role('button', name='Dismiss', exact=True).click()
    page.get_by_role('button', name='Cancel', exact=True).click()
    page.get_by_role('button', name='Tasks', exact=True).click()
    page.locator('#header [data-act="add-toggle"]').click()
    expect(field).to_have_value('Calendar <draft>')
    page.get_by_role('button', name='Cancel', exact=True).click()
    page.locator('[data-act="calendar-toggle"]').click()
    day('2026-03-10').click()
    page.locator('[data-act="calendar-add"]').click()
    expect(page.get_by_label('Due time', exact=True)).to_have_value('2026-03-09')
    page.evaluate('fixture.writeError = null')
    saved_after(page, page.get_by_role('button', name='Add', exact=True))
    expect(page.locator('[data-act="calendar-add"]')).to_have_text('Add on this date')
    expect(page.locator('#header [data-act="add-toggle"]')).to_have_attribute('aria-label', 'New to-do')
    day('2026-03-09').click()
    expect(page.locator('.calendar-agenda .row')).to_have_count(1)
    page.get_by_role('button', name='Edit', exact=True).click()
    editor = page.get_by_role('textbox', name='Task title', exact=True)
    editor.fill('Calendar edited')
    # Staying in the drawer, change the due day and save; the agenda follows the new date.
    page.get_by_label('Due time', exact=True).fill('2026-03-10')
    saved_after(page, page.get_by_role('button', name='Save', exact=True))
    expect(page.locator('.calendar-agenda .row')).to_have_count(1)
    stored = page.evaluate('JSON.parse(sessionStorage.getItem("todos"))')
    assert stored[:-1] == todos
    assert stored[-1]['due'] == '2026-03-10' and stored[-1]['binding'] == binding
    page.locator('[data-act="tab"][data-value="done"]').click()
    expect(page.locator('.status-tab[data-value="done"]')).to_have_attribute('aria-pressed', 'true')
    day('2026-03-08').click()
    expect(page.locator('.calendar-agenda .row')).to_have_count(1)
    page.get_by_role('button', name='Archive done', exact=True).click()
    page.wait_for_function('JSON.parse(sessionStorage.getItem("todos")).find(todo=>todo.id==="done").archivedAt !== undefined')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos")).find(todo=>todo.id==="done-other").archivedAt') is None
    expect(page.locator('.calendar-agenda .row')).to_have_count(0)
    page.locator('[data-act="undo"]').click()
    expect(page.locator('.calendar-agenda .row')).to_have_count(1)
    assert not page.evaluate('fixture.calls.some(([kind])=>kind==="launch.submit")')
    print('PASS: 日历纽约跨DST落日正确；日期预填、失败重试、跨视图保留草稿与改期成功；批量归档仅所选日期并可撤销。')


def check_review(page):
    page.clock.install(time='2026-03-08T12:00:00Z')
    page.goto(ORIGIN + '/panel/index.html')
    period = page.evaluate('async()=>{const {reviewPeriod}=await import("/src/core/review.ts");return reviewPeriod("2026-03-08","day")}')
    assert period['to'] - period['from'] == 23 * 60 * 60 * 1000
    autumn = page.evaluate('async()=>{const {reviewPeriod}=await import("/src/core/review.ts");return reviewPeriod("2026-11-01","day")}')
    assert autumn['to'] - autumn['from'] == 25 * 60 * 60 * 1000
    binding = {'kind': 'workspace', 'hostId': 'local', 'projectId': 'p1', 'projectName': 'web', 'workspaceId': 'w', 'workspaceName': 'local fix'}
    events = [{'id': f'source-{index}', 'todoId': f'gone-{index}', 'kind': 'created', 'actor': 'user', 'at': period['from'] + index, 'title': f'Task {index} ' + 'x' * 4200, 'list': 'default', 'binding': binding} for index in range(130)]
    base = {'todoId': 'deleted', 'actor': 'user', 'at': period['from'] + 500, 'title': 'Deleted <task>', 'list': 'default', 'binding': binding}
    events += [{**base, 'id': 'completed-1', 'kind': 'completed'}, {**base, 'id': 'reopened', 'kind': 'reopened'}, {**base, 'id': 'completed-2', 'kind': 'completed'},
               {**base, 'id': 'review', 'kind': 'review_decided', 'detail': 'accepted'}, {**base, 'id': 'agent', 'kind': 'agent_state', 'actor': 'agent', 'detail': 'done · success'},
               {**base, 'id': 'remote', 'kind': 'completed', 'binding': {**binding, 'hostId': 'ssh:build'}},
               {**base, 'id': 'past', 'kind': 'completed', 'at': period['from'] - 1}, {**base, 'id': 'future', 'kind': 'completed', 'at': period['to']},
               {**base, 'id': 'other-list', 'kind': 'completed', 'list': 'other'}]
    todos = [{'id': 'overdue', 'text': 'Currently overdue', 'due': '2026-03-07', 'done': False, 'createdAt': 1, 'binding': binding},
             {'id': 'unrecorded', 'text': 'Done without recorded event', 'done': True, 'doneAt': period['from'], 'createdAt': 1}]
    prefs = {'language': 'zh-CN', 'scope': '["local","p1","w"]', 'view': 'done', 'tags': ['hidden']}
    page.evaluate('([events,todos,prefs])=>{sessionStorage.setItem("activity",JSON.stringify(events));sessionStorage.setItem("todos",JSON.stringify(todos));sessionStorage.setItem("prefs",JSON.stringify(prefs));}', [events,todos,prefs])
    page.reload()
    page.get_by_role('button', name='回顾', exact=True).click()
    pick_value(page, 'review-mode', 'day')
    expect(page.locator('[data-act="review-metric"][data-value="created"] strong')).to_have_text('130', timeout=15000)
    source = page.locator('.review-sources details').first
    source.evaluate('details=>{details.open=true;window.reviewSource=details}')
    page.clock.fast_forward(61000)
    assert source.evaluate('details=>details===window.reviewSource && details.open && details.isConnected'), '无关时钟刷新须保留来源展开与DOM身份'
    expect(page.locator('[data-act="review-metric"][data-value="completed"] strong')).to_have_text('2')
    expect(page.locator('[data-act="review-metric"][data-value="completed"] small')).to_have_text('1 项去重任务')
    expect(page.locator('[data-act="review-metric"][data-value="review"] strong')).to_have_text('1')
    expect(page.locator('[data-act="review-metric"][data-value="agent"] strong')).to_have_text('1')
    expect(page.locator('[data-act="review-metric"][data-value="overdue"] strong')).to_have_text('1')
    expect(page.locator('.review-notice')).to_contain_text('历史可能不完整')
    assert page.locator('[data-act="filter-toggle"]').count() == 0
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="backup.read").length') > 1
    page.locator('[data-act="review-metric"][data-value="completed"]').click()
    expect(page.locator('.review-sources li')).to_have_count(2)
    page.locator('.review-sources summary').first.click()
    expect(page.locator('.review-sources')).to_contain_text('completed-1')
    assert page.locator('task').count() == 0
    page.get_by_role('button', name='导出报表 JSON', exact=True).click()
    page.wait_for_function('fixture.saved?.mimeType==="application/json"')
    exported = page.evaluate('JSON.parse(fixture.saved.data)')
    assert exported['period']['from'] == period['from'] and exported['period']['to'] == period['to']
    assert exported['timezone'] == 'America/New_York'
    assert exported['metrics']['completed'] == {'events': 2, 'tasks': 1}
    assert len(exported['activity']) == 135 and exported['historyComplete'] is False
    page.get_by_role('button', name='导出 Markdown', exact=True).click()
    page.wait_for_function('fixture.saved?.mimeType==="text/markdown"')
    markdown = page.evaluate('fixture.saved.data')
    assert '历史可能不完整' in markdown and 'completed-2' in markdown and '<task>' not in markdown
    assert 'America/New_York' in markdown and '2026-03-09' in markdown
    page.locator('[data-act="pick-scope-toggle"]').click()
    page.locator('.picker-popover [data-act="pick-scope"][data-value=\'["ssh:build","p1","w"]\']').click()
    expect(page.locator('[data-act="review-metric"][data-value="completed"] strong')).to_have_text('1')
    page.locator('[data-act="pick-scope-toggle"]').click()
    page.locator('.picker-popover [data-act="pick-scope"][data-value=\'["local","p1","w"]\']').click()
    if page.locator('[data-act="toast-close"]').count():
        page.locator('[data-act="toast-close"]').click()
    page.evaluate('fixture.reviewError="Disk <offline>"')
    pick_value(page, 'review-mode', 'week')
    expect(page.get_by_role('alert')).to_contain_text('无法读取回顾：Disk <offline>')
    expect(page.locator('[data-act="review-export"][data-value="json"]')).to_be_disabled()
    assert page.locator('.review-metric').count() == 0
    page.evaluate('fixture.reviewError=null')
    page.locator('[data-act="review-refresh"]').click()
    expect(page.locator('.review-metrics')).to_be_visible(timeout=15000)
    page.evaluate('()=>{fixture.reviewGate=new Promise(resolve=>fixture.releaseReview=resolve)}')
    pick_value(page, 'review-mode', 'day')
    expect(page.locator('[data-act="review-export"][data-value="json"]')).to_be_disabled()
    page.evaluate('fixture.reviewGate=null')
    page.get_by_label('参考日期', exact=True).fill('2026-03-10')
    expect(page.locator('.review-heading h2')).to_contain_text('2026-03-10')
    expect(page.locator('[data-act="review-metric"][data-value="all"] strong')).to_have_text('0')
    page.evaluate('fixture.releaseReview()')
    page.wait_for_timeout(300)
    expect(page.locator('.review-heading h2')).to_contain_text('2026-03-10')
    expect(page.locator('[data-act="review-metric"][data-value="all"] strong')).to_have_text('0')
    pick_value(page, 'review-mode', 'week')
    page.get_by_label('参考日期', exact=True).fill('2026-01-01')
    expect(page.locator('.review-heading h2')).to_have_text('周报 · 2025-12-29 — 2026-01-05')
    page.get_by_label('参考日期', exact=True).fill('2026-01-08')
    expect(page.locator('.review-heading h2')).to_have_text('周报 · 2026-01-05 — 2026-01-12')
    expect(page.get_by_label('参考日期', exact=True)).to_be_focused()
    page.get_by_label('参考日期', exact=True).fill('2026-01-01')
    expect(page.locator('.review-heading h2')).to_have_text('周报 · 2025-12-29 — 2026-01-05')
    page.get_by_label('参考日期', exact=True).fill('2026-03-08')
    expect(page.locator('.review-heading h2')).to_have_text('周报 · 2026-03-02 — 2026-03-09', timeout=15000)
    page.locator('[data-act="settings-toggle"]').click()
    page.locator('[data-act="settings-language"][data-value="en"]').click()
    expect(page.locator('.review-heading h2')).to_have_text('Weekly review · 2026-03-02 — 2026-03-09')
    page.get_by_role('button', name='Export report JSON', exact=True).click()
    page.wait_for_function('JSON.parse(fixture.saved.data).period.mode==="week"')
    weekly = page.evaluate('JSON.parse(fixture.saved.data)')
    assert weekly['metrics']['completed'] == {'events': 3, 'tasks': 1}
    assert weekly['period']['to'] - weekly['period']['from'] == 167 * 60 * 60 * 1000
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == todos
    assert page.evaluate('JSON.parse(sessionStorage.getItem("activity"))') == events
    assert not page.evaluate('fixture.calls.some(([kind])=>["launch.submit","todo.change"].includes(kind))')
    print('PASS: 日报完整读取超过100条及大快照，23/25小时日正确；统计与JSON/Markdown一致，来源可查，失败和过期响应不伪造结果。')


def check_edit_navigation(page):
    page.goto(ORIGIN + '/panel/index.html')
    todos = [{'id': 'edit-me', 'text': 'Saved body', 'done': False, 'createdAt': 1},
             {'id': 'other', 'text': 'Another task', 'done': False, 'createdAt': 2}]
    prefs = {'lists': [{'id': 'default', 'title': 'Inbox'}, {'id': 'work', 'title': 'Work'}]}
    page.evaluate('([todos,prefs])=>{sessionStorage.setItem("todos",JSON.stringify(todos));sessionStorage.setItem("prefs",JSON.stringify(prefs))}', [todos, prefs])
    page.reload()
    page.locator('[data-act="edit"][data-id="edit-me"]').click()
    editor = page.get_by_role('textbox', name='Task title', exact=True)
    editor.fill('Unsaved edits survive navigation')
    # 原生模态期间背景不可操作，不用 force click 或程序化点击绕过遮罩。
    background = [
        page.locator('[data-act="pick-scope-toggle"]'),
        page.get_by_role('button', name='Calendar', exact=True),
        page.get_by_role('button', name='Review', exact=True),
        page.locator('[data-act="edit"][data-id="other"]'),
        page.locator('[data-act="menu"][data-id="other"]'),
        page.get_by_role('button', name='Mark done "Another task"', exact=True)
    ]
    for target in background:
        try:
            target.click(timeout=250)
        except PlaywrightTimeoutError:
            pass
        else:
            raise AssertionError('模态期间不应点击到背景动作')
        expect(editor).to_have_value('Unsaved edits survive navigation')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == todos
    assert not page.evaluate('fixture.calls.some(([kind])=>["todo.change","todo.complete","launch.submit"].includes(kind))')

    # 外部偏好通知仍可能改变范围、状态与列表，草稿不能随列表重绘丢失。
    for patch in [{'scope': 'unbound'}, {'view': 'done'}, {'view': 'open'}, {'list': 'work'}, {'list': 'default'}]:
        page.evaluate('''async patch => {
            const prefs = await orca.storage.get('prefs');
            await orca.storage.set('prefs', {...prefs,...patch});
        }''', patch)
        if 'view' in patch:
            expect(page.locator(f'.status-tab[data-value="{patch["view"]}"]')).to_have_attribute('aria-pressed', 'true')
        if 'list' in patch:
            title = 'Work' if patch['list'] == 'work' else 'Inbox'
            expect(page.locator('[data-act="title-edit"]')).to_have_attribute('aria-label', f'Rename the list, now "{title}"')
        expect(editor).to_have_value('Unsaved edits survive navigation')
    completed = {**todos[1], 'done': True, 'doneAt': 100, 'completedBy': 'manual'}
    page.evaluate('rows=>orca.storage.set("todos",rows)', [todos[0], completed])
    expect(editor).to_have_value('Unsaved edits survive navigation')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))[0].text') == 'Saved body'
    page.evaluate('''async () => {
        const prefs = await orca.storage.get('prefs');
        await orca.storage.set('prefs', {...prefs,lists:[...prefs.lists,{id:'fresh',title:'Fresh list'}],list:'fresh'});
    }''')
    expect(page.locator('[data-act="title-edit"]')).to_have_attribute('aria-label', 'Rename the list, now "Fresh list"')
    expect(editor).to_have_value('Unsaved edits survive navigation')
    saved_after(page, page.get_by_role('button', name='Save', exact=True))
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))[1]') == completed
    saved = page.evaluate('JSON.parse(sessionStorage.getItem("todos"))[0]')
    assert saved['text'] == 'Unsaved edits survive navigation'
    assert saved.get('list', 'default') == 'default'
    page.get_by_role('button', name='Lists', exact=True).click()
    page.locator('[data-act="list-pick"][data-value="default"]').click()
    page.locator('[data-act="edit"][data-id="edit-me"]').click()
    editor.fill('Cancel only this revision')
    page.get_by_role('button', name='Cancel', exact=True).click()
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))[0].text') == saved['text']
    page.locator('[data-act="edit"][data-id="edit-me"]').click()
    editor.fill('Escape only this revision')
    editor.press('Escape')
    expect(editor).to_have_count(0)
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))[0].text') == saved['text']
    print('PASS: 编辑模态阻隔背景动作；外部范围/状态/列表与其他任务更新不丢草稿，保存只改原任务，取消和Escape仍可用。')


def check_scope_language(page, system_locale):
    page.clock.install(time='2026-11-20T12:00:00Z')
    page.goto(ORIGIN + '/panel/index.html')
    binding = {'kind': 'project', 'hostId': 'local', 'projectId': 'missing', 'projectName': 'Save <name>'}
    todo = {'id': 'old', 'text': 'Done', 'done': False, 'createdAt': 1767355200000, 'binding': binding}
    prefs = {'language': 'zh-CN', 'scope': 'only:["local","missing"]'}
    page.evaluate('([todo,prefs])=>{sessionStorage.setItem("todos",JSON.stringify([todo]));sessionStorage.setItem("prefs",JSON.stringify(prefs))}', [todo,prefs])
    page.reload()
    trigger = page.locator('[data-act="pick-scope-toggle"]')
    expected_zh = 'Save <name> · local · 未选择工作区'
    expected_en = 'Save <name> · local · No workspace selected'
    expect(trigger).to_have_text(expected_zh)
    page.locator('[data-act="pick-scope-toggle"]').click()
    expect(page.locator('.picker-popover')).to_contain_text('Save <name> · local · missing (未列出)')
    page.locator('.picker-popover [data-act="pick-scope"][aria-checked="true"]').click()
    expect(page.locator('.group-heading h3')).to_have_text(expected_zh)
    dates = page.evaluate('(at)=>({zh:new Date(at).toLocaleDateString("zh-CN"),en:new Date(at).toLocaleDateString("en")})', todo['createdAt'])
    expect(page.locator('.row .task-audit > span').first).to_have_text(dates['zh'])
    page.get_by_role('button', name='编辑', exact=True).click()
    expect(page.get_by_role('button', name='优先级: 无优先级', exact=True)).to_have_text('无优先级')
    page.get_by_role('button', name='取消', exact=True).click()
    page.locator('[data-act="settings-toggle"]').click()
    page.locator('[data-act="settings-language"][data-value="en"]').click()
    expect(trigger).to_have_text(expected_en)
    expect(page.locator('.row .task-audit > span').first).to_have_text(dates['en'])
    page.locator('[data-act="settings-toggle"]').click()
    page.locator('[data-act="settings-language"][data-value="auto"]').click()
    chinese = system_locale.startswith('zh')
    selected_label = expected_zh if chinese else expected_en
    expect(trigger).to_have_text(selected_label)
    expect(page.locator('.row .task-audit > span').first).to_have_text(dates['zh'] if chinese else dates['en'])
    page.locator('[data-act="calendar-toggle"]').click()
    page.locator('[data-act="calendar-undated"]').click()
    expect(page.locator('.calendar-agenda .row .task-audit > span').first).to_have_text(dates['zh'] if chinese else dates['en'])
    expect(trigger).to_have_text(selected_label)
    page.locator('[data-act="screen"][data-value="review"]').click()
    expect(page.locator('.review-metrics')).to_be_visible()
    expect(page.locator('[data-act="pick-scope-toggle"]')).to_have_text(selected_label)
    page.locator('[data-act="review-export"][data-value="json"]').click()
    page.wait_for_function('fixture.saved?.mimeType==="application/json"')
    exported = page.evaluate('JSON.parse(fixture.saved.data)')
    assert exported['scope'] == {'id': prefs['scope'], 'label': selected_label}
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [todo]
    assert not page.evaluate('fixture.calls.some(([kind])=>kind==="todo.change")')
    assert page.locator('name').count() == 0
    print(f'PASS: {system_locale}系统语言下显式中英/自动范围与旧日期一致，任务/日历/报表导出保留用户名称和原身份。')


def check_task_drag(page):
    rows = [
        {'id':'drag-a','text':'First','done':False,'createdAt':1},
        {'id':'drag-hidden','text':'Filtered task','project':'hidden','done':False,'createdAt':2},
        {'id':'drag-b','text':'Second','done':False,'createdAt':3},
        {'id':'drag-done','text':'Finished','done':True,'createdAt':4}
    ]
    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate('''rows => {
      sessionStorage.clear();
      sessionStorage.setItem('todos',JSON.stringify(rows));
      sessionStorage.setItem('prefs',JSON.stringify({language:'en',sort:'priority',view:'all',hiddenProjects:['hidden']}));
    }''', rows)
    page.reload()
    expect(page.locator('.row')).to_have_count(3)
    grip = page.locator('[data-drag="drag-a"]')
    target = page.locator('.row[data-id="drag-b"]')
    page.evaluate("fixture.writeError='Reorder refused'")
    grip.focus()
    grip.press('ArrowDown')
    page.wait_for_function("fixture.calls.some(([kind,request])=>kind==='todo.change' && request.changes?.some(change=>change.kind==='reorder')) && fixture.pending===0")
    expect(page.locator('.toast .grow')).to_contain_text('Could not save to-dos: Reorder refused')
    assert page.evaluate("JSON.parse(sessionStorage.getItem('todos'))") == rows
    expect(page.locator('[data-act="pick-sort-toggle"]')).to_have_text('Priority')
    expect(grip).to_be_focused()
    page.evaluate('fixture.writeError=null')
    reorder_calls = page.evaluate("fixture.calls.filter(([kind,request])=>kind==='todo.change' && request.changes?.some(change=>change.kind==='reorder')).length")
    grip.press('ArrowDown')
    page.wait_for_function("count => fixture.calls.filter(([kind,request])=>kind==='todo.change' && request.changes?.some(change=>change.kind==='reorder')).length===count+1 && fixture.pending===0", arg=reorder_calls)
    expect(page.locator('[data-act="pick-sort-toggle"]')).to_have_text('Manual')
    expect(grip).to_be_focused()
    stored = page.evaluate("JSON.parse(sessionStorage.getItem('todos'))")
    assert [row['id'] for row in stored] == ['drag-b','drag-hidden','drag-a','drag-done']
    assert stored[1] == rows[1], 'Hidden task must retain its slot and content'
    expect(page.locator('.dragging, .drop-before, .drop-after, body.is-dragging')).to_have_count(0)
    target = page.locator('.row[data-id="drag-b"]')
    bounds = target.bounding_box()
    page.locator('[data-drag="drag-a"]').drag_to(target,target_position={'x':bounds['width']/2,'y':3})
    page.wait_for_function("JSON.parse(sessionStorage.getItem('todos'))[0].id==='drag-a' && fixture.pending===0")
    assert [row['id'] for row in page.evaluate("JSON.parse(sessionStorage.getItem('todos'))")] == ['drag-a','drag-hidden','drag-b','drag-done']
    stored = page.evaluate("JSON.parse(sessionStorage.getItem('todos'))")
    page.locator('[data-drag="drag-a"]').drag_to(page.locator('.row[data-id="drag-done"]'))
    assert page.evaluate("JSON.parse(sessionStorage.getItem('todos'))") == stored
    expect(page.locator('.dragging, .drop-before, .drop-after, body.is-dragging')).to_have_count(0)
    page.reload()
    expect(page.locator('.row .md')).to_have_text(['First','Second','Finished'])
    print('PASS: 真实浏览器重排仅在保存成功后启用手动排序；失败保留偏好并恢复焦点，拖动/键盘重排、隐藏任务槽位和跨完成分区均正确。')


def check_icons(browser, files):
    context = browser.new_context(service_workers='block')
    context.route('**/*', lambda route: serve(route, files))
    page = context.new_page()
    page.route(ORIGIN + '/icon-check', lambda route: route.fulfill(content_type='text/html', body='<!doctype html><body></body>'))
    errors = []
    page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
    page.goto(ORIGIN + '/icon-check')
    counts = page.evaluate('''async () => {
        const { drawings, icon } = await import('/src/ui/icons.ts');
        document.body.innerHTML = Object.keys(drawings).map(name => icon(name)).join('');
        const paths = [...document.querySelectorAll('svg path')];
        for (const path of paths) {
            if (!(path.getTotalLength() > 0)) throw Error('Empty icon path: ' + path.getAttribute('d'));
        }
        await new Promise(requestAnimationFrame);
        return {icons: document.querySelectorAll('svg').length, paths: paths.length};
    }''')
    assert counts['icons'] == 30 and counts['paths'] > 0
    assert not errors, errors
    # Chromium must reject the concrete malformed path identified in independent review.
    page.evaluate('''async () => {
        document.body.innerHTML = '<svg><path d="M12"/></svg>';
        await new Promise(requestAnimationFrame);
    }''')
    assert any('attribute d' in error and 'M12' in error for error in errors), errors
    context.close()
    print('PASS: 30 个自绘图标经 Chromium 解析绘制，无路径错误；非法 M12 路径会被检出。')


def check_task_actions(page):
    page.goto(ORIGIN + '/panel/index.html')
    task = {'id': 'action-policy', 'text': 'Check available actions\n- [ ] Keep unchecked', 'done': False, 'createdAt': 1}
    page.evaluate('row => sessionStorage.setItem("todos", JSON.stringify([row]))', task)
    page.reload()
    trigger = page.locator('.row[data-id="action-policy"] [data-act="menu"]')
    trigger.click()
    items = page.get_by_role('menuitem')
    assert items.all_text_contents() == ['Move up', 'Move down', 'Archive', 'Delete']
    expect(page.locator('.record-commands [data-act="launch"]')).to_have_count(1)
    expect(page.locator('.record-commands [data-act="edit"]')).to_have_count(1)
    expect(items.first).to_be_focused()
    items.first.press('ArrowUp')
    expect(items.last).to_be_focused()
    items.last.press('ArrowDown')
    expect(items.first).to_be_focused()
    items.first.press('End')
    expect(items.last).to_be_focused()
    items.last.press('Home')
    expect(items.first).to_be_focused()
    items.first.press('Escape')
    expect(trigger).to_be_focused()
    expect(page.get_by_role('menu')).to_have_count(0)
    filter_trigger = page.locator('[data-act="filter-toggle"]')
    filter_trigger.click()
    filter_items = page.locator('.filter-popover input:not(:disabled)')
    expect(filter_items.first).to_be_focused()
    filter_items.first.press('Space')
    expect(filter_items.first).not_to_be_checked()
    filter_items.first.press('Escape')
    expect(filter_trigger).to_be_focused()
    expect(page.locator('.filter-popover')).to_have_count(0)
    page.evaluate('''() => orca.storage.set("prefs", {list: "default", lists: [
      {id: "default", title: "Inbox"}, {id: "work", title: "Work"}
    ]})''')
    page.locator('[data-act="lists-manage"]').click()
    expect(page.locator('[data-act="list-pick"][data-value="work"]')).to_be_visible()
    page.locator('[data-act="lists-manage"]').click()
    page.evaluate('row => orca.storage.set("todos", [{...row, archivedAt: 1}])', task)
    expect(page.locator('.row[data-id="action-policy"]')).to_have_count(0)
    # A queued/stale control must not open an editor or prepare a conversation after archival.
    page.evaluate('''() => {
      for (const action of ['launch', 'edit', 'archive', 'move-list', 'move-to', 'box']) {
        const stale = document.createElement('button');
        stale.dataset.act = action; stale.dataset.id = 'action-policy';
        stale.dataset.box = '0'; stale.dataset.value = 'work';
        document.body.append(stale); stale.click(); stale.remove();
      }
    }''')
    expect(page.locator('dialog')).to_have_count(0)
    assert page.evaluate('fixture.calls.some(([kind]) => kind === "launch.prepare" || kind === "todo.change")') is False
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == [{**task, 'archivedAt': 1}]
    print('PASS: 主操作与次级命令不重复，菜单键盘与回焦保持；归档后过期控件拒绝任务变更。')


def check_panel_information(page):
    page.goto(ORIGIN + '/panel/index.html')
    task = {'id': 'information-boundary', 'text': 'Edit this body\n\n[Reference](https://example.invalid/reference)\n\n- [x] Received\n- [ ] Verify', 'done': False, 'createdAt': 1, 'tags': ['cashflow']}
    page.evaluate('''row => {
      sessionStorage.clear();
      sessionStorage.setItem('todos', JSON.stringify([row]));
    }''', task)
    page.reload()
    card = page.locator('.row[data-id="information-boundary"]')
    progress = card.get_by_role('progressbar', name='Checklist progress')
    expect(progress).to_have_attribute('value', '1')
    expect(progress).to_have_attribute('max', '2')
    card.locator('.task-audit').dblclick()
    expect(page.locator('dialog')).to_have_count(0)
    card.locator('.md input').last.dblclick()
    expect(page.locator('dialog')).to_have_count(0)
    card.locator('.md label span').last.dblclick()
    expect(page.locator('dialog')).to_have_count(0)
    card.locator('.md a').dispatch_event('dblclick')
    expect(page.locator('dialog')).to_have_count(0)
    card.locator('.md p').first.dblclick()
    expect(page.get_by_role('textbox', name='Task title', exact=True)).to_be_focused()
    page.keyboard.press('Escape')
    expect(page.locator('dialog')).to_have_count(0)
    trigger = card.locator('[data-act="menu"]')
    trigger.click()
    expect(card.get_by_role('menu')).to_be_visible()
    # A registered trigger is protected by its reference, not by a command suffix.
    trigger.evaluate('''node => {
      node.dataset.act = 'opaque-entry';
      node.addEventListener('click', event => event.stopPropagation(), {capture:true, once:true});
    }''')
    card.locator('[data-act="opaque-entry"]').click()
    expect(card.get_by_role('menu')).to_be_visible()
    card.locator('[data-act="opaque-entry"]').evaluate('node => node.dataset.act = "menu"')
    page.locator('.ledger-metrics').click()
    expect(card.get_by_role('menu')).to_have_count(0)
    page.locator('[data-act="lists-manage"]').click()
    menu = page.locator('.lists-popover')
    expect(menu).to_be_visible()
    for action in ['import', 'export-json', 'export-markdown', 'copy-inbox']:
        expect(menu.locator('[data-act="' + action + '"]')).to_have_count(0)
        expect(page.locator('.utility-bar [data-act="' + action + '"]')).to_be_visible()
    menu.locator('.menu-title').click()
    expect(menu).to_be_visible()
    page.locator('.ledger-metrics').click()
    expect(menu).to_have_count(0)
    page.evaluate('''() => {
      const request = orca.plugin.request;
      fixture.backupGate = new Promise(resolve => fixture.releaseBackup = resolve);
      orca.plugin.request = async (kind, value) => {
        if (kind === 'backup.prepare') await fixture.backupGate;
        return request(kind, value);
      };
    }''')
    page.locator('.utility-bar [data-act="export-json"]').click()
    expect(page.locator('.utility-bar [data-act="import"]')).to_be_disabled()
    expect(page.locator('.utility-bar [data-act="export-json"]')).to_be_disabled()
    page.evaluate('fixture.releaseBackup()')
    expect(page.locator('[data-act="backup-save"]')).to_be_visible(timeout=10000)
    page.locator('[data-act="backup-cancel"]').click()
    expect(page.locator('.utility-bar [data-act="export-json"]')).to_be_enabled()
    page.evaluate('''async () => {
      await orca.storage.set('todos', []);
      await orca.storage.set('prefs', {view:'archived', scope:'all'});
    }''')
    expect(page.locator('[data-empty-reason="archive-empty"]')).to_be_visible()
    expect(page.locator('.empty [data-act="add-toggle"]')).to_have_count(0)
    page.evaluate("orca.storage.set('prefs', {view:'open', scope:'all'})")
    expect(page.locator('[data-empty-reason="list-empty"]')).to_be_visible()
    expect(page.locator('.empty [data-act="add-toggle"]')).to_be_visible()
    page.evaluate("orca.storage.set('prefs', {view:'open', scope:'current'})")
    expect(page.locator('[data-empty-reason="workspace-unverified"]')).to_be_visible()
    print('PASS: 信息分区、原生进度、正文双击边界、引用保护、文件工具及因果空态经生产bundle验证。')


def check_quick_entry_ime(page: Page) -> None:
    page.goto(ORIGIN + '/panel/index.html')
    page.get_by_role('button', name='New to-do', exact=True).click()
    dialog = page.locator('dialog.task-dialog[open]')
    dialog.get_by_role('button', name='Quick entry', exact=True).click()
    dialog.locator('.quick-fields-toggle').click()
    source = dialog.get_by_role('textbox', name='Quick entry text')
    title = dialog.get_by_role('textbox', name='Task title', exact=True)
    source.fill('核对')
    cdp = page.context.new_cdp_session(source.page)
    try:
        cdp.send('Input.imeSetComposition', {'text': 'denglu', 'selectionStart': 6, 'selectionEnd': 6})
        expect(source).to_have_value('核对denglu')
        expect(title).to_have_value('核对')
        cdp.send('Input.insertText', {'text': '登录 #回归'})
    finally:
        cdp.detach()
    expect(source).to_have_value('核对登录 #回归')
    expect(title).to_have_value('核对登录')
    expect(dialog.get_by_role('textbox', name='Tags', exact=True)).to_have_value('回归')
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.change").length') == 0
    dialog.get_by_role('button', name='Create to-do', exact=True).click()
    expect(dialog).to_have_count(0)
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.change").length') == 1
    todo, = page.evaluate('JSON.parse(sessionStorage.todos)')
    assert (todo['text'], todo['tags']) == ('核对登录', ['回归']), todo


def check_quick_entry(page):
    page.clock.set_fixed_time(datetime(2026, 12, 16, 15, 55, tzinfo=timezone.utc))
    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate('''() => {
        sessionStorage.setItem('draft', JSON.stringify({text:'Keep this draft'}));
        sessionStorage.setItem('prefs', JSON.stringify({list:'default',lists:[{id:'default',title:'Inbox'},{id:'web-list',title:'web'}]}));
    }''')
    page.reload()
    page.get_by_role('button', name='New to-do', exact=True).click()
    dialog = page.locator('dialog.task-dialog[open]')
    title = dialog.get_by_role('textbox', name='Task title', exact=True)
    expect(title).to_have_value('Keep this draft')
    dialog.get_by_role('button', name='Quick entry', exact=True).click(timeout=1500)
    source = dialog.get_by_role('textbox', name='Quick entry text')
    expect(source).to_be_focused()
    expect(dialog.locator('select')).to_have_count(0)
    fields_toggle = dialog.locator('.quick-fields-toggle')
    expect(fields_toggle).to_have_attribute('aria-expanded', 'false')
    fields_toggle.click()
    expect(fields_toggle).to_have_attribute('aria-expanded', 'true')
    due = dialog.get_by_label('Due time')
    # Chromium ordering A: the committed text arrives on a composing input, then compositionend.
    source.evaluate("""el => {
      el.dispatchEvent(new CompositionEvent('compositionstart', {data:'明', bubbles:true}))
      el.value = 'Draft tomorrow 18:00 #ime-order-a'
      el.dispatchEvent(new InputEvent('input', {data:'明', inputType:'insertCompositionText', isComposing:true, bubbles:true}))
    }""")
    expect(due).to_have_value('')
    source.evaluate("el => el.dispatchEvent(new CompositionEvent('compositionend', {data:'明', bubbles:true}))")
    expect(due).to_have_value('2026-12-17T18:00')
    # Chromium ordering B: compositionend precedes a final non-composing input.
    source.evaluate("""el => {
      el.dispatchEvent(new CompositionEvent('compositionstart', {data:'明', bubbles:true}))
      el.value = 'Draft tomorrow 19:00 #ime-order-b'
      el.dispatchEvent(new InputEvent('input', {data:'明', inputType:'insertCompositionText', isComposing:true, bubbles:true}))
      el.dispatchEvent(new CompositionEvent('compositionend', {data:'明', bubbles:true}))
      el.dispatchEvent(new InputEvent('input', {data:'明', inputType:'insertText', isComposing:false, bubbles:true}))
    }""")
    expect(due).to_have_value('2026-12-17T19:00')
    source.fill('核对 星期天')
    expect(due).to_have_value('2026-12-20')
    source.fill('核对 晚上12:00')
    expect(due).to_have_value('2026-12-17T00:00')
    source.fill('核对 星期天 晚上12:30')
    expect(due).to_have_value('2026-12-21T00:30')
    source.fill('Record login tomorrow 18:00 #bug !high @web /workspace fix ~2h remind 15m')
    expect(title).to_have_value('Record login ~2h')
    expect(dialog.get_by_text('Kept in text: ~2h', exact=True)).to_be_visible()
    expect(due).to_have_value('2026-12-17T18:00')
    tags = dialog.get_by_role('textbox', name='Tags', exact=True)
    tags.fill('manual edit')
    source.fill('Record login again tomorrow 18:00 #bug !high @web /workspace fix ~2h remind 15m')
    expect(tags).to_have_value('bug')
    submit = dialog.get_by_role('button', name='Create to-do', exact=True)
    expect(submit).to_be_disabled()
    project = dialog.locator('[data-act="pick-quick-reference-target-toggle"]')
    expect(project).to_have_attribute('aria-haspopup', 'menu')
    expect(project).to_have_accessible_name('@web: Multiple matches. Choose one…')
    project.click()
    menu = dialog.locator('.picker-popover[role="menu"]')
    expect(menu).to_be_visible()
    expect(menu).to_have_accessible_name('@web')
    choices = menu.locator('[data-act="pick-quick-reference-target"]')
    expect(choices.filter(has_text='ssh:build')).to_have_count(1)
    choices.filter(has_text='List: web').click()
    expect(menu).to_have_count(0)
    expect(dialog.locator('[data-act="pick-quick-reference-target-toggle"]')).to_have_count(0)
    workspace = dialog.locator('[data-act="pick-quick-reference-workspace-toggle"]')
    workspace.click()
    menu = dialog.locator('.picker-popover[role="menu"]')
    expect(menu).to_be_visible()
    expect(menu).to_have_accessible_name('/workspace fix')
    expect(menu.locator('[data-act="pick-quick-reference-workspace"]').filter(has_text='local')).to_have_count(1)
    menu.locator('[data-act="pick-quick-reference-workspace"][data-value="keep"]').click()
    expect(menu).to_have_count(0)
    expect(dialog.locator('[data-act="pick-quick-reference-workspace-toggle"]')).to_have_count(0)
    expect(dialog.locator('[data-act="pick-quick-list-toggle"]')).to_have_text('web')
    title.fill('Edited title')
    dialog.get_by_role('button', name='Structured form', exact=True).click()
    expect(title).to_have_value('Keep this draft')
    dialog.get_by_role('button', name='Quick entry', exact=True).click()
    source.fill('Discard this !low')
    page.keyboard.press('Escape')
    expect(dialog).to_have_count(0)
    assert page.evaluate('JSON.parse(sessionStorage.draft).text') == 'Keep this draft'
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.change").length') == 0
    page.evaluate('fixture.post("compose")')
    expect(title).to_be_focused()
    dialog.get_by_role('button', name='Quick entry', exact=True).click()
    source.fill('Record login tomorrow 18:00 #bug !high @web /workspace fix remind 15m')
    dialog.locator('[data-act="pick-quick-reference-target-toggle"]').click()
    dialog.locator('.picker-popover [data-act="pick-quick-reference-target"]').filter(has_text='List: web').click()
    dialog.locator('[data-act="pick-quick-reference-workspace-toggle"]').click()
    dialog.locator('.picker-popover [data-act="pick-quick-reference-workspace"]').filter(has_text='web › remote fix (fix) · ssh:build').click()
    dialog.locator('.quick-fields-toggle').click()
    title.fill('Edited title')
    title.evaluate("""el=>el.dispatchEvent(new KeyboardEvent('keydown',
        {key:'Enter',ctrlKey:true,isComposing:true,bubbles:true,cancelable:true}))""")
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.change").length') == 0
    page.evaluate('() => { fixture.writeGate=new Promise(resolve=>fixture.releaseWrite=resolve); }')
    submit.evaluate('el=>{el.click();el.click()}')
    page.wait_for_function('fixture.pending > 0')
    dialog.locator('[data-input="task-title"]').dispatch_event('keydown', {'key': 'Enter', 'ctrlKey': True})
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.change").length') == 1
    page.evaluate('fixture.releaseWrite()')
    expect(dialog).to_have_count(0)
    todo = page.evaluate('JSON.parse(sessionStorage.todos)[0]')
    assert (todo['text'], todo['list'], todo['priority'], todo['tags'], todo['remindBeforeMinutes']) == (
        'Edited title', 'web-list', 'high', ['bug'], 15)
    assert (todo['binding']['hostId'], todo['binding']['workspaceId']) == ('ssh:build', 'w')
    assert todo['completionPolicy'] == 'manual'
    assert page.evaluate('JSON.parse(sessionStorage.draft).text') == 'Keep this draft'
    assert page.evaluate('!fixture.calls.some(([kind])=>kind.startsWith("launch.") && kind!=="launch.list")')
    print('PASS: 快速录入星期天与晚上12点、跨主机候选、手改、切换和取消零写入、IME 与重复确认防护。')


def check_quick_entry_dst(page):
    page.clock.set_fixed_time(datetime(2026, 1, 1, 10, tzinfo=timezone.utc))
    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate("sessionStorage.setItem('prefs', JSON.stringify({language:'zh-CN'}))")
    page.reload()
    page.locator('[data-act="add-toggle"]').first.click()
    dialog = page.locator('dialog.task-dialog[open]')
    dialog.get_by_role('button', name='快速录入', exact=True).click()
    source = dialog.get_by_role('textbox', name='快速录入文本')
    submit = dialog.get_by_role('button', name='确认创建待办', exact=True)
    expect(dialog.locator('select')).to_have_count(0)
    toggle = dialog.locator('.quick-fields-toggle')
    blocker = dialog.locator('#quick-deadline-blocker')
    reason = '此本地时间在 America/New_York 不存在，请选择其他时间。'
    expect(toggle).to_have_accessible_name('展开结构化字段')
    expect(toggle).to_have_attribute('aria-expanded', 'false')
    expect(dialog.locator('#quick-fields-body')).to_be_hidden()

    source.fill('测试 2026-03-08 02:30 提前15m')
    expect(toggle).to_have_attribute('aria-expanded', 'false')
    expect(dialog.locator('#quick-fields-body')).to_be_hidden()
    expect(blocker).to_be_visible()
    expect(blocker).to_have_text(reason)
    expect(submit).to_be_disabled()
    expect(submit).to_have_attribute('aria-describedby', 'quick-deadline-blocker')
    expect(submit).to_have_accessible_description(reason)

    source.fill('测试 2026-03-08 03:30 提前15m')
    expect(blocker).to_have_count(0)
    expect(submit).to_be_enabled()
    expect(submit).not_to_have_attribute('aria-describedby', 'quick-deadline-blocker')

    source.fill('测试 2026-11-01 01:30 提前15m')
    expect(submit).to_be_disabled()
    expect(blocker).to_have_count(0)
    expect(submit).not_to_have_attribute('aria-describedby', 'quick-deadline-blocker')

    toggle.click()
    expect(toggle).to_have_attribute('aria-expanded', 'true')
    source.fill('测试 2026-03-08 02:30 提前15m')
    expect(dialog.locator('[data-input="deadline-local"]')).to_have_attribute('aria-invalid', 'true')
    expect(blocker).to_be_visible()
    expect(submit).to_be_disabled()
    expect(submit).to_have_attribute('aria-describedby', 'quick-deadline-blocker')
    source.fill('测试 2026-11-01 01:30 提前15m')
    expect(submit).to_be_disabled()
    expect(blocker).to_have_count(0)
    expect(submit).not_to_have_attribute('aria-describedby', 'quick-deadline-blocker')
    expect(dialog.locator('[data-input="deadline-local"]')).to_have_attribute('aria-invalid', 'false')
    pick_value(dialog, 'deadline-offset', str(int(datetime(2026, 11, 1, 6, 30, tzinfo=timezone.utc).timestamp() * 1000)))
    expect(submit).to_be_enabled()
    source.fill('核对 昨天不能解析 2025-12-31')
    expect(dialog.get_by_text('此期限已过。', exact=True)).to_be_visible()
    expect(submit).to_be_enabled()
    dialog.locator('[data-act="form-cancel"]').click()
    expect(dialog).to_have_count(0)
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.change").length') == 0
    print('PASS: 中文快速录入提示、折叠字段下 DST 缺失阻断可见且关联确认动作、更正后清除、重复时刻显式选偏移与过期期限。')


QUICK_THEMES = {
    'light': {'background': '#f8f9fb', 'foreground': '#202630', 'muted-foreground': '#596575', 'border': '#dce1e7', 'input': '#c8d0da', 'popover': '#ffffff', 'popover-foreground': '#202630', 'primary': '#266957', 'primary-foreground': '#ffffff', 'ring': '#266957'},
    'dark': {'background': '#171b21', 'foreground': '#e5e9ef', 'muted-foreground': '#a3adbc', 'border': '#343d49', 'input': '#465364', 'popover': '#222a34', 'popover-foreground': '#e5e9ef', 'primary': '#81cdb6', 'primary-foreground': '#10241e', 'ring': '#81cdb6'}
}
QUICK_LABELS = {
    'en': {'source': 'Source text', 'summary': 'Parsed summary', 'fields': 'Structured fields', 'show': 'Show structured fields', 'hide': 'Hide structured fields', 'list': 'List', 'due': 'Due time', 'reminder': 'Reminder', 'priority': 'Priority', 'tags': 'Tags', 'project': 'Project', 'workspace': 'Workspace', 'create': 'Create to-do', 'cancel': 'Cancel'},
    'zh-CN': {'source': '原始输入', 'summary': '解析摘要', 'fields': '结构化字段', 'show': '展开结构化字段', 'hide': '收起结构化字段', 'list': '列表', 'due': '到期时间', 'reminder': '提醒', 'priority': '优先级', 'tags': '标签', 'project': '项目', 'workspace': '工作区', 'create': '确认创建待办', 'cancel': '取消'}
}
QUICK_LONG_WORKSPACE = 'taskharbor-very-long-workspace-name-for-narrow-layout-verification'


def check_quick_entry_layout(browser, files):
    for theme, colors in QUICK_THEMES.items():
        for width, height in [(320, 760), (420, 900), (760, 900), (1280, 900)]:
            for language in ['en', 'zh-CN']:
                labels = QUICK_LABELS[language]
                context = browser.new_context(viewport={'width': width, 'height': height}, timezone_id='Asia/Shanghai', locale='en-US', color_scheme=theme, reduced_motion='reduce', service_workers='block')
                context.route('**/*', lambda route: serve(route, files))
                context.add_init_script(MOCK)
                context.add_init_script('document.addEventListener("DOMContentLoaded",()=>{document.documentElement.className=' + json.dumps(theme) + ';for(const [key,value] of Object.entries(' + json.dumps(colors) + '))document.documentElement.style.setProperty("--orca-"+key,value)});')
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.goto(ORIGIN + '/panel/index.html')
                page.evaluate("language => sessionStorage.setItem('prefs', JSON.stringify({language, list:'default', lists:[{id:'default',title:'Inbox'},{id:'web-list',title:'web'}]}))", language)
                page.reload()
                page.evaluate("name => { fixture.projects[0].workspaces.push({id:'long-w', name, kind:'worktree', branch:name, path:'/srv/'+name, uniqueId:false}); }", QUICK_LONG_WORKSPACE)
                page.locator('[data-act="add-toggle"]').first.click()
                dialog = page.locator('dialog.task-dialog[open]')
                dialog.locator('[data-act="quick-toggle"]').click()
                expect(dialog.locator('.directory-hint')).to_have_count(0)
                source = dialog.locator('[data-input="quick-source"]')
                expect(source).to_be_focused()
                source.fill(f'Record login tomorrow 18:00 #bug !high @web /workspace {QUICK_LONG_WORKSPACE} remind 15m')
                source_group = dialog.get_by_role('region', name=labels['source'])
                summary_group = dialog.get_by_role('region', name=labels['summary'])
                fields_group = dialog.get_by_role('region', name=labels['fields'])
                expect(source_group.locator('h3')).to_have_text(labels['source'])
                expect(summary_group.locator('h3')).to_have_text(labels['summary'])
                expect(fields_group.locator('h3')).to_have_text(labels['fields'])
                expect(dialog.locator('select')).to_have_count(0)
                summary = summary_group.locator('.quick-summary')
                expect(summary).to_be_visible()
                summary_labels = summary.locator('dt').all_text_contents()
                for label in [labels['due'], labels['reminder'], labels['priority'], labels['tags']]:
                    assert label in summary_labels, (theme, width, language, summary_labels)

                toggle = fields_group.locator('.quick-fields-toggle')
                expect(toggle).to_have_accessible_name(labels['show'])
                expect(toggle).to_have_attribute('aria-expanded', 'false')
                expect(dialog.locator('#quick-fields-body')).to_be_hidden()
                submit = dialog.locator('[data-act="form-submit"]')
                expect(submit).to_be_visible()
                expect(submit).to_have_text(labels['create'])

                def geometry():
                    return page.evaluate('''() => {
                        const dialog = document.querySelector('dialog.task-dialog[open]');
                        const box = el => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
                        const app = document.querySelector('#app');
                        return { dialog: box(dialog), submit: box(dialog.querySelector('[data-act="form-submit"]')),
                            dialogOverflow: dialog.scrollWidth > dialog.clientWidth,
                            docOverflow: document.documentElement.scrollWidth > innerWidth || app.scrollWidth > app.clientWidth };
                    }''')

                facts = geometry()
                assert not facts['dialogOverflow'] and not facts['docOverflow'], (theme, width, language, facts)
                for name, box in [('dialog', facts['dialog']), ('submit', facts['submit'])]:
                    assert box['left'] >= 0 and box['right'] <= width + 1 and box['top'] >= 0 and box['bottom'] <= height + 1, (theme, width, language, name, box)
                assert facts['submit']['height'] > 0 and facts['submit']['width'] > 0
                assert summary_group.evaluate('el => el.scrollWidth <= el.clientWidth'), (theme, width, language, 'summary overflow')

                list_trigger = summary_group.locator('[data-act="pick-quick-list-toggle"]')
                list_trigger.focus()
                page.keyboard.press('Enter')
                menu = dialog.locator('.picker-popover[role="menu"]')
                expect(menu).to_be_visible()
                expect(menu).to_have_accessible_name(labels['list'])
                items = menu.locator('[role="menuitemradio"]')
                expect(items.filter(has_text='Inbox')).to_have_attribute('aria-checked', 'true')
                expect(items.filter(has_text='Inbox')).to_be_focused()
                page.keyboard.press('End')
                expect(items.last).to_be_focused()
                page.keyboard.press('Home')
                expect(items.first).to_be_focused()
                page.keyboard.press('ArrowDown')
                expect(items.nth(1)).to_be_focused()
                page.keyboard.press('ArrowUp')
                expect(items.first).to_be_focused()
                page.keyboard.press('Escape')
                expect(menu).to_have_count(0)
                expect(list_trigger).to_be_focused()
                page.keyboard.press('Space')
                expect(menu).to_be_visible()
                page.keyboard.press('Tab')
                expect(menu).to_have_count(0)
                assert dialog.evaluate('el => el.contains(document.activeElement)'), (theme, width, language, 'Tab left dialog')

                ref0 = summary_group.locator('[data-act="pick-quick-reference-target-toggle"]')
                expect(ref0).to_have_attribute('aria-haspopup', 'menu')
                ref0.focus()
                page.keyboard.press('Enter')
                expect(menu).to_be_visible()
                expect(menu).to_have_accessible_name('@web')
                ref_items = menu.locator('[data-act="pick-quick-reference-target"]')
                expect(ref_items.first).to_be_focused()
                page.keyboard.press('ArrowDown')
                expect(ref_items.nth(1)).to_be_focused()
                page.keyboard.press('End')
                expect(ref_items.last).to_be_focused()
                page.keyboard.press('Home')
                expect(ref_items.first).to_be_focused()
                page.keyboard.press('ArrowDown')
                page.keyboard.press('Enter')
                expect(menu).to_have_count(0)
                expect(summary_group.locator('[data-act="pick-quick-list-toggle"]')).to_have_text('web')
                ref1 = summary_group.locator('[data-act="pick-quick-reference-workspace-toggle"]')
                expect(ref1).to_be_focused()
                assert QUICK_LONG_WORKSPACE in (ref1.get_attribute('aria-label') or '')

                page.keyboard.press('Enter')
                expect(menu).to_be_visible()
                assert QUICK_LONG_WORKSPACE in (menu.get_attribute('aria-label') or '')
                ref1_items = menu.locator('[data-act="pick-quick-reference-workspace"]')
                expect(ref1_items.first).to_be_focused()
                page.keyboard.press('End')
                workspace_option = ref1_items.last
                wrap = workspace_option.locator('.truncate').evaluate('''(el, name) => {
                    const style = getComputedStyle(el), box = el.getBoundingClientRect();
                    return { whiteSpace: style.whiteSpace, overflow: el.scrollWidth > el.clientWidth + 1, full: el.textContent.includes(name), left: box.left, right: box.right };
                }''', QUICK_LONG_WORKSPACE)
                assert wrap['whiteSpace'] == 'normal' and wrap['full'] and not wrap['overflow'], (theme, width, language, wrap)
                assert wrap['left'] >= 0 and wrap['right'] <= width + 1, (theme, width, language, wrap)
                assert menu.evaluate('el => el.scrollWidth <= el.clientWidth'), (theme, width, language, 'workspace menu overflow')
                page.keyboard.press('Enter')
                expect(menu).to_have_count(0)
                summary_labels = summary.locator('dt').all_text_contents()
                for label in [labels['project'], labels['workspace']]:
                    assert label in summary_labels, (theme, width, language, summary_labels)
                workspace_value = summary.locator('dd').filter(has_text=QUICK_LONG_WORKSPACE)
                expect(workspace_value).to_be_visible()
                assert workspace_value.evaluate('(el, name) => el.scrollWidth <= el.clientWidth + 1 && el.textContent.includes(name) && el.getBoundingClientRect().right <= innerWidth', QUICK_LONG_WORKSPACE), (theme, width, language, 'long workspace summary')
                expect(source).to_be_focused()
                assert dialog.evaluate("el => el.querySelectorAll('[data-act^=\"pick-quick-reference-\"]').length") == 0
                assert page.evaluate("fixture.calls.filter(([kind])=>kind==='todo.change').length") == 0

                toggle.focus()
                page.keyboard.press('Enter')
                expect(toggle).to_have_attribute('aria-expanded', 'true')
                expect(toggle).to_have_accessible_name(labels['hide'])
                expect(fields_group.locator('[data-input="task-title"]')).to_be_visible()
                facts = geometry()
                assert not facts['dialogOverflow'] and not facts['docOverflow'], (theme, width, language, facts)
                for name, box in [('dialog', facts['dialog']), ('submit', facts['submit'])]:
                    assert box['left'] >= 0 and box['right'] <= width + 1 and box['top'] >= 0 and box['bottom'] <= height + 1, (theme, width, language, name, box)
                page.keyboard.press('Space')
                expect(toggle).to_have_attribute('aria-expanded', 'false')
                expect(dialog.locator('#quick-fields-body')).to_be_hidden()
                assert not errors, errors
                dialog.get_by_role('button', name=labels['cancel'], exact=True).click()
                expect(dialog).to_have_count(0)
                assert page.evaluate("fixture.calls.filter(([kind])=>kind==='todo.change').length") == 0
                context.close()
    print('PASS: 快速录入在 320/420/760/1280px、中英、明暗主题下语义分组、共享 Picker 键盘、长 Workspace 名称与窄屏确认动作。')


def main(coverage=None):
    files = assets()
    with sync_playwright() as driver:
        with driver.chromium.launch() as browser:
            runpy.run_path(str(ROOT / 'scripts/check-panel-feedback.py'))['check_feedback'](browser, files, MOCK, serve)
            check_icons(browser, files)
            def new_page(zone, locale='en-US'):
                context = browser.new_context(viewport={'width': 360, 'height': 760}, timezone_id=zone, locale=locale, service_workers='block')
                context.route('**/*', lambda route: serve(route, files))
                context.add_init_script(MOCK)
                page = context.new_page()
                page.set_default_timeout(4500)
                page.on('pageerror', lambda error: errors.append(str(error)))
                return coverage.attach(page, files) if coverage else page

            errors = []
            page = new_page('America/New_York')
            check_draft_write_order(new_page('Asia/Shanghai'))
            check_draft_json_storage(new_page('Asia/Shanghai'))
            check_preference_boundary(new_page('Asia/Shanghai'))
            check_quick_entry_ime(new_page('Asia/Shanghai'))
            check_quick_entry(new_page('Asia/Shanghai'))
            check_quick_entry_dst(new_page('America/New_York'))
            check_quick_entry_layout(browser, files)
            check(page)
            check_slash_selection(new_page('America/New_York'))
            saved = check_deadlines(page)
            tokyo = new_page('Asia/Tokyo')
            tokyo.goto(ORIGIN + '/panel/index.html')
            tokyo.evaluate("todo => sessionStorage.setItem('todos',JSON.stringify([todo]))", saved)
            tokyo.reload()
            tokyo.locator('[data-act="edit-deadline"]').click()
            assert tokyo.get_by_label('Due time').input_value() == '2026-11-01T15:30'
            tokyo.get_by_role('textbox', name='Task title').fill('new wording')
            saved_after(tokyo, tokyo.get_by_role('button', name='Save', exact=True))
            assert tokyo.evaluate("JSON.parse(sessionStorage.getItem('todos'))[0].deadlineAt") == saved['deadlineAt']
            print('PASS: 东京显示同一绝对时刻；只改正文不移动截止时间。')
            check_reminder_center(tokyo, saved)
            check_groups(page)
            check_due_soon(new_page('Asia/Tokyo'))
            check_due_soon_edits(new_page('Asia/Tokyo'))
            check_completion(new_page('Asia/Tokyo'))
            check_command_navigation(new_page('America/New_York'))
            check_navigation_remount(new_page('America/New_York'))
            check_chat_review(new_page('Asia/Tokyo'))
            check_save_conflicts(new_page('Asia/Tokyo'))
            check_save_failure(new_page('Asia/Tokyo'))
            check_late_reads(new_page('Asia/Tokyo'))
            check_draft_retention(new_page('Asia/Tokyo'))
            check_panel_undo(new_page('Asia/Tokyo'))
            check_list_delete(new_page('Asia/Tokyo'))
            check_panel_import(new_page('Asia/Tokyo'))
            check_agent_receipt(new_page('Asia/Tokyo'))
            check_list_preferences(new_page('Asia/Tokyo'))
            check_target_attention(new_page('Asia/Tokyo'))
            check_activity_backup(new_page('Asia/Tokyo'))
            check_rescue_backup(new_page('Asia/Tokyo'))
            check_large_snapshot(new_page('Asia/Tokyo'))
            check_chinese_secondary_flows(new_page('Asia/Tokyo'))
            check_chinese_feedback(new_page('Asia/Tokyo'))
            check_calendar(new_page('America/New_York'), 'America/New_York')
            check_calendar(new_page('Asia/Tokyo'), 'Asia/Tokyo')
            check_review(new_page('America/New_York'))
            check_edit_navigation(new_page('Asia/Tokyo'))
            check_task_drag(new_page('Asia/Tokyo'))
            check_task_actions(new_page('Asia/Tokyo'))
            check_panel_information(new_page('Asia/Tokyo'))
            check_scope_language(new_page('Asia/Tokyo'), 'en-US')
            check_scope_language(new_page('Asia/Tokyo', 'zh-CN'), 'zh-CN')
            check_panel_boundaries(new_page('Asia/Tokyo'))
            check_backup_dispose(new_page('Asia/Tokyo'))
            check_panel_lifetime(new_page('Asia/Tokyo'))
            assert not errors, errors
            print('PASS: 360px Chromium，未发生页面异常。')
            if coverage:
                coverage.finish()


def check_panel_boundaries(page):
    for stage in ['prefs.change', 'import.begin', 'import.append']:
        page.goto(ORIGIN + '/panel/index.html')
        page.evaluate('''() => {
          sessionStorage.clear(); sessionStorage.setItem('prefs',JSON.stringify({list:'acceptance',lists:[{id:'inbox',title:'Inbox'},{id:'acceptance',title:'Acceptance'}]}));
        }''')
        page.reload()
        expect(page.locator('[data-act="lists-toggle"]')).to_contain_text('Acceptance')
        page.evaluate('''async stage => {
          window.livePanel=(await import('/panel/build/app.js')).panel; await livePanel.ready;
          fixture.pause=new Promise(resolve=>fixture.resume=resolve);
          const request=orca.plugin.request;
          orca.plugin.request=async (kind,input)=>{
            const result=await request(kind,input);
            if(kind===stage){fixture.paused=true; await fixture.pause; fixture.resumed=true;}
            return result;
          };
        }''', stage)
        if stage == 'prefs.change':
            page.locator('[data-act="settings-toggle"]').click()
            page.locator('[data-act="settings-language"][data-value="en"]').click()
            page.wait_for_function('fixture.paused')
            page.locator('[data-act="lists-manage"]').click()
            page.locator('[data-act="list-delete"]').click()
            page.locator('[data-act="list-delete-yes"]').click()
        else:
            page.locator('#import-file').set_input_files({'name':'acceptance.txt','mimeType':'text/plain','buffer':('Acceptance item\n' * 1200).encode()})
            page.wait_for_function('fixture.paused')
        before = page.evaluate('fixture.calls.filter(([kind])=>["todo.deleteList","todo.import","import.append"].includes(kind)).length')
        page.evaluate('livePanel.dispose(); fixture.resume()')
        page.wait_for_function('fixture.resumed')
        page.wait_for_timeout(650)
        assert page.evaluate('fixture.calls.filter(([kind])=>["todo.deleteList","todo.import","import.append"].includes(kind)).length') == before, stage
        if stage != 'prefs.change':
            assert page.evaluate('fixture.calls.some(([kind])=>kind==="transfer.release")'), stage
    page.goto(ORIGIN + '/panel/index.html')
    page.locator('[data-act="title-edit"]').click()
    field = page.locator('[data-input="title"]')
    field.fill('输入法名称')
    for key in ['Enter', 'Escape']:
        assert field.evaluate('(field,key)=>field.dispatchEvent(new KeyboardEvent("keydown",{key,isComposing:true,bubbles:true,cancelable:true}))', key)
        expect(field).to_have_value('输入法名称')
        expect(field).to_be_focused()
    page.keyboard.press('Enter')
    expect(field).to_have_count(0)
    expect(page.locator('[data-act="lists-toggle"]')).to_contain_text('输入法名称')
    page.locator('[data-act="activity-toggle"][aria-expanded]').click()
    expect(page.locator('#activity-popover')).to_be_visible()
    page.locator('#app').evaluate('app=>app.dispatchEvent(new Event("scroll"))')
    expect(page.locator('#activity-popover')).to_have_count(0)
    expect(page.locator('[data-act="activity-toggle"][aria-expanded]')).to_be_focused()
    print('PASS: 销毁取消待发删除和分片导入、释放传输；IME不提交改名；实际面板滚动事件关闭浮层。')


def check_backup_dispose(page):
    for size in [1024, 100_000]:
        page.goto(ORIGIN + '/panel/index.html')
        page.evaluate('''size => {
          sessionStorage.clear(); sessionStorage.setItem('todos',JSON.stringify([
            {id:'backup-close',text:'payload '.repeat(size),done:false,createdAt:1}
          ]));
        }''', size)
        page.reload()
        page.evaluate('''async () => {
          window.livePanel=(await import('/panel/build/app.js')).panel; await livePanel.ready;
          fixture.unhandled=[];
          window.addEventListener('unhandledrejection',event=>fixture.unhandled.push(String(event.reason)));
          fixture.pause=new Promise(resolve=>fixture.resume=resolve);
          const request=orca.plugin.request;
          orca.plugin.request=async (kind,input)=>{
            const result=await request(kind,input);
            if(kind==='backup.prepare') fixture.backupLength=result.length;
            if(kind==='backup.read' && !fixture.paused){
              fixture.paused=true; fixture.partNext=result.next;
              await fixture.pause; fixture.resumed=true;
            }
            return result;
          };
        }''')
        page.locator('[data-act="export-json"]').first.click()
        page.wait_for_function('fixture.paused')
        assert page.evaluate('fixture.partNext < fixture.backupLength') == (size == 100_000)
        count = page.evaluate('fixture.calls.filter(([kind])=>kind==="backup.read").length')
        page.evaluate('livePanel.dispose(); fixture.resume()')
        page.wait_for_function('fixture.resumed && fixture.calls.some(([kind])=>kind==="transfer.release")')
        page.wait_for_timeout(650)
        assert page.evaluate('fixture.unhandled') == [], '正常销毁不能产生未处理的备份拒绝'
        assert page.evaluate('fixture.calls.filter(([kind])=>kind==="backup.read").length') == count
        assert page.locator('[data-act="backup-save"]').count() == 0
    print('PASS: 备份末片与非末片读取中销毁均释放传输，不继续读取、不生成保存入口或未处理拒绝。')


def check_panel_lifetime(page):
    page.goto(ORIGIN + '/panel/index.html')
    page.evaluate("sessionStorage.setItem('todos', JSON.stringify([{id:'lifetime', text:'Keep instance ownership', done:false, createdAt:1}]))")
    page.reload()
    expect(page.locator('#list .row')).to_have_count(1)
    page.evaluate('''async () => {
      const {panel,startPanel}=await import('/panel/build/app.js');
      const host=document.createElement('div'); host.id='second-panel'; host.style.display='contents'; document.body.append(host);
      window.firstPanel=panel; window.secondPanel=startPanel(host); await secondPanel.ready;
      const forged=document.createElement('button'); forged.id='outside-command'; forged.dataset.act='done';
      forged.dataset.id='lifetime'; forged.textContent='Outside control'; document.body.append(forged);
    }''')
    first = page.locator('#panel-root')
    second = page.locator('#second-panel')
    first.locator('[data-act="search-toggle"]').click()
    first.locator('#search').fill('no such task')
    expect(first.locator('#list .row')).to_have_count(0)
    expect(second.locator('#list .row')).to_have_count(1)
    before = page.evaluate('fixture.calls.length')
    page.locator('#outside-command').evaluate('button => button.click()')
    assert page.evaluate('fixture.calls.length') == before
    page.evaluate('''async () => {
      fixture.readGate=new Promise(resolve=>fixture.releaseRead=resolve);
      await orca.storage.set('todos', [{id:'lifetime',text:'Latest task',done:false,createdAt:1}]);
      firstPanel.dispose(); fixture.releaseRead();
    }''')
    expect(first).to_be_empty()
    expect(second.locator('#list')).to_contain_text('Latest task')
    before = page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.snapshot").length')
    page.evaluate("orca.storage.set('todos', [{id:'lifetime',text:'Only the live subscriber reads',done:false,createdAt:1}])")
    expect(second.locator('#list')).to_contain_text('Only the live subscriber reads')
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.snapshot").length') == before + 1
    page.evaluate('secondPanel.dispose()')
    before = page.evaluate('fixture.calls.length')
    page.evaluate("orca.storage.set('todos', [])")
    assert page.evaluate('fixture.calls.length') == before
    expect(second).to_be_empty()
    page.goto(ORIGIN + '/panel/index.html')
    page.locator('#header [data-act="add-toggle"]').click()
    page.get_by_role('textbox', name='Task title', exact=True).fill('Flush before unmount')
    page.evaluate('''async () => {
      const {panel,startPanel}=await import('/panel/build/app.js');
      panel.dispose(); window.replacement=startPanel(document.getElementById('panel-root')); await replacement.ready;
      document.querySelector('[data-act="search-toggle"]').click();
    }''')
    page.wait_for_timeout(100)
    expect(page.locator('#search')).to_be_focused()
    assert page.evaluate('JSON.parse(sessionStorage.getItem("draft")).text') == 'Flush before unmount'
    page.evaluate('replacement.dispose()')
    print('PASS: 同页面板状态隔离；实例外伪造动作无效；销毁封订阅入口和迟到读取，不重复请求。')


if __name__ == '__main__':
    main()
