"""用真实面板验证0035至0038；只连接隔离替身，不读取个人存储。"""
import argparse
import importlib.util
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('checks', ROOT / 'scripts/check-panel-targets.py')
checks = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checks)
visual_spec = importlib.util.spec_from_file_location('visuals', ROOT / 'scripts/check-panel-visuals.py')
visuals = importlib.util.module_from_spec(visual_spec)
visual_spec.loader.exec_module(visuals)


def field(page, name: str):
    return page.locator(f'dialog [data-input="{name}"]')


def check_form(page, output: Path, name: str) -> None:
    page.locator('#header [data-act="add-toggle"]').click()
    title, content, acceptance = [field(page, key) for key in ['task-title', 'text', 'acceptance']]
    expect(title).to_be_focused()
    for selector in ['[data-act="form-preview"]', '[data-input="deadline-mode"]', '[data-input="completion-policy"]']:
        expect(page.locator(selector)).to_have_count(0)
    assert 'Ctrl/⌘' not in page.locator('dialog .form-actions').inner_text()
    title.fill('Separate title <safe>')
    content.fill('Details\n\n- [ ] Preserve all lines <script>')
    acceptance.fill('- [ ] Save and reload\n- [ ] Keep criteria <img>')
    page.wait_for_function('JSON.parse(sessionStorage.getItem("draft"))?.acceptance?.includes("Keep criteria")')
    page.reload()
    page.locator('#header [data-act="add-toggle"]').click()
    expect(title).to_have_value('Separate title <safe>')
    expect(content).to_have_value('Details\n\n- [ ] Preserve all lines <script>')
    expect(acceptance).to_have_value('- [ ] Save and reload\n- [ ] Keep criteria <img>')
    assert 'Asia/Shanghai' not in page.locator('dialog').inner_text()
    priority = page.locator('dialog [data-act="pick-priority-toggle"]')
    for key, control in [('priority', priority), *[(key, field(page, key)) for key in ['task-title', 'text', 'acceptance', 'deadline-local']]]:
        facts = control.evaluate('''el=>{
            const s=getComputedStyle(el); return {height:s.height,radius:s.borderTopLeftRadius,
                opacity:s.opacity,padding:s.paddingLeft,background:s.backgroundColor};
        }''')
        assert facts['radius'] == '8px' and facts['padding'] == '12px', (key, facts)
        if key not in ['text', 'acceptance']:
            assert facts['height'] == '36px', (key, facts)
        assert not facts['background'].startswith('rgba('), (key, facts)
    title.focus()
    assert title.evaluate('el=>getComputedStyle(el).boxShadow').endswith('0px 0px 0px 3px')
    regular_ring = title.evaluate('el=>getComputedStyle(el).boxShadow')
    title.evaluate('el=>el.setAttribute("aria-invalid","true")')
    invalid_ring = title.evaluate('el=>getComputedStyle(el).boxShadow')
    assert invalid_ring != regular_ring and invalid_ring.endswith('0px 0px 0px 3px')
    title.evaluate('el=>el.removeAttribute("aria-invalid")')
    priority.evaluate('el=>el.disabled=true')
    assert priority.evaluate('el=>getComputedStyle(el).opacity') == '0.5'
    priority.evaluate('el=>el.disabled=false')
    page.screenshot(path=str(output / f'{name}-form.png'))
    page.evaluate('fixture.writeError="Isolated save failed"')
    acceptance.press('Control+Enter')
    expect(page.locator('dialog .toast.danger')).to_contain_text('Isolated save failed')
    expect(title).to_have_value('Separate title <safe>')
    expect(content).to_contain_text('Preserve all lines')
    expect(acceptance).to_contain_text('Keep criteria')
    page.locator('[data-act="toast-close"]').click()
    page.evaluate('fixture.writeError=null')
    acceptance.press('Control+Enter')
    expect(page.locator('dialog')).to_have_count(0)
    saved = page.evaluate('JSON.parse(sessionStorage.getItem("todos")).find(t=>t.text.startsWith("Separate title"))')
    assert saved['text'] == 'Separate title <safe>\nDetails\n\n- [ ] Preserve all lines <script>'
    assert saved['acceptance'] == '- [ ] Save and reload\n- [ ] Keep criteria <img>'
    assert saved['completionPolicy'] == 'manual'
    page.locator(f'[data-act="edit"][data-id="{saved["id"]}"]').click()
    expect(acceptance).to_have_value(saved['acceptance'])
    content.fill('\nDetails after a blank line')
    acceptance.fill('\nCriteria after a blank line')
    checks.pick_value(page, 'priority', 'high')
    expect(content).to_have_value('\nDetails after a blank line')
    expect(acceptance).to_have_value('\nCriteria after a blank line')
    acceptance.fill('')
    page.locator('[data-act="form-submit"]').click()
    expect(page.locator('dialog')).to_have_count(0)
    updated = page.evaluate('JSON.parse(sessionStorage.getItem("todos")).find(t=>t.text.startsWith("Separate title"))')
    assert updated['text'] == 'Separate title <safe>\n\nDetails after a blank line'
    assert updated['priority'] == 'high'
    assert 'acceptance' not in updated


