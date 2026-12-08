"""Compare the real bundle's pickers in isolated browser fixtures."""
import argparse
import base64
import hashlib
import importlib.util
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('picker_visuals', ROOT / 'scripts/check-panel-visuals.py')
visual = importlib.util.module_from_spec(spec)
spec.loader.exec_module(visual)

TRIGGER = ['height', 'font-family', 'font-size', 'font-weight', 'line-height', 'padding', 'border', 'border-radius', 'background-color', 'color', 'box-shadow', 'outline', 'gap', 'opacity', 'cursor']
MENU = ['background-color', 'color', 'border', 'border-radius', 'padding', 'box-shadow', 'max-height', 'overflow-y']
ITEM = ['min-height', 'font-family', 'font-size', 'line-height', 'padding', 'border-radius', 'background-color', 'color', 'outline', 'opacity', 'gap']
VALUE = ['white-space', 'overflow', 'text-overflow', 'min-width']
ORDER = {'newest': ['b', 'c', 'a'], 'oldest': ['a', 'c', 'b'], 'manual': ['a', 'b', 'c'], 'priority': ['b', 'c', 'a'], 'due': ['b', 'a', 'c']}
FIELD_NAMES = {
    'priority': ('Priority', '优先级'), 'remind-before': ('Reminder timing', '提醒时间'), 'deadline-offset': ('UTC offset', 'UTC 偏移'),
    'launch-project': ('Launch Project', '启动项目'), 'launch-workspace': ('Launch Worktree', '启动工作区'), 'launch-agent': ('Launch Agent', '启动 Agent'),
    'move-destination': ('Move to list', '移至列表'), 'review-mode': ('Review period', '回顾周期'),
}


def styles(locator, properties):
    return locator.evaluate('(el,keys)=>Object.fromEntries(keys.map(key=>[key,getComputedStyle(el).getPropertyValue(key)]))', properties)


def visible_ids(page):
    return page.locator('.rows .row').evaluate_all('(rows)=>rows.map(row=>row.dataset.id)')


def check_requests(page, result):
    calls = page.evaluate('fixture.calls')
    unexpected = [call for call in calls if (call[0].startswith('launch.') and call[0] != 'launch.list') or call[0] in {'todo.change', 'workspace.open'}]
    assert not unexpected, unexpected
    result['requestKinds'] = sorted(set(result.get('requestKinds', [])) | {call[0] for call in calls})


def picker(page, field):
    return page.locator(f'button[data-act="pick-{field}-toggle"]')


def picker_item(page, field, value):
    return page.locator(f'.picker-popover [data-act="pick-{field}"][data-value={json.dumps(value)}]')


def crop_picker(page, trigger, menu):
    field = trigger.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " form-field ")][1]').bounding_box()
    popup = menu.bounding_box()
    left = max(0, min(field['x'], popup['x']) - 8)
    top = max(0, min(field['y'], popup['y']) - 8)
    right = min(page.viewport_size['width'], max(field['x'] + field['width'], popup['x'] + popup['width']) + 8)
    bottom = min(page.viewport_size['height'], max(field['y'] + field['height'], popup['y'] + popup['height']) + 8)
    return page.screenshot(clip={'x': left, 'y': top, 'width': right - left, 'height': bottom - top})


def save_comparison(page, path, captures):
    encoded = page.evaluate('''async captures => {
        const images = await Promise.all(captures.map(async ([label, data]) => {
            const image = new Image(); image.src = 'data:image/png;base64,' + data; await image.decode(); return {label, image};
        }));
        const canvas = document.createElement('canvas'), context = canvas.getContext('2d'), gap = 10, caption = 22;
        const width = Math.max(...images.map(({image}) => image.width));
        const rows = [images.slice(0, 3), images.slice(3, 6), images.slice(6)];
        canvas.width = 3 * width + 4 * gap;
        canvas.height = rows.reduce((height, row) => height + Math.max(...row.map(({image}) => image.height)) + gap + caption, gap);
        const body = getComputedStyle(document.body);
        context.fillStyle = body.backgroundColor; context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = body.color; context.font = `600 13px ${body.fontFamily}`;
        let y = gap;
        for (const row of rows) {
            row.forEach(({label, image}, i) => {
                const x = gap + i * (width + gap);
                context.fillText(label, x + 8, y + 15);
                context.drawImage(image, x, y + caption);
            });
            y += Math.max(...row.map(({image}) => image.height)) + gap + caption;
        }
        return canvas.toDataURL('image/png').split(',')[1];
    }''', [(label, base64.b64encode(capture).decode('ascii')) for label, capture in captures])
    path.write_bytes(base64.b64decode(encoded))


