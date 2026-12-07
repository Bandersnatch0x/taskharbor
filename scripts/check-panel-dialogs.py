"""在隔离宿主替身中检查真实面板浮层，不读取个人数据或启动 Agent。"""
import argparse
import importlib.util
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
module = importlib.util.spec_from_file_location('panel_checks', ROOT / 'scripts/check-panel-targets.py')
checks = importlib.util.module_from_spec(module)
module.loader.exec_module(checks)
visual_module = importlib.util.spec_from_file_location('panel_visuals', ROOT / 'scripts/check-panel-visuals.py')
visuals = importlib.util.module_from_spec(visual_module)
visual_module.loader.exec_module(visuals)


def check_save_guard(page) -> None:
    page.locator('[data-act="screen"][data-value="tasks"]').click()
    page.locator('[data-act="edit"][data-id="refund"]').click()
    dialog = page.locator('dialog.task-dialog[open]')
    field = dialog.get_by_role('textbox', name='Task content', exact=True)
    field.fill('Pending save')
    page.evaluate('() => { fixture.writeGate=new Promise(resolve=>fixture.releaseWrite=resolve); }')
    before = page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.change").length')
    field.press('Control+Enter')
    page.wait_for_function('fixture.pending===1')
    expect(dialog.locator('[data-act="dialog-close"]')).to_be_disabled()
    page.keyboard.press('Escape')
    expect(dialog).to_be_visible()
    field.fill('Newer unsaved draft')
    expect(dialog.locator('[data-act="form-submit"]')).to_be_disabled()
    field.press('Control+Enter')
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="todo.change").length') == before + 1
    page.evaluate('fixture.releaseWrite()')
    page.wait_for_function('fixture.pending===0')
    expect(field).to_have_value('Newer unsaved draft')
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos")).find(row=>row.id==="refund").text') == '核对退款边界\nPending save'
    dialog.get_by_role('button', name='Cancel', exact=True).click()


def check_launch_guard(page) -> None:
    page.get_by_role('button', name='New Agent conversation for "核对退款边界"', exact=True).click()
    page.get_by_role('button', name='Review launch', exact=True).click()
    expect(page.get_by_role('button', name='Start new session', exact=True)).to_be_enabled()
    page.evaluate('''() => {
        fixture.launchGate=new Promise(resolve=>fixture.releaseLaunch=resolve);
        fixture.launchReply={state:'unknown',message:'Pending launch stayed unknown.'};
    }''')
    page.get_by_role('button', name='Start new session', exact=True).click()
    dialog = page.locator('dialog.task-dialog[open]')
    expect(dialog.locator('[data-act="dialog-close"]')).to_be_disabled()
    expect(dialog.locator('[data-act="row-close"]')).to_be_disabled()
    page.keyboard.press('Escape')
    expect(dialog).to_be_visible()
    assert page.evaluate('fixture.calls.filter(([kind])=>kind==="launch.submit").length') == 1
    page.evaluate('fixture.releaseLaunch()')
    expect(dialog.get_by_text('Pending launch stayed unknown.', exact=True)).to_be_visible()
    expect(dialog.get_by_role('button', name='Start new session', exact=True)).to_have_count(0)
    dialog.locator('[data-act="row-close"]').click()
    assert not page.evaluate('fixture.calls.some(([kind])=>["agent.send","agent.launch"].includes(kind))')


def check_menu_origin(page) -> None:
    page.evaluate('''async () => {
        const rows = await orca.storage.get('todos');
        await orca.storage.set('todos', rows.map(row=>row.id==='refund' ? {...row,done:true} : row));
    }''')
    page.locator('[data-act="tab"][data-value="done"]').click()
    trigger = page.locator('[data-act="menu"][data-id="refund"]')
    trigger.click()
    page.get_by_role('menuitem', name='Edit', exact=True).click()
    expect(page.locator('dialog.task-dialog[open]')).to_be_visible()
    page.keyboard.press('Escape')
    expect(trigger).to_be_focused()