def check_overlays(page, output: Path, name: str) -> None:
    page.locator('[data-act="calendar-toggle"]').click()
    calendar = page.locator('.calendar-layout')
    before = calendar.bounding_box()
    for act, identity in [('activity-toggle', 'activity-popover'), ('reminders-toggle', 'reminders-popover')]:
        trigger = page.locator(f'[data-act="{act}"][aria-expanded]')
        trigger.click()
        popup = page.locator('#' + identity)
        expect(popup).to_be_visible()
        if act == 'activity-toggle':
            expect(popup.locator('[data-act="activity-refresh"]')).to_be_enabled()
        assert popup.evaluate('el=>el.matches(":popover-open")')
        after = calendar.bounding_box()
        assert abs(before['height'] - after['height']) < 1 and abs(before['y'] - after['y']) < 1
        facts = popup.evaluate('''el=>{const b=el.getBoundingClientRect(),s=getComputedStyle(el);
            return {left:b.left,right:b.right,bottom:b.bottom,bg:s.backgroundColor,blur:s.backdropFilter,opacity:s.opacity};}''')
        assert facts['left'] >= 0 and facts['right'] <= page.viewport_size['width'] + 1
        assert facts['bottom'] <= page.viewport_size['height'] and not facts['bg'].startswith('rgba(')
        assert facts['blur'] == 'none' and facts['opacity'] == '1'
        page.screenshot(path=str(output / f'{name}-{identity}.png'))
        page.keyboard.press('Escape')
        expect(popup).to_have_count(0)
        expect(trigger).to_be_focused()
        trigger.click()
        expect(popup).to_be_visible()
        page.locator('[data-act="screen"][data-value="review"]').focus()
        expect(popup).to_be_visible()
        page.keyboard.press('Escape')
        expect(popup).to_have_count(0)
        expect(trigger).to_be_focused()
    scope = page.locator('[data-act="pick-scope-toggle"]')
    scope.click()
    expect(page.locator('.picker-popover')).to_be_visible()
    assert '/fixture/' not in page.locator('.picker-popover').inner_text()
    page.keyboard.press('Escape')
    expect(scope).to_be_focused()
    page.locator('[data-act="calendar-panel-toggle"]').click()


def check_menu_exclusion(page) -> None:
    for menu in ['filter-toggle', 'settings-toggle', 'lists-toggle', 'pick-scope-toggle']:
        for center in ['activity-toggle', 'reminders-toggle']:
            trigger = page.locator(f'[data-act="{menu}"][aria-expanded]')
            trigger.click()
            expect(page.locator('.popover')).to_be_visible()
            center_trigger = page.locator(f'[data-act="{center}"][aria-expanded]')
            center_trigger.focus()
            center_trigger.press('Enter')
            expect(page.locator('.center-popover')).to_be_visible()
            expect(page.locator('.popover')).to_have_count(0)
            expect(trigger).to_have_attribute('aria-expanded', 'false')
            page.keyboard.press('Escape')
    page.locator('[data-act="screen"][data-value="review"]').click()
    page.locator('[data-act="pick-scope-toggle"]').click()
    expect(page.locator('.picker-popover')).to_be_visible()
    page.locator('[data-act="activity-toggle"][aria-expanded]').click()
    expect(page.locator('.picker-popover')).to_have_count(0)
    page.keyboard.press('Escape')
    page.locator('[data-act="screen"][data-value="tasks"]').click()