def check_converted_pickers(page, output, name, language, baseline):
    menu = page.locator('.picker-popover[role="menu"]')
    scope = picker(page, 'scope')
    chinese = language == 'zh-CN'
    scope.press('Enter')
    captures = [('范围' if chinese else 'Scope', crop_picker(page, scope, menu))]
    page.keyboard.press('Escape')
    measurements = {}
    expect(page.locator('select')).to_have_count(0)

    def compare(field):
        trigger = picker(page, field)
        label = FIELD_NAMES[field][chinese]
        expect(page.locator('select')).to_have_count(0)
        expect(trigger).to_have_attribute('aria-haspopup', 'menu')
        value_before = trigger.inner_text()
        expect(trigger).to_have_accessible_name(f'{label}: {value_before}')
        trigger.scroll_into_view_if_needed()
        page.mouse.move(1, 1)
        trigger.evaluate('el=>el.blur()')
        closed = styles(trigger, TRIGGER)
        assert closed == baseline['trigger']['scope']['closed'], (field, closed, baseline['trigger']['scope']['closed'])
        assert styles(trigger.locator('.scope-value'), VALUE) == baseline['trigger']['scope']['value'], field
        assert styles(trigger.locator('svg.icon'), ['width', 'height', 'stroke-width']) == baseline['trigger']['scope']['arrow'], field
        trigger.focus()
        page.keyboard.press('ArrowRight')
        focused = styles(trigger, TRIGGER)
        assert focused == baseline['trigger']['scope']['focus'], (field, focused, baseline['trigger']['scope']['focus'])
        page.keyboard.press('Enter')
        expect(trigger).to_have_attribute('aria-expanded', 'true')
        expect(menu).to_have_accessible_name(label)
        expect(menu).to_have_attribute('id', trigger.get_attribute('aria-controls'))
        selected = menu.get_by_role('menuitemradio', checked=True)
        other = menu.get_by_role('menuitemradio', checked=False).first
        expect(selected).to_be_focused()
        expect(selected.locator('.tick svg')).to_have_count(1)
        expect(other.locator('.tick svg')).to_have_count(0)
        record = {'trigger': closed, 'focus': focused, 'container': styles(menu, MENU), 'selected': styles(selected, ITEM), 'unselected': styles(other, ITEM)}
        for part in ['container', 'selected', 'unselected']:
            assert record[part] == baseline['menus']['scope'][part], (field, part, record[part], baseline['menus']['scope'][part])
        assert menu.evaluate('el=>{const r=el.getBoundingClientRect();return [r.top + 8,r.bottom - 8].every(y=>el.contains(document.elementFromPoint(r.left + 8,y)))}'), field
        captures.append((label, crop_picker(page, trigger, menu)))
        record['options'] = menu.get_by_role('menuitemradio').all_text_contents()
        measurements[field] = record
        page.keyboard.press('Escape')
        expect(menu).to_have_count(0)
        expect(trigger).to_be_focused()
        expect(trigger).to_have_text(value_before)

    page.locator('.task-entry-toolbar [data-act="add-toggle"]').click()
    dialog = page.locator('dialog[open]')
    priority = picker(page, 'priority')
    due = dialog.locator('[data-input="deadline-local"]')
    expect(due).to_have_attribute('type', 'datetime-local')
    expect(priority, 'Priority must use the same menu as Scope').to_be_visible(timeout=2000)
    due.focus()
    for _ in range(8):
        page.keyboard.press('Tab')
        if priority.evaluate('el=>document.activeElement===el'):
            break
    expect(priority).to_be_focused()
    compare('priority')
    assert measurements['priority']['options'] == (['无优先级', '紧急', '高', '中', '低'] if chinese else ['No priority', 'Urgent', 'High', 'Medium', 'Low'])
    page.keyboard.press('Space')
    expect(picker_item(page, 'priority', 'none')).to_be_focused()
    page.keyboard.press('ArrowDown')
    expect(picker_item(page, 'priority', 'urgent')).to_be_focused()
    page.keyboard.press('ArrowDown')
    expect(picker_item(page, 'priority', 'high')).to_be_focused()
    page.keyboard.press('Enter')
    expect(menu).to_have_count(0)
    expect(priority).to_be_focused()
    expect(priority).to_have_text('高' if chinese else 'High')
    page.keyboard.press('Enter')
    page.keyboard.press('ArrowUp')
    expect(picker_item(page, 'priority', 'urgent')).to_be_focused()
    page.keyboard.press('Escape')
    expect(dialog).to_be_visible()
    expect(priority).to_be_focused()
    expect(priority).to_have_text('高' if chinese else 'High')
    page.keyboard.press('Space')
    page.keyboard.press('Tab')
    expect(menu).to_have_count(0)
    expect(dialog.locator('[data-input="tags"]')).to_be_focused()
    due.fill('0001-01-01T00:00')
    picker(page, 'remind-before').press('Enter')
    expect(picker_item(page, 'remind-before', '5')).to_be_disabled()
    page.keyboard.press('End')
    expect(picker_item(page, 'remind-before', '0')).to_be_focused()
    page.keyboard.press('Escape')
    due.fill('2026-11-01T01:30')
    compare('deadline-offset')
    compare('remind-before')
    visual.checks.pick_value(page, 'deadline-offset', '1793514600000')
    visual.checks.pick_value(page, 'remind-before', '15')
    dialog.locator('[data-input="task-title"]').fill('Picker regression')
    dialog.locator('[data-act="form-submit"]').click()
    expect(dialog).to_have_count(0)
    saved = page.evaluate('JSON.parse(sessionStorage.getItem("todos")).find(row=>row.text==="Picker regression")')
    assert (saved['priority'], saved['deadlineAt'], saved['remindBeforeMinutes']) == ('high', 1793514600000, 15), saved

    long_project = 'Worktree selection ' * 14
    page.evaluate('name=>fixture.projects.push({id:"long-picker",hostId:"local",name,kind:"git",path:"/fixture",workspaces:[]})', long_project)
    row = page.locator('.row[data-id="a"]')
    row.locator('[data-act="launch"]').click()
    expect(dialog).to_be_visible()
    compare('launch-project')
    compare('launch-workspace')
    compare('launch-agent')
    project = picker(page, 'launch-project')
    project.click()
    long_option = picker_item(page, 'launch-project', '["local","long-picker"]')
    assert long_option.locator('.truncate').evaluate('el=>el.scrollWidth>el.clientWidth && getComputedStyle(el).whiteSpace==="nowrap" && getComputedStyle(el).textOverflow==="ellipsis"')
    long_option.click()
    assert project.locator('.scope-value').evaluate('el=>el.scrollWidth>el.clientWidth'), 'Long selection must truncate in the trigger'
    visual.checks.pick_value(page, 'launch-project', '["local","p1"]')
    visual.checks.pick_value(page, 'launch-workspace', '["local","p1","w"]')
    visual.checks.pick_value(page, 'launch-agent', 'gemini')
    page.evaluate('()=>{fixture.prepareGate=new Promise(resolve=>fixture.releasePrepare=resolve)}')
    dialog.locator('[data-act="launch-preview"]').click()
    for field in ['launch-project', 'launch-workspace', 'launch-agent']:
        expect(picker(page, field)).to_be_disabled()
    page.evaluate('fixture.releasePrepare()')
    expect(dialog.locator('.launch-summary')).to_contain_text('gemini')
    expect(dialog.locator('select')).to_have_count(0)
    page.keyboard.press('Escape')
    expect(dialog).to_have_count(0)
    assert not page.evaluate('fixture.calls.some(([kind])=>kind==="launch.submit")')

    row.locator('[data-act="menu"]').click()
    row.locator('[data-act="move-list"]').click()
    confirm = row.locator('[data-act="move-to"]')
    expect(confirm).to_be_disabled()
    compare('move-destination')
    visual.checks.pick_value(page, 'move-destination', 'work')
    expect(confirm).to_be_enabled()
    assert page.evaluate('!JSON.parse(sessionStorage.getItem("todos")).find(row=>row.id==="a").list')
    row.locator('[data-act="row-close"]').click()

    page.locator('[data-act="screen"][data-value="review"]').click()
    expect(page.locator('[data-input="review-day"]')).to_have_attribute('type', 'date')
    compare('review-mode')
    visual.checks.pick_value(page, 'review-mode', 'day')
    expect(page.locator('.review-heading h2')).to_contain_text('日报' if chinese else 'Daily review')
    save_comparison(page, output / f'{name}-all-selects.png', captures)
    return measurements


