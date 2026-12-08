"""Exercise initial-read counts and distinguishable undo receipts in the production bundle."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import runpy
import traceback
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://panel.test'
ROWS = [
    {'id': 'a', 'text': 'Alpha <notes>\nPrivate body', 'done': False, 'createdAt': 1},
    {'id': 'b', 'text': 'Beta invoice', 'done': False, 'createdAt': 2},
]


def check_feedback(browser, files, mock, serve, output=None):
    output = output or ROOT / '.scratch' / 'feedback' / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    output.mkdir(parents=True, exist_ok=True)
    results = {}
    errors = []

    def opened(language, injection='', clock=False, rows=ROWS):
        context = browser.new_context(viewport={'width': 360, 'height': 760}, locale=language, service_workers='block')
        context.route('**/*', lambda route: serve(route, files))
        context.add_init_script(mock + '\n' + """
          sessionStorage.setItem('todos', JSON.stringify(SEED));
          sessionStorage.setItem('prefs', JSON.stringify({language:LANG,lists:[{id:'default',title:'Inbox'}],list:'default'}));
        """.replace('SEED', json.dumps(rows)).replace('LANG', json.dumps(language)) + injection)
        page = context.new_page()
        page.set_default_timeout(5000)
        page.on('pageerror', lambda error: errors.append(str(error)))
        if clock:
            page.clock.install(time='2026-12-05T00:00:00Z')
            page.clock.pause_at('2026-12-05T00:00:01Z')
        page.goto(ORIGIN + '/panel/index.html')
        return context, page

    def capture(page, name):
        page.screenshot(path=str(output / f'{name}.png'))
        (output / f'{name}.a11y.txt').write_text(page.locator('body').aria_snapshot(), encoding='utf-8')

    def run(name, action):
        try:
            action()
            results[name] = {'status': 'passed'}
        except Exception as error:
            results[name] = {'status': 'failed', 'error': str(error), 'traceback': traceback.format_exc()}
        print(f'{name}: {results[name]["status"]}', flush=True)

    def readiness(key, delayed):
        injection = """
          fixture.blockRead=true;
          const original=orca.plugin.request;
          orca.plugin.request=async function(k,v,...rest) {
            if(k===KEY && fixture.blockRead) {
              if(DELAY) await new Promise(resolve=>fixture.resolveRead=resolve);
              else throw Error('Injected independent read failure');
            }
            return original(k,v,...rest);
          };
        """.replace('KEY', json.dumps(key)).replace('DELAY', json.dumps(delayed))
        name = f'{key}-{"delayed" if delayed else "rejected"}'
        context, page = opened('en', injection)
        try:
            expect(page.locator('.load-state')).to_be_visible()
            if delayed:
                page.wait_for_function('!!fixture.resolveRead')
            else:
                expect(page.locator('.load-state[role="alert"]')).to_be_visible()
            capture(page, name)
            expect(page.get_by_role('group', name='Task counts')).to_have_text('Loading…' if delayed else 'Task counts unavailable')
            expect(page.locator('.status-tabs .count')).to_have_count(0)
            expect(page.locator('[data-act="reminders-toggle"]')).to_have_text('Reminders')
            page.locator('[data-act="lists-toggle"]').click()
            expect(page.locator('.lists-popover .count')).to_have_count(0)
            page.keyboard.press('Escape')
            page.evaluate('fixture.blockRead=false; fixture.resolveRead?.()')
            if not delayed:
                page.locator('[data-act="retry-load"]').click()
            expect(page.locator('.load-state')).to_have_count(0)
            expect(page.locator('.ledger-metrics')).to_contain_text('2 open')
            expect(page.locator('[data-act="tab"][data-value="open"] .count')).to_have_text('2')
            expect(page.locator('.row')).to_have_count(2)
            capture(page, name + '-ready')
        finally:
            context.close()

    def remove(page, task_id):
        row = page.locator(f'.row[data-id="{task_id}"]')
        row.locator('[data-act="menu"]').click()
        row.locator('[data-act="delete"]').click()
        page.locator('[data-act="delete-yes"]').click()
        expect(row).to_have_count(0)

    def undo_names(language):
        context, page = opened(language, clock=True)
        try:
            expect(page.locator('.row')).to_have_count(2)
            expect(page.get_by_role('group', name='任务计数' if language == 'zh-CN' else 'Task counts', exact=True)).to_be_visible()
            remove(page, 'a')
            page.clock.run_for(3000)
            remove(page, 'b')
            controls = page.locator('[data-act="undo"]')
            expect(controls).to_have_count(2)
            capture(page, 'undo-' + language)
            names = controls.evaluate_all('(xs)=>xs.map(x=>x.getAttribute("aria-label"))')
            assert names[0] != names[1] and 'Alpha <notes>' in names[0] and 'Beta invoice' in names[1], names
            assert 'Private body' not in names[0]
            expect(page.locator('#toast')).to_contain_text('Alpha <notes>')
            expect(page.locator('#toast')).to_contain_text('Beta invoice')
            page.evaluate("fixture.writeError='Injected undo failure'")
            controls.first.click()
            expect(page.locator('#toast')).to_contain_text('Injected undo failure')
            assert controls.evaluate_all('(xs)=>xs.map(x=>x.getAttribute("aria-label"))') == names
            page.locator('.toast.danger [data-act="toast-close"]').click()
            page.clock.run_for(6001)
            expect(controls).to_have_count(1)
            expect(controls).to_have_attribute('aria-label', names[1])
            page.clock.run_for(2999)
            expect(controls).to_have_count(0)
        finally:
            context.close()
        same_title = [ROWS[0], {**ROWS[1], 'text': 'Alpha <notes>\nSecond private body'}]
        context, page = opened(language, clock=True, rows=same_title)
        try:
            expect(page.locator('.row')).to_have_count(2)
            remove(page, 'a')
            remove(page, 'b')
            controls = page.locator('[data-act="undo"]')
            expect(controls).to_have_count(2)
            capture(page, 'undo-matching-title-' + language)
            names = controls.evaluate_all('(xs)=>xs.map(x=>x.getAttribute("aria-label"))')
            assert len(set(names)) == 2 and all('Alpha <notes>' in name for name in names), names
            descriptions = page.locator('.toast .grow').all_text_contents()
            assert len(descriptions) == 2 and len(set(descriptions)) == 1, descriptions
            first_undo = page.get_by_role('button', name=names[0], exact=True)
            page.evaluate("fixture.writeError='Injected undo failure'")
            first_undo.click()
            expect(page.locator('#toast')).to_contain_text('Injected undo failure')
            expect(page.locator('.row')).to_have_count(0)
            page.evaluate('fixture.writeError=null')
            first_undo.click()
            expect(page.locator('.row[data-id="a"]')).to_have_count(1)
            expect(page.locator('.row[data-id="b"]')).to_have_count(0)
            expect(controls).to_have_count(1)
            controls.click()
            expect(page.locator('.row')).to_have_count(2)
            page.evaluate("orca.storage.set('todos', JSON.parse(sessionStorage.getItem('todos')).map(x=>({...x,done:true})))")
            page.locator('[data-act="tab"][data-value="done"]').click()
            page.locator('[data-act="clear-ask"]').click()
            page.locator('[data-act="clear-yes"]').click()
            expect(page.locator('[data-act="undo"]')).to_have_count(1)
            name = page.locator('[data-act="undo"]').get_attribute('aria-label')
            assert '2' in name and ('Deleted' in name or '删除' in name), name
            capture(page, 'undo-batch-' + language)
            page.locator('[data-act="undo"]').click()
            expect(page.locator('.row')).to_have_count(2)
        finally:
            context.close()

    def undo_concurrent(language, fail_first):
        injection = """
          fixture.undoRequests=[];
          fixture.undoWaiters=new Map();
          const original=orca.plugin.request;
          orca.plugin.request=async function(k,v,...rest) {
            if(k!=='todo.undo') return original(k,v,...rest);
            fixture.undoRequests.push(v.token);
            const error=await new Promise(resolve=>fixture.undoWaiters.set(v.token,resolve));
            fixture.undoWaiters.delete(v.token);
            return error ? {ok:false,error} : original(k,v,...rest);
          };
        """
        context, page = opened(language, injection, clock=True)
        try:
            expect(page.locator('.row')).to_have_count(2)
            remove(page, 'a')
            remove(page, 'b')
            controls = page.locator('[data-act="undo"]')
            expect(controls).to_have_count(2)
            tokens = controls.evaluate_all('(xs)=>xs.map(x=>x.dataset.value)')
            first = page.locator(f'[data-act="undo"][data-value="{tokens[0]}"]')
            second = page.locator(f'[data-act="undo"][data-value="{tokens[1]}"]')
            first.evaluate('(button)=>{button.click(); button.click()}')
            expect(first).to_be_disabled()
            expect(second).to_be_enabled()
            second.evaluate('(button)=>{button.click(); button.click()}')
            expect(first).to_be_disabled()
            expect(second).to_be_disabled()
            first.evaluate('(button)=>button.click()')
            assert page.evaluate('fixture.undoRequests') == tokens
            name = f'undo-concurrent-{language}-{"retry" if fail_first else "reverse"}'
            capture(page, name + '-pending')
            if fail_first:
                page.evaluate('token=>fixture.undoWaiters.get(token)("Injected independent undo failure")', tokens[0])
                expect(first).to_be_enabled()
                expect(second).to_be_disabled()
                expect(page.locator('#toast')).to_contain_text('Injected independent undo failure')
                expect(page.locator('.row')).to_have_count(0)
                first.click()
                expect(first).to_be_disabled()
                expect(second).to_be_disabled()
                assert page.evaluate('fixture.undoRequests') == [*tokens, tokens[0]]
            page.evaluate('token=>fixture.undoWaiters.get(token)()', tokens[1])
            expect(second).to_have_count(0)
            expect(first).to_be_disabled()
            expect(page.locator('.row[data-id="b"]')).to_have_count(1)
            expect(page.locator('.row[data-id="a"]')).to_have_count(0)
            capture(page, name + '-one-complete')
            page.evaluate('token=>fixture.undoWaiters.get(token)()', tokens[0])
            expect(controls).to_have_count(0)
            expect(page.locator('.row')).to_have_count(2)
            assert page.evaluate('fixture.undoRequests') == [*tokens, *([tokens[0]] if fail_first else [])]
            expect(page.locator('#toast')).not_to_contain_text('unknown or expired')
        finally:
            context.close()

    for key in ['todo.snapshot', 'prefs.snapshot']:
        for delayed in [False, True]:
            run(f'{key}-{"delay" if delayed else "retry"}', lambda key=key, delayed=delayed: readiness(key, delayed))
    for language in ['en', 'zh-CN']:
        run('undo-' + language, lambda language=language: undo_names(language))
        for fail_first in [False, True]:
            name = f'undo-concurrent-{language}-{"retry" if fail_first else "reverse"}'
            run(name, lambda language=language, fail_first=fail_first: undo_concurrent(language, fail_first))
    report = {'results': results, 'pageErrors': errors}
    (output / 'result.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    assert not errors and all(result['status'] == 'passed' for result in results.values()), str(output / 'result.json')
    print('PASS: 初次快照独立失败/延迟不显示任务数，重试后恢复；撤销名称包含动作和范围，独立到期且可分别恢复。')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    checks = runpy.run_path(str(args.root / 'scripts/check-panel-targets.py'))
    with sync_playwright() as driver:
        with driver.chromium.launch() as browser:
            check_feedback(browser, checks['assets'](), checks['MOCK'], checks['serve'], args.out)