def check_launch(page, output: Path, name: str) -> None:
    page.locator('[data-act="launch"][data-id="project-bound"]').click()
    workspace = page.locator('dialog [data-act="pick-launch-workspace-toggle"]')
    workspace.click()
    expect(page.locator('dialog [data-act="pick-launch-workspace"][aria-checked="true"]')).to_have_attribute('data-value', '["local","single","identity:single"]')
    page.keyboard.press('Escape')
    assert '/fixture/' not in workspace.inner_text()
    assert not page.evaluate('fixture.calls.some(([kind])=>kind==="launch.submit")')
    page.screenshot(path=str(output / f'{name}-launch.png'))
    page.keyboard.press('Escape')
    page.locator('[data-act="screen"][data-value="review"]').click()
    expect(page.locator('.review-summary')).to_be_visible()
    expect(page.locator('[data-act="review-step"], [data-act="review-today"], .review-heading > p:not(.review-summary)')).to_have_count(0)
    expect(page.locator('.review-metric')).to_have_count(6)
    expect(page.locator('.review-notice')).to_be_visible()
    page.screenshot(path=str(output / f'{name}-review.png'))


def run(output: Path) -> None:
    output.mkdir(parents=True, exist_ok=True)
    files = checks.assets()
    results = []
    with sync_playwright() as driver, driver.chromium.launch() as browser:
        for theme, colors in visuals.THEMES.items():
            for width in [320, 420, 760, 1280]:
                for language in ['en', 'zh-CN']:
                    name = f'{theme}-{width}-{language}'
                    context = browser.new_context(viewport={'width': width, 'height': 900}, timezone_id='Asia/Shanghai', locale='en-US', color_scheme=theme, reduced_motion='reduce', service_workers='block')
                    context.route('**/*', lambda route: checks.serve(route, files))
                    context.add_init_script(checks.MOCK)
                    context.add_init_script('fixture.projects.push({id:"single",name:"Fixture project",hostId:"local",path:"/fixture/project",kind:"git",workspaces:[{id:"identity:single",name:"main",path:"/fixture/project/main",branch:"main",kind:"worktree",uniqueId:true}]});')
                    context.add_init_script('document.addEventListener("DOMContentLoaded",()=>{document.documentElement.className=' + json.dumps(theme) + ';for(const [key,value] of Object.entries(' + json.dumps(colors) + '))document.documentElement.style.setProperty("--orca-"+key,value);});')
                    page = context.new_page()
                    errors = []
                    page.on('pageerror', lambda error: errors.append(str(error)))
                    page.goto(checks.ORIGIN + '/panel/index.html')
                    page.evaluate('language=>{sessionStorage.setItem("prefs",JSON.stringify({language}));sessionStorage.setItem("todos",JSON.stringify([{id:"project-bound",text:"Fixture task",createdAt:1,done:false,binding:{kind:"project",hostId:"local",projectId:"single",projectName:"Fixture project"}}]));}', language)
                    page.reload()
                    check_form(page, output, name)
                    check_overlays(page, output, name)
                    check_menu_exclusion(page)
                    check_launch(page, output, name)
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth')
                    assert not errors, errors
                    results.append({'theme': theme, 'width': width, 'language': language, 'status': 'passed'})
                    context.close()
    (output / 'result.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'PASS: {len(results)} 组录入简化、Orca原子状态、浮层不挤压和安全预选。')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=ROOT / '.scratch/0035-ui-simplification/screens')
    run(parser.parse_args().out)