def check_case(page, output, name, language):
    binding = {'kind': 'workspace', 'hostId': 'local', 'projectId': 'p1', 'projectName': 'web', 'workspaceId': 'w', 'workspaceName': 'local fix'}
    rows = [
        {'id': 'a', 'text': 'Alpha', 'done': False, 'createdAt': 1, 'priority': 'low', 'deadlineAt': 2208988800000},
        {'id': 'b', 'text': 'Beta', 'done': False, 'createdAt': 3, 'priority': 'high', 'deadlineAt': 2177452800000},
        {'id': 'c', 'text': 'Gamma', 'done': False, 'createdAt': 2, 'priority': 'medium'},
    ]
    page.goto(visual.checks.ORIGIN + '/panel/index.html')
    page.evaluate('([rows,language])=>{sessionStorage.clear();sessionStorage.setItem("todos",JSON.stringify(rows));sessionStorage.setItem("prefs",JSON.stringify({language,scope:"all",sort:"newest",view:"open",lists:[{id:"default",title:"Inbox"},{id:"work",title:"Work"}]}));}', [rows, language])
    page.reload()
    expect(page.locator('.rows .row')).to_have_count(3)
    page.evaluate('document.fonts.ready')
    sort = page.locator('button[data-act="pick-sort-toggle"]')
    scope = page.locator('button[data-act="pick-scope-toggle"]')
    expect(sort, 'Sort must expose the same custom menu interaction as Scope').to_be_visible(timeout=2000)
    page.locator('.task-entry-toolbar [data-act="add-toggle"]').click()
    dialog = page.get_by_role('dialog')
    expect(dialog.locator('[data-act="pick-priority-toggle"]'), 'Priority must expose the same custom menu interaction as Scope').to_be_visible(timeout=2000)
    page.keyboard.press('Escape')
    expect(dialog).to_have_count(0)
    result = {'language': language, 'trigger': {}, 'menus': {}, 'orders': {}, 'disabledProbe': 'DOM-only style probe, not a production disabled-state transition'}
    for label, trigger in [('scope', scope), ('sort', sort)]:
        page.locator('.list-identity').click()
        page.mouse.move(1, 1)
        record = {'closed': styles(trigger, TRIGGER), 'value': styles(trigger.locator('.scope-value'), VALUE), 'arrow': styles(trigger.locator('svg.icon'), ['width', 'height', 'stroke-width'])}
        trigger.hover()
        record['hover'] = styles(trigger, TRIGGER)
        trigger.focus()
        page.keyboard.press('ArrowRight')
        assert trigger.evaluate('el=>el.matches(":focus-visible")')
        record['focus'] = styles(trigger, TRIGGER)
        assert record['focus']['box-shadow'] != 'none'
        trigger.evaluate('el=>{el.blur();el.disabled=true}')
        expect(trigger).to_be_disabled()
        record['disabled'] = styles(trigger, TRIGGER)
        assert record['disabled']['opacity'] == '0.5'
        trigger.evaluate('el=>el.disabled=false')
        result['trigger'][label] = record
    assert result['trigger']['sort'] == result['trigger']['scope'], result['trigger']
    labels = page.locator('.scope-bar .field-label, .order-picker > .field-label')
    assert labels.count() == 2
    assert labels.evaluate_all('(labels)=>labels.every(el=>getComputedStyle(el).whiteSpace==="nowrap" && el.getBoundingClientRect().height<24)')
    assert page.locator('#app').evaluate('el=>el.scrollWidth<=el.clientWidth'), 'Picker groups must wrap without horizontal overflow'
    page.locator('.list-identity').click()
    page.screenshot(path=str(output / f'{name}-closed.png'))

    for label, trigger in [('scope', scope), ('sort', sort)]:
        trigger.focus()
        page.keyboard.press('Enter')
        menu = page.locator('.picker-popover[role="menu"]')
        expect(menu).to_be_visible()
        items = menu.locator('[role="menuitemradio"]')
        expect(menu.locator('[aria-checked="true"]')).to_have_count(1)
        record = {'container': styles(menu, MENU), 'selected': styles(menu.locator('[aria-checked="true"]'), ITEM), 'unselected': styles(items.nth(1), ITEM)}
        if label == 'sort':
            assert items.count() == 5
            expect(menu.locator('[aria-checked="true"]')).to_be_focused()
        page.keyboard.press('End')
        expect(items.last).to_be_focused()
        page.keyboard.press('ArrowDown')
        expect(items.first).to_be_focused()
        page.keyboard.press('ArrowUp')
        expect(items.last).to_be_focused()
        page.keyboard.press('Home')
        expect(items.first).to_be_focused()
        page.keyboard.press('ArrowDown')
        expect(items.nth(1)).to_be_focused()
        page.keyboard.press('ArrowUp')
        expect(items.first).to_be_focused()
        record['focus'] = styles(items.first, ITEM)
        items.nth(1).hover()
        record['hover'] = styles(items.nth(1), ITEM)
        items.nth(1).evaluate('el=>el.disabled=true')
        expect(items.nth(1)).to_be_disabled()
        record['disabled'] = styles(items.nth(1), ITEM)
        items.nth(1).evaluate('el=>el.disabled=false')
        bounds = menu.bounding_box()
        assert bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= page.viewport_size['width'] + 1, bounds
        assert bounds['y'] >= 0 and bounds['y'] + bounds['height'] <= page.viewport_size['height'] + 1, bounds
        assert menu.evaluate('el=>{const r=el.getBoundingClientRect();return [r.top+8,r.bottom - 8].every(y=>el.contains(document.elementFromPoint(r.left+8,y)))}'), 'Menu must not be clipped by an ancestor'
        record['bounds'] = bounds
        page.screenshot(path=str(output / f'{name}-{label}-open.png'))
        page.keyboard.press('Escape')
        expect(menu).to_have_count(0)
        expect(trigger).to_be_focused()
        trigger.press('Space')
        expect(menu).to_be_visible()
        page.locator('.list-identity').click()
        expect(menu).to_have_count(0)
        result['menus'][label] = record
    for property_name in ['container', 'selected', 'unselected', 'focus', 'hover', 'disabled']:
        assert result['menus']['sort'][property_name] == result['menus']['scope'][property_name], (property_name, result['menus'])

    for index, (mode, expected) in enumerate(ORDER.items()):
        sort.press('Enter' if index % 2 == 0 else 'Space')
        page.locator(f'[data-act="sort"][data-value="{mode}"]').press('Space' if index % 2 == 0 else 'Enter')
        expect(page.locator('.picker-popover')).to_have_count(0)
        expect(sort).to_be_focused()
        page.wait_for_function('(mode)=>JSON.parse(sessionStorage.getItem("prefs")).sort===mode', arg=mode)
        actual = visible_ids(page)
        assert actual == expected, (mode, expected, actual)
        result['orders'][mode] = actual
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == rows
    check_requests(page, result)
    rows = [{**row, 'binding': binding} if row['id'] != 'c' else row for row in rows]
    page.evaluate('rows=>sessionStorage.setItem("todos",JSON.stringify(rows))', rows)
    page.reload()
    expect(page.locator('.rows .row')).to_have_count(3)
    scope.press('Space')
    page.locator('[data-act="pick-scope"][data-value="unbound"]').press('Enter')
    expect(scope).to_be_focused()
    assert visible_ids(page) == ['c']
    page.wait_for_function('JSON.parse(sessionStorage.getItem("prefs")).scope==="unbound"')
    scope.press('Enter')
    page.locator('[data-act="pick-scope"][data-value="all"]').press('Space')
    assert visible_ids(page) == ORDER['due']
    sort.click()
    scope.click()
    expect(sort).to_have_attribute('aria-expanded', 'false')
    expect(scope).to_have_attribute('aria-expanded', 'true')
    expect(page.get_by_role('menu')).to_have_count(1)
    sort.press('Space')
    expect(scope).to_have_attribute('aria-expanded', 'false')
    expect(page.get_by_role('menu')).to_have_count(1)
    expect(page.locator('[data-act="sort"][data-value="due"]')).to_have_attribute('aria-checked', 'true')
    page.keyboard.press('Escape')
    expect(sort).to_be_focused()
    page.screenshot(path=str(output / f'{name}-selected-focus.png'))
    check_requests(page, result)
    page.reload()
    expect(sort).to_contain_text('Due date' if language == 'en' else '截止时间')
    assert visible_ids(page) == ORDER['due']
    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == rows
    check_requests(page, result)
    result['convertedFields'] = check_converted_pickers(page, output, name, language, result)
    page.locator('[data-act="screen"][data-value="tasks"]').click()
    page.evaluate('sessionStorage.setItem("todos","[]")')
    page.reload()
    expect(page.locator('.rows .row')).to_have_count(0)
    expect(sort).to_be_visible()
    assert page.locator('#app').evaluate('el=>el.scrollWidth<=el.clientWidth')
    page.screenshot(path=str(output / f'{name}-empty.png'))
    result['keyboard'] = ['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', 'Space', 'Escape', 'selection focus return', 'outside close', 'mutual exclusion']
    result['filter'] = {'unbound': ['c'], 'allAfterFilter': ORDER['due'], 'storedTasksUnchanged': True, 'sortPersistedAfterReload': 'due'}
    return result


