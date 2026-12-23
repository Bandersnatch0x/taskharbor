"""Render the actual panel with isolated host fixtures; save light/dark evidence."""
import argparse
import importlib.util
import json
import re
import subprocess
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('panel_checks', ROOT / 'scripts' / 'check-panel-targets.py')
checks = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checks)
action_spec = importlib.util.spec_from_file_location('action_checks', ROOT / 'scripts' / 'check-panel-actions.py')
action_checks = importlib.util.module_from_spec(action_spec)
action_spec.loader.exec_module(action_checks)
state_spec = importlib.util.spec_from_file_location('state_checks', ROOT / 'scripts' / 'check-panel-states.py')
state_checks = importlib.util.module_from_spec(state_spec)
state_spec.loader.exec_module(state_checks)

THEMES = {
    'light': {'background': '#f8f9fb', 'foreground': '#202630', 'muted-foreground': '#596575', 'border': '#dce1e7', 'input': '#c8d0da', 'popover': '#ffffff', 'popover-foreground': '#202630', 'primary': '#266957', 'primary-foreground': '#ffffff', 'ring': '#266957'},
    'dark': {'background': '#171b21', 'foreground': '#e5e9ef', 'muted-foreground': '#a3adbc', 'border': '#343d49', 'input': '#465364', 'popover': '#222a34', 'popover-foreground': '#e5e9ef', 'primary': '#81cdb6', 'primary-foreground': '#10241e', 'ring': '#81cdb6'}
}


def seed():
    bound = {'kind': 'workspace', 'hostId': 'local', 'projectId': 'p1', 'projectName': 'web', 'workspaceId': 'w', 'workspaceName': 'local fix'}
    return [
        {'id': 'refund', 'text': '核对退款边界\n确认重复请求只产生一次退款。', 'done': False, 'createdAt': 1795046400000, 'deadlineAt': int(datetime(2026, 11, 20, 14, 30, tzinfo=timezone(timedelta(hours=8))).timestamp() * 1000), 'remindBeforeMinutes': 15, 'priority': 'high', 'tags': ['payments'], 'binding': bound},
        {'id': 'review', 'text': 'Review the retry flow', 'done': False, 'createdAt': 1795046400000, 'completionPolicy': 'review_required', 'binding': bound,
         'agent': {'terminalId': 'term_demo', 'title': 'Codex', 'sentAt': 1795125600000, 'state': 'done', 'startedAt': 1795125660000, 'outcomeAt': 1795126800000, 'outcome': 'success', 'settled': True, 'review': {'at': 1795126800000, 'status': 'pending'}}},
        {'id': 'notes', 'text': '整理下一轮验收清单\n- [x] 工作区身份\n- [ ] 失败重试与人工确认', 'done': False, 'createdAt': 1795046400000, 'tags': ['review']}
    ]