def check_embedded_focus(context) -> None:
    page = context.new_page()
    page.goto(checks.ORIGIN + '/embedded-host.html')
    panel = page.frame_locator('iframe')
    expect(panel.get_by_role('button', name='New to-do', exact=True)).to_be_visible()
    frame = page.frames[1]
    frame.evaluate('rows=>sessionStorage.setItem("todos",JSON.stringify(rows))', visuals.seed())
    frame.goto(checks.ORIGIN + '/panel/index.html')
    expect(panel.locator('#list .row')).to_have_count(3)
    for kind in ['empty-add', 'filled-add', 'edit', 'launch']:
        if kind.endswith('add'):
            trigger = panel.get_by_role('button', name='New to-do', exact=True)
        elif kind == 'edit':
            trigger = panel.locator('[data-act="edit"][data-id="refund"]')
        elif kind == 'launch':
            trigger = panel.get_by_role('button', name='New Agent conversation for "核对退款边界"', exact=True)
        trigger.click()
        dialog = panel.locator('dialog.task-dialog[open]')
        if kind == 'filled-add':
            dialog.get_by_role('textbox', name='Task title', exact=True).fill('Focus regression draft')
            field = dialog.get_by_role('textbox', name='Task content', exact=True)
            field.fill('Unsaved body')
            field.evaluate('el => { window.originalDraftNode=el; el.setSelectionRange(2,5) }')
            dialog.get_by_label('Priority', exact=True).select_option('high')
            assert field.evaluate('el => el === window.originalDraftNode'), '属性更新不能重建草稿DOM'
            expect(field).to_have_value('Unsaved body')
            assert field.evaluate('el => [el.selectionStart,el.selectionEnd]') == [2,5]
            field.fill('/bu')
            expect(dialog.locator('.slash-popover')).to_be_visible()
            field.press('Tab')
            expect(dialog.locator('.slash-popover')).to_have_count(0)
            assert field.input_value().startswith('- ')
        if kind == 'launch':
            panel.get_by_role('button', name='Review launch', exact=True).click()
        first = dialog.locator('[data-act="dialog-close"]')
        last = dialog.get_by_role('button', name='Start new session', exact=True) if kind == 'launch' else dialog.locator('[data-act="form-cancel"]' if kind == 'empty-add' else '[data-act="form-submit"]')
        expect(last).to_be_enabled()
        last.focus()
        page.keyboard.press('Tab')
        expect(first).to_be_focused()
        assert frame.evaluate('document.hasFocus()'), kind
        page.keyboard.press('Shift+Tab')
        expect(last).to_be_focused()
        assert frame.evaluate('document.hasFocus()'), kind
        if kind == 'filled-add':
            field = dialog.get_by_role('textbox', name='Task title', exact=True)
            field.evaluate("el => el.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', isComposing:true, bubbles:true, cancelable:true}))")
            expect(dialog).to_be_visible()
        page.keyboard.press('Escape')
        expect(dialog).to_have_count(0)
        expect(trigger).to_be_focused()
        trigger.evaluate('el => window.returnedTrigger=el')
        frame.evaluate('''() => {
          const prefs=JSON.parse(sessionStorage.getItem('prefs')) || {};
          return orca.storage.set('prefs',{...prefs,language:prefs.language==='en'?'auto':'en'});
        }''')
        frame.wait_for_function('fixture.pending === 0')
        assert frame.evaluate('window.returnedTrigger.isConnected'), '偏好刷新须保留触发控件DOM身份'
        expect(trigger).to_be_focused()
    assert not frame.evaluate('fixture.calls.some(([kind])=>kind==="launch.submit")')
    page.close()


