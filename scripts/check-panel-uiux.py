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
                            mode = page.locator('[data-input="review-mode"]')
                            mode.select_option('day' if mode.input_value() == 'week' else 'week')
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