def run(output):
    output.mkdir(parents=True, exist_ok=True)
    remote_bound = {**seed()[0]['binding'], 'hostId': 'ssh:build', 'workspaceName': 'remote fix'}
    visual_rows = seed() + [
        {'id': 'completed', 'text': 'Completed task', 'done': True, 'createdAt': 1795046401000},
        {'id': 'long-title', 'text': 'Inspect ' + 'the complete transaction history with every linked worktree and agent handoff ' * 2, 'done': False, 'createdAt': 1795046402000},
        {'id': 'long-body', 'text': 'Review the audit trail\n' + 'Long body detail remains readable at narrow widths. ' * 18, 'done': False, 'createdAt': 1795046403000},
        {'id': 'archived', 'text': 'Archived task', 'done': False, 'createdAt': 1795046404000, 'archivedAt': 1795126800000},
        {'id': 'later-deadline', 'text': 'Another task due today', 'done': False, 'createdAt': 1795046405000,
         'deadlineAt': int(datetime(2026, 11, 20, 15, 10, tzinfo=timezone(timedelta(hours=8))).timestamp() * 1000), 'binding': seed()[0]['binding']},
        {'id': 'overdue-deadline', 'text': 'Overdue task', 'done': False, 'createdAt': 1795046406000,
         'deadlineAt': int(datetime(2026, 11, 20, 13, 30, tzinfo=timezone(timedelta(hours=8))).timestamp() * 1000), 'binding': seed()[0]['binding']},
        {'id': 'remote-deadline', 'text': 'Remote task due today', 'done': False, 'createdAt': 1795046407000,
         'deadlineAt': int(datetime(2026, 11, 20, 15, 30, tzinfo=timezone(timedelta(hours=8))).timestamp() * 1000), 'binding': remote_bound}
    ]
    files = checks.assets()
    errors = []
    evidence = []
    with sync_playwright() as driver:
        with driver.chromium.launch() as browser:
            for theme, colors in THEMES.items():
                for width in [320, 420, 760, 1280]:
                    context = browser.new_context(viewport={'width': width, 'height': 900}, timezone_id='Asia/Shanghai', locale='en-US', color_scheme=theme, reduced_motion='reduce', service_workers='block')
                    context.route('**/*', lambda route: checks.serve(route, files))
                    context.add_init_script(checks.MOCK)
                    context.add_init_script('for(const project of fixture.projects)for(const workspace of project.workspaces)workspace.uniqueId=true;')
                    context.add_init_script('document.addEventListener("DOMContentLoaded",()=>{document.documentElement.className=' + json.dumps(theme) + ';const colors=' + json.dumps(colors) + ';for(const [key,value] of Object.entries(colors))document.documentElement.style.setProperty("--orca-"+key,value);});')
                    page = context.new_page()
                    page.on('pageerror', lambda error: errors.append(str(error)))
                    page.clock.install(time='2026-11-19T06:20:00Z')
                    page.clock.pause_at('2026-11-20T06:20:00Z')
                    page.goto(checks.ORIGIN + '/panel/index.html')
                    page.evaluate('rows=>{sessionStorage.setItem("todos",JSON.stringify(rows));sessionStorage.setItem("prefs",JSON.stringify({lists:[{id:"default",title:"Inbox"}],list:"default",view:"all"}));}', visual_rows)
                    page.reload()
                    expect(page.locator('.rows .row')).to_have_count(9)
                    page.evaluate('document.fonts.ready')
                    expect(page.get_by_text('Needs review', exact=True)).to_be_visible()
                    activity = page.locator('[data-act="activity-toggle"]').bounding_box()
                    reminder = page.locator('[data-act="reminders-toggle"]').bounding_box()
                    assert abs(activity['y'] - reminder['y']) < 1, (theme, width, 'collapsed history and reminders share a row')
                    for action, center, empty in [('activity-toggle', '.activity-center', 'No activity recorded yet.'), ('reminders-toggle', '.reminder-center', 'No reminders to handle.')]:
                        toggle = page.locator(f'[data-act="{action}"][aria-expanded]')
                        before_filters = page.locator('.task-filters').bounding_box()
                        toggle.focus()
                        page.keyboard.press('Enter')
                        expect(toggle).to_have_attribute('aria-expanded', 'true')
                        expect(page.locator(center)).to_contain_text(empty)
                        if action == 'activity-toggle':
                            expect(page.locator('[data-act="activity-refresh"]')).to_be_enabled()
                        expect(toggle).to_be_focused()
                        popup = page.locator(center + ' .center-popover')
                        bounds = popup.bounding_box()
                        assert bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= width + 1, (theme, width, bounds)
                        assert popup.evaluate('el=>el.matches(":popover-open")'), '历史/提醒必须在原生浮层中'
                        assert abs(before_filters['y'] - page.locator('.task-filters').bounding_box()['y']) < 1, '展开不能挤压日历或筛选行'
                        page.keyboard.press('Enter')
                        expect(toggle).to_have_attribute('aria-expanded', 'false')
                        expect(toggle).to_be_focused()
                    if width >= 760:
                        scope = page.locator('[data-act="pick-scope-toggle"]').bounding_box()
                        statuses = page.locator('.status-tabs').bounding_box()
                        assert abs(scope['y'] + scope['height'] / 2 - statuses['y'] - statuses['height'] / 2) < 2, (theme, width, 'scope and status share a row')
                    navigation = page.locator('.screen-nav').bounding_box()
                    heading = page.locator('.list-identity').bounding_box()
                    assert navigation['y'] + navigation['height'] <= heading['y'], (theme, width, 'primary navigation must precede list controls')
                    if width >= 760:
                        # The brand row is gone; navigation is sticky at the top of the scroll.
                        assert navigation['y'] == 0, (theme, width, 'navigation sticks to the top')
                        tools = page.locator('.utility-bar').bounding_box()
                        assert abs(tools['y'] - heading['y']) < 1, (theme, width, 'desktop list tools share a row')
                    style = page.evaluate('''() => {
                        const style = selector => getComputedStyle(document.querySelector(selector));
                        return {
                            statusSize: style('.status-tab').fontSize,
                            statusHeight: style('.status-tab').minHeight,
                            groupSize: style('.group-heading h3').fontSize,
                            cardRadius: style('.row').borderTopLeftRadius,
                            titleSize: style('.row .md > :first-child').fontSize,
                            dueSize: style('.row .due').fontSize,
                            bindingSize: style('.row .binding-line').fontSize,
                            metaSize: style('.row .meta').fontSize,
                            resultColor: style('.agent-result').color,
                            reviewColor: style('.agent-review-pending').color,
                            reviewActionHeight: style('[data-act="review-accept"]').height
                        };
                    }''')
                    assert {key: style[key] for key in (
                        'statusSize', 'statusHeight', 'groupSize', 'cardRadius', 'titleSize',
                        'dueSize', 'bindingSize', 'metaSize', 'reviewActionHeight'
                    )} == {
                        'statusSize': '11px', 'statusHeight': '27px', 'groupSize': '12.5px',
                        'cardRadius': '10px', 'titleSize': '14px', 'dueSize': '11.5px',
                        'bindingSize': '11.5px', 'metaSize': '11px', 'reviewActionHeight': '32px'
                    }, (theme, width, style)
                    assert style['resultColor'] and style['reviewColor'] and style['resultColor'] != style['reviewColor'], (theme, width, style)
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth'), (theme, width, 'horizontal overflow')
                    for card in page.locator('.rows .row').all():
                        title = card.locator('.record-content > :first-child')
                        actions = card.locator('.record-toolbar')
                        assert title.count() == 1 and title.bounding_box()['y'] < actions.bounding_box()['y'], (theme, width, card.get_attribute('data-id'), 'card title must precede actions')
                        done = card.locator('[data-act="done"]')
                        if done.count():
                            assert done.bounding_box()['y'] < actions.bounding_box()['y'], (theme, width, card.get_attribute('data-id'), 'completion control must precede actions')
                    assert page.locator('.group-heading [data-act="group-due"]').evaluate_all('buttons => buttons.every(button => !button.disabled && !/^0 /.test(button.textContent.trim()))'), (theme, width, 'zero deadline counts must stay quiet')
                    add = page.get_by_role('button', name='New to-do', exact=True)
                    assert add.evaluate('el => { const style = getComputedStyle(el); return style.backgroundColor === style.borderColor; }'), (theme, width, 'page add action must use solid primary styling')
                    assert page.locator('.button.primary').count() == 1, (theme, width, 'Add task must be the only solid primary CTA')
                    review_style = page.evaluate('''() => {
                        const accept = getComputedStyle(document.querySelector('[data-act="review-accept"]'));
                        const changes = getComputedStyle(document.querySelector('[data-act="review-changes"]'));
                        const warning = getComputedStyle(document.querySelector('.agent-review-pending'));
                        const probe = document.createElement('span');
                        probe.style.color = 'var(--success)';
                        document.body.append(probe);
                        const success = getComputedStyle(probe).color;
                        probe.remove();
                        return { acceptColor: accept.color, acceptBorder: accept.borderTopColor, acceptBackground: accept.backgroundColor,
                            changesColor: changes.color, warningColor: warning.color, successColor: success };
                    }''')
                    assert review_style['acceptBackground'] in ('rgba(0, 0, 0, 0)', 'transparent'), (theme, width, review_style)
                    assert review_style['acceptColor'] == review_style['acceptBorder'] == review_style['successColor'], (theme, width, review_style)
                    assert review_style['acceptColor'] != review_style['changesColor'] and review_style['acceptColor'] != review_style['warningColor'], (theme, width, review_style)
                    deadline_cards = []
                    for card in page.locator('.rows .row').all():
                        count = card.locator('.due').count()
                        assert count <= 1, (theme, width, card.get_attribute('data-id'), count, 'each task card may render one deadline label')
                        if count:
                            deadline_cards.append(card.get_attribute('data-id'))
                    assert len(deadline_cards) == 4, (theme, width, deadline_cards, 'multi-deadline fixture should expose four deadline cards')
                    groups = page.locator('.workspace-group')
                    assert groups.count() >= 3, (theme, width, 'multi-group deadline fixture should render multiple groups')
                    for group in groups.all():
                        counters = group.locator('.group-heading [data-act="group-due"]')
                        details = counters.evaluate_all('buttons => buttons.map(button => ({ status: button.dataset.value, text: button.textContent.trim(), disabled: button.disabled }))')
                        statuses = [detail['status'] for detail in details]
                        assert len(statuses) == len(set(statuses)), (theme, width, details, 'one nonzero group counter per deadline status')
                        assert len(statuses) <= 2 and all(not detail['disabled'] and not detail['text'].startswith('0 ') for detail in details), (theme, width, details, 'zero deadline counters must be omitted')
                    local_group = groups.filter(has_text='web / local fix · local')
                    remote_group = groups.filter(has_text='web / remote fix · ssh:build')
                    assert local_group.count() == 1 and remote_group.count() == 1, (theme, width, 'deadline groups missing')
                    assert local_group.locator('[data-act="group-due"][data-value="today"]').inner_text() == '2 due today'
                    assert local_group.locator('[data-act="group-due"][data-value="overdue"]').inner_text() == '1 overdue'
                    assert remote_group.locator('[data-act="group-due"][data-value="today"]').inner_text() == '1 due today'
                    assert 'due soon' not in page.locator('#header').inner_text() and 'overdue' not in page.locator('#header').inner_text(), (theme, width, 'page header must not repeat row/group deadline facts')
                    contrast = page.locator('.row .record-content').first.evaluate('''element => {
                        const channels = color => color.match(/[\\d.]+/g).slice(0, 3).map(value => {
                            const channel = Number(value) / (color.startsWith('color(srgb ') ? 1 : 255);
                            return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
                        });
                        const luminance = color => { const [red, green, blue] = channels(color); return .2126 * red + .7152 * green + .0722 * blue; };
                        const foreground = luminance(getComputedStyle(element).color);
                        const background = luminance(getComputedStyle(element.closest('.row')).backgroundColor);
                        return { ratio: (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05), foreground: getComputedStyle(element).color, background: getComputedStyle(element.closest('.row')).backgroundColor };
                    }''')
                    assert contrast['ratio'] >= 4.5, (theme, width, contrast, 'ordinary task text must meet WCAG AA contrast')
                    assert page.locator('[data-id="long-title"] .record-copy').is_visible()
                    assert page.locator('[data-id="long-body"] .record-content.folded').is_visible()
                    assert page.locator('.due-soon-notice').count() == 0
                    page.locator('[data-act="tab"][data-value="archived"]').click()
                    archived = page.locator('.row[data-id="archived"]')
                    expect(archived).to_be_visible()
                    assert archived.locator('.record-content > :first-child').bounding_box()['y'] < archived.locator('.record-toolbar').bounding_box()['y']
                    page.evaluate('rows=>{sessionStorage.setItem("todos",JSON.stringify(rows));sessionStorage.setItem("prefs",JSON.stringify({lists:[{id:"default",title:"Inbox"}],list:"default"}));}', seed())
                    page.reload()
                    page.screenshot(path=str(output / f'{theme}-{width}.png'), full_page=True)
                    assert page.locator('[data-act="review-accept"]').is_visible()
                    assert page.locator('[data-act="import"]').is_visible()
                    assert page.locator('[data-act="export-json"]').is_visible()
                    if width >= 1000:
                        assert page.locator('#app').bounding_box()['width'] > 1000
                    page.get_by_role('button', name='New to-do', exact=True).click()
                    expect(page.get_by_role('textbox', name='Task title', exact=True)).to_be_focused()
                    field_locator = lambda name: page.get_by_role('button', name=re.compile(f'^{name}:')) if name in ['Project', 'Priority'] else page.get_by_label(name, exact=True)
                    for name in ['Task title', 'Task content', 'Acceptance criteria (optional)', 'Project', 'Priority', 'Tags', 'Due time']:
                        field = field_locator(name)
                        expect(page.locator('.form-field').filter(has=field).locator('.field-label')).to_have_text('Task title (required)' if name == 'Task title' else name)
                    for first, second in [('Task title', 'Task content'), ('Task content', 'Acceptance criteria (optional)'), ('Project', 'Due time'), ('Due time', 'Priority')]:
                        assert field_locator(first).bounding_box()['y'] < field_locator(second).bounding_box()['y'], (theme, width, 'form follows target, time, metadata, completion')
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth'), (theme, width, 'composer overflow')
                    page.screenshot(path=str(output / f'{theme}-{width}-form.png'), full_page=True)
                    # The project cascade reveals the workspace stage once a project is picked.
                    page.locator('[data-act="pick-project-toggle"][data-scope="add"]').click()
                    page.locator('.picker-popover [data-act="pick-project"][data-scope="add"]').filter(has_text='web · local').click()
                    workspace_field = page.get_by_role('button', name=re.compile(r'^Workspace:'))
                    expect(workspace_field).to_be_visible()
                    expect(page.locator('[data-act="pick-workspace-toggle"][data-scope="add"]').locator('xpath=ancestor::label[1]').locator('.field-label')).to_have_text('Workspace')
                    page.get_by_label('Due time', exact=True).fill('2026-11-21T15:30')
                    checks.pick_value(page, 'remind-before', '15')
                    expect(page.get_by_label('Due time', exact=True).locator('xpath=ancestor::label[1]').locator('.field-label')).to_have_text('Due time')
                    reminder = page.get_by_role('button', name='Reminder timing: 15 minutes before', exact=True)
                    expect(page.locator('.form-field').filter(has=reminder).locator('.field-label')).to_have_text('Reminder')
                    if width >= 760:
                        time_field = page.get_by_label('Due time', exact=True).bounding_box()
                        form = page.locator('.composer .form').bounding_box()
                        assert time_field['width'] > form['width'] * .45, (theme, width, 'deadline fields use the form width')
                    assert page.evaluate('document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth'), (theme, width, 'expanded form overflow')
                    page.locator('#header').scroll_into_view_if_needed()
                    page.screenshot(path=str(output / f'{theme}-{width}-form-expanded.png'), full_page=True)
                    page.locator('[data-act="pick-project-toggle"][data-scope="add"]').click()
                    page.locator('.picker-popover [data-act="pick-project"][data-scope="add"][data-value="none"]').click()
                    page.get_by_label('Due time', exact=True).fill('')
                    page.get_by_role('button', name='Cancel', exact=True).click()
                    page.get_by_role('button', name='Search', exact=True).click()
                    page.get_by_role('searchbox', name='Search to-dos', exact=True).fill('missing-item')
                    expect(page.get_by_role('button', name='Clear filters', exact=True).first).to_be_visible()
                    assert page.locator('.empty-title').evaluate('(element)=>getComputedStyle(element).fontSize') == '14px'
                    page.screenshot(path=str(output / f'{theme}-{width}-empty.png'), full_page=True)
                    page.get_by_role('button', name='Clear filters', exact=True).first.click()
                    page.get_by_role('button', name='New to-do', exact=True).click()
                    page.get_by_role('textbox', name='Task title', exact=True).fill('Save 原文 <draft>')
                    # 模态期间不点击背景；收起草稿后换语言，再打开同一草稿。
                    page.get_by_role('button', name='Cancel', exact=True).click()
                    page.locator('[data-act="settings-toggle"]').click()
                    page.locator('[data-act="settings-language"][data-value="zh-CN"]').click()
                    page.locator('[data-act="add-toggle"]').first.click()
                    expect(page.get_by_role('textbox', name='任务标题', exact=True)).to_have_value('Save 原文 <draft>')
                    expect(page.get_by_role('button', name='取消', exact=True)).to_be_visible()
                    page.get_by_role('button', name='取消', exact=True).click()
                    expect(page.get_by_role('button', name='验收并完成', exact=True)).to_be_visible()
                    expect(page.get_by_role('button', name='列表管理', exact=True)).to_be_visible()
                    assert page.locator('html').get_attribute('lang') == 'zh-CN'
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth'), (theme, width, 'Chinese overflow')
                    assert page.evaluate('JSON.parse(sessionStorage.getItem("todos"))') == seed()
                    page.wait_for_function('JSON.parse(sessionStorage.getItem("prefs")).language==="zh-CN"')
                    page.screenshot(path=str(output / f'{theme}-{width}-zh.png'), full_page=True)
                    page.locator('[data-act="calendar-toggle"]').click()
                    expect(page.locator('.calendar-toolbar h2')).to_have_text('2026年11月')
                    expect(page.locator('.calendar-agenda .row')).to_have_count(1)
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth'), (theme, width, 'calendar overflow')
                    assert page.locator('.calendar-layout').evaluate('(element)=>getComputedStyle(element).animationName') == 'none'
                    panel = page.locator('.calendar-panel').bounding_box()
                    agenda = page.locator('.calendar-agenda').bounding_box()
                    if width >= 760:
                        assert agenda['x'] >= panel['x'] + panel['width']
                    else:
                        assert agenda['y'] >= panel['y'] + panel['height']
                    page.screenshot(path=str(output / f'{theme}-{width}-calendar.png'), full_page=True)
                    page.locator('[data-calendar-day="2026-11-20"]').click()
                    page.locator('[data-calendar-day="2026-11-20"]').press('ArrowRight')
                    expect(page.locator('[data-calendar-day="2026-11-21"]')).to_be_focused()
                    page.evaluate('''() => sessionStorage.setItem('activity', JSON.stringify([
                        {id:'created',todoId:'draft',at:1795130400000,kind:'created',actor:'user',title:'梳理回调错误',list:'default'},
                        {id:'completed',todoId:'past-task',at:1795131000000,kind:'completed',actor:'user',title:'Review retry boundaries',list:'default'},
                        {id:'reviewed',todoId:'past-task',at:1795131060000,kind:'review_decided',actor:'user',title:'Review retry boundaries',detail:'accepted',list:'default'}
                    ]))''')
                    page.get_by_role('button', name='回顾', exact=True).click()
                    expect(page.locator('.review-metrics')).to_be_visible()
                    expect(page.locator('[data-act="review-metric"][data-value="completed"] strong')).to_have_text('1')
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#app").scrollWidth<=document.querySelector("#app").clientWidth'), (theme,width,'review overflow')
                    assert page.locator('.review-panel').evaluate('(element)=>getComputedStyle(element).animationName') == 'none'
                    page.locator('.review-sources summary').first.focus()
                    page.locator('.review-sources summary').first.press('Enter')
                    expect(page.locator('.review-sources details').first).to_have_attribute('open', '')
                    page.locator('#header').scroll_into_view_if_needed()
                    page.screenshot(path=str(output / f'{theme}-{width}-review.png'), full_page=True)
                    page.get_by_role('button', name='任务', exact=True).click()
                    page.reload()
                    expect(page.get_by_role('button', name='验收并完成', exact=True)).to_be_visible()
                    page.locator('[data-act="settings-toggle"]').click()
                    expect(page.locator('[data-act="settings-language"][data-value="zh-CN"]')).to_have_attribute('aria-checked', 'true')
                    page.locator('[data-act="settings-toggle"]').click()
                    page.get_by_role('button', name='添加任务', exact=True).click()
                    # The composer never replays its enter animation: redrawing it must not
                    # blink the form, so both motion settings assert the same name.
                    assert page.locator('.composer').evaluate('(element)=>getComputedStyle(element).animationName') == 'none'
                    page.emulate_media(reduced_motion='no-preference')
                    assert page.locator('.composer').evaluate('(element)=>getComputedStyle(element).animationName') == 'none'
                    opposite = 'light' if theme == 'dark' else 'dark'
                    page.evaluate('([theme,colors])=>{document.documentElement.className=theme;for(const [key,value] of Object.entries(colors))document.documentElement.style.setProperty("--orca-"+key,value)}', [opposite, THEMES[opposite]])
                    page.clock.run_for(250)
                    pixels = page.locator('.field').first.evaluate('''el => {
                        const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
                        const context=canvas.getContext('2d');context.fillStyle=getComputedStyle(el).backgroundColor;
                        context.fillRect(0,0,1,1);return [...context.getImageData(0,0,1,1).data];
                    }''')
                    expected = [248, 249, 251, 255] if opposite == 'light' else [32, 36, 42, 255]
                    assert all(abs(a-b) <= 1 for a,b in zip(pixels,expected)), (opposite,pixels,expected)
                    evidence.append({'theme': theme, 'width': width, 'overflow': False, 'states': ['tasks', 'composer', 'filtered-empty', 'Chinese', 'calendar', 'calendar keyboard', 'review', 'review keyboard', 'locale persistence', 'theme switch', 'reduced motion']})
                    action_page = context.new_page()
                    action_page.on('pageerror', lambda error: errors.append(str(error)))
                    evidence[-1]['actions'] = action_checks.check_actions(action_page, checks.ORIGIN, output, f'{theme}-{width}')
                    state_page = context.new_page()
                    state_page.on('pageerror', lambda error: errors.append(str(error)))
                    evidence[-1]['edgeStates'] = state_checks.check_states(state_page, checks.ORIGIN, output, f'{theme}-{width}')
                    context.close()
            assert not errors, errors
    (output / 'evidence.json').write_text(json.dumps({'host': 'isolated fixture', 'checks': evidence, 'pageErrors': errors}, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'PASS: {len(evidence)} theme/width combinations, tasks + form + empty states + bilingual menus/launch/targets; {output}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=ROOT / '.audit' / 'ui')
    output = parser.parse_args().out.resolve()
    run(output)
    subprocess.run([sys.executable, '-B', '-X', 'utf8', str(ROOT / 'scripts/check-panel-dialogs.py'), '--out', str(output / 'dialogs')], check=True)
    subprocess.run([sys.executable, '-B', '-X', 'utf8', str(ROOT / 'scripts/check-panel-simplification.py'), '--out', str(output / 'simplification')], check=True)
    subprocess.run([sys.executable, '-B', '-X', 'utf8', str(ROOT / 'scripts/check-panel-pickers.py'), '--out', str(output / 'pickers')], check=True)
    subprocess.run([sys.executable, '-B', '-X', 'utf8', str(ROOT / 'scripts/check-panel-uiux.py'), '--out', str(output / 'uiux')], check=True)
