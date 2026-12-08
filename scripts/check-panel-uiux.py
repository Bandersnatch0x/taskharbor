"""在真实面板 bundle 上回归 UX-01..05，不连接真实宿主或用户存储。"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('visual', ROOT / 'scripts/check-panel-visuals.py')
visual = importlib.util.module_from_spec(spec)
spec.loader.exec_module(visual)
checks = visual.checks
LONG_TAG = 'unbrokentag' * 24
LONG_TITLE = '长列表名称 Mixed list title ' * 6


def check_notices(page, output: Path, prefix: str, language: str) -> dict:
    page.clock.install(time='2026-12-08T00:00:00Z')
    page.clock.pause_at('2026-12-08T00:00:01Z')
    page.evaluate('sessionStorage.setItem("todos", "[]")')
    page.reload()
    expect(page.locator('.row')).to_have_count(0)
    message = '已导入 2 项任务。' if language == 'zh-CN' else 'Imported 2 to-dos.'

    def import_tasks(batch: str) -> None:
        backup = {'format': 'taskharbor', 'version': 1, 'lists': [], 'todos': [
            {'id': batch + str(index), 'text': 'Notice fixture ' + batch + str(index), 'done': False, 'createdAt': index}
            for index in range(2)
        ]}
        page.locator('#import-file').set_input_files({'name': 'notices.json', 'mimeType': 'application/json', 'buffer': json.dumps(backup).encode('utf-8')})

    import_tasks('first')
    expect(page.locator('.row')).to_have_count(2)
    expect(page.locator('#toast').get_by_text(message, exact=True)).to_have_count(1)
    page.screenshot(path=str(output / f'{prefix}-notice-single.png'))
    expect(page.locator('.toast[role="status"]')).to_have_count(1)
    expect(page.locator('.toast-duration')).to_have_text('9s')
    page.clock.run_for(2000)
    expect(page.locator('.toast-duration')).to_have_text('7s')
    import_tasks('second')
    expect(page.locator('.row')).to_have_count(4)
    expect(page.locator('#toast').get_by_text(message, exact=True)).to_have_count(2)
    expect(page.locator('.toast[role="status"]')).to_have_count(2)
    expect(page.locator('.toast-duration')).to_have_text(['7s', '9s'])
    facts = page.locator('.toast').evaluate_all('''rows => rows.map(row => {
        const box = el => {const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,height:r.height}};
        return {row:box(row),message:box(row.querySelector('.grow')),undo:box(row.querySelector('[data-act="undo"]')),duration:box(row.querySelector('.toast-duration')),close:box(row.querySelector('[data-act="toast-close"]')),client:row.clientWidth,scroll:row.scrollWidth};
    })''')
    for fact in facts:
        assert fact['scroll'] <= fact['client'], fact
        assert all(abs(fact['message']['y'] + fact['message']['height'] / 2 - fact[key]['y'] - fact[key]['height'] / 2) < 2 for key in ['undo', 'duration', 'close']), fact
        assert fact['row']['right'] <= page.viewport_size['width'], fact
    assert facts[1]['row']['y'] >= facts[0]['row']['bottom'], facts
    names = page.locator('[data-act="undo"]').evaluate_all('buttons=>buttons.map(button=>button.getAttribute("aria-label"))')
    assert len(set(names)) == 2, names
    page.screenshot(path=str(output / f'{prefix}-notice-stacked.png'))
    page.locator('[data-act="undo"]').first.focus()
    page.keyboard.press('Tab')
    expect(page.locator('[data-act="toast-close"]').first).to_be_focused()
    page.keyboard.press('Enter')
    expect(page.locator('.toast')).to_have_count(1)
    expect(page.locator('.toast-duration')).to_have_text('9s')
    page.locator('[data-act="undo"]').focus()
    page.keyboard.press('Enter')
    expect(page.locator('.row')).to_have_count(2)
    expect(page.locator('.toast')).to_have_count(0)
    import_tasks('third')
    expect(page.locator('.row')).to_have_count(4)
    expect(page.locator('.toast-duration')).to_have_text('9s')
    page.clock.run_for(8000)
    expect(page.locator('.toast-duration')).to_have_text('1s')
    page.clock.run_for(999)
    expect(page.locator('.toast')).to_have_count(1)
    page.clock.run_for(1)
    expect(page.locator('.toast')).to_have_count(0)
    page.locator('#import-file').set_input_files({'name': 'empty.md', 'mimeType': 'text/markdown', 'buffer': b''})
    expect(page.locator('.toast')).to_have_count(1)
    expect(page.locator('.toast-duration')).to_have_count(0)
    page.clock.run_for(3999)
    expect(page.locator('.toast')).to_have_count(1)
    page.clock.run_for(1)
    expect(page.locator('.toast')).to_have_count(0)
    return {'singleVisibleMessages': 1, 'stackedVisibleMessages': 2, 'countdown': [9, 7, 1], 'ordinaryNoticeMs': 4000, 'undoNoticeMs': 9000, 'keyboardUndoAndDismiss': True, 'layout': facts}


def run(output: Path, strict: bool = True) -> None:
    output.mkdir(parents=True, exist_ok=True)
    files = checks.assets()
    results = []
    errors = []
    with sync_playwright() as driver, driver.chromium.launch() as browser:
        for theme in ['light', 'dark']:
            for width in [360, 586]:
                for language in ['zh-CN', 'en']:
                    prefix = f'{theme}-{width}-{language}'
                    with browser.new_context(viewport={'width': width, 'height': 900}, timezone_id='Asia/Shanghai', locale='en-US', color_scheme=theme, reduced_motion='reduce', service_workers='block') as context:
                        context.route('**/*', lambda route: checks.serve(route, files))
                        context.add_init_script(checks.MOCK)
                        context.add_init_script('document.addEventListener("DOMContentLoaded",()=>{document.documentElement.className=' + json.dumps(theme) + ';for(const[k,v]of Object.entries(' + json.dumps(visual.THEMES[theme]) + '))document.documentElement.style.setProperty("--orca-"+k,v)})')
                        page = context.new_page()
                        page.on('pageerror', lambda error: errors.append(str(error)))
                        page.goto(checks.ORIGIN + '/panel/index.html')
                        rows = [{'id': 'long', 'text': '长标题中文 English ' + 'TitleWithoutBreak' * 12 + '\n' + '正文 mixed ' * 12, 'done': False, 'createdAt': 1, 'tags': ['正常标签', LONG_TAG]}]
                        page.evaluate('([rows,language,title])=>{sessionStorage.setItem("todos",JSON.stringify(rows));sessionStorage.setItem("prefs",JSON.stringify({language,lists:[{id:"default",title}],sort:"manual"}));}', [rows, language, LONG_TITLE])
                        page.reload()
                        expect(page.locator('.row')).to_have_count(1)
                        page.evaluate('document.fonts.ready')
                        facts = page.evaluate('''() => {
                            const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
                            const app=document.querySelector('#app'),row=document.querySelector('.row'),rename=document.querySelector('[data-act="title-edit"]');
                            return {app:{clientWidth:app.clientWidth,scrollWidth:app.scrollWidth},row:box(row),tags:[...document.querySelectorAll('.chip')].map(box),rename:{...box(rename),whiteSpace:getComputedStyle(rename).whiteSpace}};
                        }''')
                        results.append({'case': prefix, 'issue': 'UX-01', 'passed': facts['app']['scrollWidth'] == facts['app']['clientWidth'] and all(tag['right'] <= facts['row']['right'] for tag in facts['tags']), 'facts': facts})
                        results.append({'case': prefix, 'issue': 'UX-02', 'passed': facts['rename']['h'] <= 32 and facts['rename']['whiteSpace'] == 'nowrap', 'facts': facts['rename']})
                        page.screenshot(path=str(output / f'{prefix}-long-text-tags.png'))
                        page.locator('.chip').filter(has_text=LONG_TAG).click()
                        expect(page.locator('.row')).to_have_count(1)
                        assert page.locator('.chip').filter(has_text=LONG_TAG).get_attribute('data-value') == LONG_TAG
                        page.locator('[data-act="title-edit"]').focus()
                        page.keyboard.press('Enter')
                        expect(page.locator('[data-input="title"]')).to_have_value(LONG_TITLE[:40].rstrip())
                        page.keyboard.press('Escape')
                        page.locator('[data-act="lists-toggle"]').focus()
                        page.keyboard.press('Enter')
                        expect(page.locator('.lists-popover')).to_be_visible()
                        page.keyboard.press('Escape')

                        page.locator('[data-act="screen"][data-value="review"]').click()
                        expect(page.locator('.review-metrics')).to_be_visible()
                        for name, message in [('long-error', 'Disk offline ' + 'unbroken' * 180), ('chinese-error', '诊断内容不可用，保留原文。' * 100), ('path-error', '/synthetic/diagnostics/' * 100), ('short-error', 'Disk offline')]:
                            page.evaluate('message=>{fixture.reviewError=message}', message)
                            page.locator('[data-act="pick-review-mode-toggle"]').click()
                            page.locator('[data-act="pick-review-mode"][aria-checked="false"]').click()
                            expect(page.locator('.review-panel [role="alert"]')).to_contain_text(message)
                            facts = page.evaluate('''() => {
                                const retry=document.querySelector('[data-act="review-refresh"]'),details=document.querySelector('.review-diagnostic'),r=retry.getBoundingClientRect();
                                return {retryY:r.y,retryBottom:r.bottom,viewport:innerHeight,diagnostic:details?{height:details.clientHeight,scrollHeight:details.scrollHeight,text:details.textContent,tabIndex:details.tabIndex}:null};
                            }''')
                            details = facts['diagnostic']
                            passed = 0 <= facts['retryY'] and facts['retryBottom'] < 900 and details is not None and details['height'] <= 192 and message in details['text'] and details['tabIndex'] == 0
                            results.append({'case': prefix + '-' + name, 'issue': 'UX-03', 'passed': passed, 'facts': facts})
                            expect(page.locator('.review-metrics')).to_have_count(0)
                            for button in page.locator('[data-act="review-export"]').all():
                                expect(button).to_be_disabled()
                            if name == 'long-error':
                                page.screenshot(path=str(output / f'{prefix}-review-long-error.png'))
                                if details:
                                    diagnostic = page.locator('.review-diagnostic')
                                    diagnostic.focus()
                                    page.keyboard.press('Control+End')
                                    page.wait_for_function('document.querySelector(".review-diagnostic").scrollTop > 0')
                        page.evaluate('() => {fixture.reviewError=null;fixture.reviewGate=new Promise(resolve=>fixture.releaseReview=resolve)}')
                        page.locator('[data-act="review-refresh"]').click()
                        expect(page.locator('.review-panel [role="status"]')).to_be_visible()
                        expect(page.locator('.review-metrics')).to_have_count(0)
                        page.evaluate('fixture.releaseReview()')
                        expect(page.locator('.review-metrics')).to_be_visible()
                        page.locator('[data-act="screen"][data-value="tasks"]').click()
                        page.locator('#header [data-act="add-toggle"]').click()
                        field = page.locator('[data-input="task-title"]')
                        for value in ['', 'Valid title', '', '   ']:
                            field.fill(value)
                            field.blur()
                            if value.strip():
                                expect(page.locator('[data-act="form-submit"]')).to_be_enabled()
                                continue
                            label = field.locator('xpath=ancestor::label').inner_text()
                            facts = {'label': label, 'invalid': field.get_attribute('aria-invalid'), 'required': field.get_attribute('required'), 'disabled': page.locator('[data-act="form-submit"]').is_disabled()}
                            results.append({'case': prefix + '-add-' + repr(value), 'issue': 'UX-04', 'passed': ('必填' in label if language == 'zh-CN' else 'required' in label.lower()) and facts['invalid'] == 'true' and facts['required'] is not None and facts['disabled'], 'facts': facts})
                        page.screenshot(path=str(output / f'{prefix}-required-title.png'))
                        page.keyboard.press('Escape')
                        page.locator('[data-act="edit"]').click()
                        field = page.locator('[data-input="task-title"]')
                        field.fill('')
                        label = field.locator('xpath=ancestor::label').inner_text()
                        results.append({'case': prefix + '-edit-empty', 'issue': 'UX-04', 'passed': field.get_attribute('aria-invalid') == 'true' and ('必填' in label if language == 'zh-CN' else 'required' in label.lower()), 'facts': {'label': label, 'invalid': field.get_attribute('aria-invalid')}})
                        field.fill('Restored title')
                        expect(page.locator('[data-act="form-submit"]')).to_be_enabled()
                        page.keyboard.press('Escape')
                        page.evaluate('sessionStorage.setItem("todos",JSON.stringify([{id:"a",text:"Alpha",done:false,createdAt:1},{id:"b",text:"Beta",done:false,createdAt:2}]))')
                        page.reload()
                        expect(page.locator('.row')).to_have_count(2)
                        facts = page.locator('.row').first.evaluate('''row=>{
                            const mid=e=>{const r=e.getBoundingClientRect();return {y:r.y,h:r.height,center:r.y+r.height/2}};
                            return {grip:mid(row.querySelector('.grip')),menu:mid(row.querySelector('[data-act="menu"]')),commands:mid(row.querySelector('.record-commands'))};
                        }''')
                        results.append({'case': prefix, 'issue': 'UX-05', 'passed': abs(facts['grip']['center']-facts['menu']['center']) < 1 and abs(facts['grip']['center']-facts['commands']['center']) < 1, 'facts': facts})
                        page.screenshot(path=str(output / f'{prefix}-task-actions.png'))
                        grip = page.locator('[data-drag="a"]')
                        grip.focus()
                        page.keyboard.press('ArrowDown')
                        expect(page.locator('.row').first).to_have_attribute('data-id', 'b')
                        expect(grip).to_be_focused()
                        target = page.locator('.row[data-id="b"]')
                        page.locator('[data-drag="a"]').drag_to(target, target_position={'x': 20, 'y': 3})
                        expect(page.locator('.row').first).to_have_attribute('data-id', 'a')
                        page.locator('[data-id="a"] [data-act="menu"]').click()
                        expect(page.locator('.row-popover')).to_be_visible()
                        page.keyboard.press('Escape')
                        expect(page.locator('[data-id="a"] [data-act="menu"]')).to_be_focused()
                        assert not page.evaluate('fixture.calls.some(([name])=>["agent.launch","agent.send","terminal.sendText","workspace.open","launch.submit"].includes(name))')
                        page.evaluate('sessionStorage.setItem("todos",JSON.stringify([{id:"a",text:"Alpha",done:false,createdAt:1}]))')
                        page.reload()
                        expect(page.locator('.row')).to_have_count(1)
                        page.screenshot(path=str(output / f'{prefix}-single-task.png'))
                        results.append({'case': prefix, 'issue': 'NOTICE', 'passed': True, 'facts': check_notices(page, output, prefix, language)})
    report = {'surface': 'production bundle / isolated host fixture', 'files': {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest() for name in ['panel/build/app.js', 'panel/panel.css', 'panel/build/controls.css']}, 'results': results, 'pageErrors': errors}
    (output / 'evidence.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    failed = [row for row in results if not row['passed']]
    print(json.dumps({'checks': len(results), 'failed': len(failed), 'failedIssues': sorted({row['issue'] for row in failed}), 'pageErrors': errors, 'evidence': str(output)}, ensure_ascii=False))
    if strict:
        assert not failed and not errors, 'UX 回归失败，详见 evidence.json'


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--probe', action='store_true', help='记录修复前测量，不提前中止')
    args = parser.parse_args()
    run(args.out.resolve(), not args.probe)