def run(surface, output, smoke=False):
    output.mkdir(parents=True, exist_ok=True)
    visual.checks.ROOT = surface
    files = visual.checks.assets()
    names = ['panel/build/app.js', 'panel/panel.css', 'panel/build/controls.css']
    report = {'surface': str(surface), 'host': 'isolated browser fixtures', 'sha256': {name: hashlib.sha256((surface / name).read_bytes()).hexdigest() for name in names}, 'cases': [], 'pageErrors': []}
    variants = [(theme, width, language) for theme in visual.THEMES for width in [360, 586, 960] for language in ['en', 'zh-CN']]
    if smoke:
        variants = variants[:1]
    try:
        with sync_playwright() as driver, driver.chromium.launch() as browser:
            for theme, width, language in variants:
                name = f'{theme}-{width}-{language}'
                with browser.new_context(viewport={'width': width, 'height': 900}, locale='en-US', timezone_id='America/New_York', color_scheme=theme, reduced_motion='reduce', service_workers='block') as context:
                    context.route('**/*', lambda route: visual.checks.serve(route, files))
                    context.add_init_script(visual.checks.MOCK)
                    context.add_init_script('for(const project of fixture.projects)for(const workspace of project.workspaces)workspace.uniqueId=true;')
                    context.add_init_script('document.addEventListener("DOMContentLoaded",()=>{document.documentElement.className=' + json.dumps(theme) + ';for(const [key,value] of Object.entries(' + json.dumps(visual.THEMES[theme]) + '))document.documentElement.style.setProperty("--orca-"+key,value)});')
                    page = context.new_page()
                    page.on('pageerror', lambda error: report['pageErrors'].append(str(error)))
                    try:
                        result = check_case(page, output, name, language)
                        assert not report['pageErrors'], report['pageErrors']
                        report['cases'].append({'theme': theme, 'width': width, **result})
                        print(f'PASS {name}', flush=True)
                    except Exception:
                        page.screenshot(path=str(output / f'{name}-failure.png'))
                        raise
        report['result'] = 'passed'
    finally:
        (output / 'evidence.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'PASS: {len(report["cases"])} picker comparisons; {output}', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--surface', type=Path, default=ROOT)
    parser.add_argument('--out', type=Path, default=ROOT / '.scratch/pickers')
    parser.add_argument('--smoke', action='store_true')
    args = parser.parse_args()
    run(args.surface.resolve(), args.out.resolve(), args.smoke)