def run(output: Path) -> None:
    output.mkdir(parents=True, exist_ok=True)
    files = checks.assets()
    files['/embedded-host.html'] = ('text/html', '<button>Host before</button><iframe title="TaskHarbor" src="/panel/index.html" style="width:100%;height:850px"></iframe><button>Host after</button>')
    results = []
    with sync_playwright() as driver, driver.chromium.launch() as browser:
        for theme, colors in visuals.THEMES.items():
            for width in [320, 420, 760, 1280]:
                context = browser.new_context(viewport={'width': width, 'height': 900}, timezone_id='Asia/Shanghai', locale='en-US', color_scheme=theme, reduced_motion='reduce', service_workers='block')
                context.route('**/*', lambda route: checks.serve(route, files))
                context.add_init_script(checks.MOCK)
                context.add_init_script('document.addEventListener("DOMContentLoaded",()=>{document.documentElement.className=' + json.dumps(theme) + ';const colors=' + json.dumps(colors) + ';for(const [key,value] of Object.entries(colors))document.documentElement.style.setProperty("--orca-"+key,value);});')
                check_embedded_focus(context)
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.goto(checks.ORIGIN + '/panel/index.html')
                page.evaluate('rows=>sessionStorage.setItem("todos",JSON.stringify(rows))', visuals.seed())
                page.reload()
                expect(page.locator('#list .row')).to_have_count(3)
                page.evaluate('document.fonts.ready')
                page.screenshot(path=str(output / f'{theme}-{width}-tasks.png'))
                before = page.locator('#list .row').first.bounding_box()
                trigger = page.locator('[data-act="edit"][data-id="refund"]').first
                trigger.click()
                dialog = page.locator('dialog.task-dialog[open]')
                expect(dialog).to_be_visible()
                expect(dialog.get_by_role('textbox', name='Task title', exact=True)).to_be_focused()
                after = page.locator('#list .row').first.bounding_box()
                assert abs(before['height'] - after['height']) < 1, (theme, width, '编辑不能撑高原卡片')
                assert page.evaluate('document.querySelector("dialog.task-dialog").matches(":modal")'), '必须使用原生模态语义阻隔背景'
                facts = dialog.evaluate('''element => {
                    const s=getComputedStyle(element), b=element.getBoundingClientRect();
                    return {background:s.backgroundColor, opacity:s.opacity, backdrop:s.backdropFilter,
                        width:b.width,left:b.left,right:b.right,bottom:b.bottom,
                        overflow:element.scrollWidth>element.clientWidth};
                }''')
                assert facts['opacity'] == '1' and facts['backdrop'] == 'none', facts
                assert facts['background'] != 'rgba(0, 0, 0, 0)', facts
                assert not facts['background'].startswith('rgba(') or facts['background'].endswith(', 1)'), facts
                assert facts['left'] >= 0 and facts['right'] <= width + 1 and facts['bottom'] <= 901 and not facts['overflow'], facts
                submit = dialog.locator('[data-act="form-submit"]')
                expect(submit).to_be_visible()
                footer = dialog.locator('.form-actions').bounding_box()
                assert footer['y'] >= 0 and footer['y'] + footer['height'] <= 901, footer
                for _ in range(18):
                    page.keyboard.press('Tab')
                    assert dialog.evaluate('element=>document.activeElement===document.body || element.contains(document.activeElement)'), 'Tab不能落到背景控件'
                page.locator('[data-act="add-toggle"]').first.evaluate('element=>element.focus()')
                assert not page.locator('[data-act="add-toggle"]').first.evaluate('element=>element===document.activeElement'), '模态期间背景必须不可聚焦'
                page.screenshot(path=str(output / f'{theme}-{width}-edit.png'))
                page.keyboard.press('Escape')
                expect(dialog).to_have_count(0)
                expect(trigger).to_be_focused()
                page.get_by_role('button', name='New to-do', exact=True).click()
                dialog = page.locator('dialog.task-dialog[open]')
                page.evaluate('''dialog => {
                  const control=document.createElement('button');
                  control.dataset.act='done'; control.dataset.id='refund'; control.textContent='fixture control';
                  dialog.append(control); control.click(); control.remove();
                }''', dialog.element_handle())
                assert not page.evaluate('fixture.calls.some(([kind])=>kind==="todo.complete")'), 'dialog must not dispatch arbitrary descendant actions'
                dialog.get_by_role('textbox', name='Task title', exact=True).fill('Draft title')
                field = dialog.get_by_role('textbox', name='Task content', exact=True)
                field.fill('/bu')
                menu = dialog.locator('.slash-popover')
                expect(menu).to_be_visible()
                bounds = dialog.bounding_box()
                popup = menu.bounding_box()
                assert bounds['x'] <= popup['x'] and popup['x'] + popup['width'] <= bounds['x'] + bounds['width'] + 1, (bounds, popup)
                assert field.get_attribute('aria-controls') == menu.get_attribute('id')
                field.fill('/')
                options = menu.locator('[data-slash]')
                field.press('ArrowUp')
                expect(options.last).to_have_attribute('aria-selected', 'true')
                assert field.get_attribute('aria-activedescendant') == options.last.get_attribute('id')
                field.press('ArrowDown')
                expect(options.first).to_have_attribute('aria-selected', 'true')
                field.dispatch_event('keydown', {'key': 'Enter', 'isComposing': True, 'bubbles': True, 'cancelable': True})
                expect(field).to_have_value('/')
                field.press('Enter')
                expect(field).to_have_value('# ')
                expect(field).to_be_focused()
                expect(menu).to_have_count(0)
                assert field.get_attribute('aria-controls') is None
                field.fill('/bu')
                options.first.evaluate('element=>{element.dataset.slash="-1"; element.dispatchEvent(new MouseEvent("mousedown",{bubbles:true,cancelable:true}))}')
                expect(field).to_have_value('/bu')
                expect(menu).to_be_visible()
                field.fill('/bu')
                menu.locator('[data-slash]').first.click()
                expect(field).to_have_value('- ')
                expect(field).to_be_focused()
                field.fill('/bu')
                field.press('Escape')
                expect(menu).to_have_count(0)
                expect(dialog).to_be_visible()
                field.fill('')
                field.click()
                field.fill('- ')
                field.press('[')
                expect(field).to_have_value('- [ ] ')
                field.type('check')
                field.press('Enter')
                expect(field).to_have_value('- [ ] check\n- [ ] ')
                assert field.evaluate('field=>field.selectionStart===field.value.length && field.selectionEnd===field.value.length')
                page.wait_for_function("JSON.parse(sessionStorage.getItem('draft'))?.text.endsWith('- [ ] check\\n- [ ] ')")
                page.reload()
                page.get_by_role('button', name='New to-do', exact=True).click()
                dialog = page.locator('dialog.task-dialog[open]')
                field = dialog.get_by_role('textbox', name='Task content', exact=True)
                expect(field).to_have_value('- [ ] check\n- [ ] ')
                page.keyboard.press('Escape')
                expect(dialog).to_have_count(0)
                page.get_by_role('button', name='New to-do', exact=True).click()
                dialog = page.locator('dialog.task-dialog[open]')
                field = dialog.get_by_role('textbox', name='Task content', exact=True)
                tags = dialog.locator('[data-input="tags"]')
                tags.fill('输入法')
                tags.dispatch_event('keydown', {'key': 'Enter', 'isComposing': True, 'bubbles': True, 'cancelable': True})
                expect(dialog).to_be_visible()
                assert not page.evaluate('fixture.calls.some(([kind])=>kind==="todo.add")')
                field.fill('Draft retained <opaque>')
                page.evaluate('fixture.failStorageKey="todos"')
                dialog.locator('[data-act="form-submit"]').click()
                expect(dialog.get_by_role('textbox', name='Task content', exact=True)).to_have_value('Draft retained <opaque>')
                expect(dialog.locator('.toast.danger')).to_be_visible()
                dialog.locator('[data-act="toast-close"]').click()
                page.evaluate('fixture.failStorageKey=null')
                dialog.locator('[data-act="form-cancel"]').click()
                expect(page.locator('dialog.task-dialog')).to_have_count(0)
                page.get_by_role('button', name='New Agent conversation for "核对退款边界"', exact=True).click()
                expect(page.locator('dialog.task-dialog .launch-form')).to_be_visible()
                assert not page.evaluate('fixture.calls.some(([kind])=>kind==="launch.submit")')
                page.screenshot(path=str(output / f'{theme}-{width}-launch.png'))
                page.keyboard.press('Escape')
                expect(page.locator('dialog.task-dialog')).to_have_count(0)
                page.locator('[data-act="calendar-toggle"]').click()
                expect(page.locator('.calendar-drawer')).to_be_visible()
                expect(page.locator('[data-act="screen"][data-value="tasks"]')).to_have_attribute('aria-pressed', 'true')
                page.screenshot(path=str(output / f'{theme}-{width}-calendar.png'))
                page.locator('[data-act="calendar-panel-toggle"]').click()
                expect(page.locator('.calendar-drawer')).to_have_count(0)
                expect(page.locator('#list .row')).to_have_count(3)
                page.locator('[data-act="screen"][data-value="review"]').click()
                expect(page.locator('[data-act="activity-toggle"]')).to_be_visible()
                expect(page.locator('.review-metric')).to_have_count(6)
                page.screenshot(path=str(output / f'{theme}-{width}-review.png'))
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth'), (theme, width, '横向溢出')
                check_save_guard(page)
                check_launch_guard(page)
                check_menu_origin(page)
                assert not errors, errors
                results.append({'theme': theme, 'width': width, 'status': 'passed'})
                context.close()
    (output / 'result.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'PASS: {len(results)} 组实底弹窗、焦点隔离、草稿与五屏呈现检查。')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=ROOT / '.scratch/0034-ui-implementation/dialogs')
    run(parser.parse_args().out)
