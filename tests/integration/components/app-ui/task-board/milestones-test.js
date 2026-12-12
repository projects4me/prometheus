/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, settled } from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import Component from '@glimmer/component';
import { setComponentTemplate } from '@ember/component';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';

module('Integration | Component | app-ui/task-board/milestones', function (hooks) {
    setupRenderingTest(hooks);

    test('card subject has a title and stays inside the card', async function (assert) {
        let subject = 'OAuthServer::addRefreshTokenGrantWithAVeryLongUnbrokenTokenName';

        this.set('milestone', {
            id: 1,
            issues: [{
                id: 1,
                issueNumber: 1,
                subject,
                status: 'open',
                priority: 'medium',
                issuetype: { name: 'Bug', get() { return null; } },
                dateModified: '2026-01-01'
            }]
        });
        this.set('statuses', [{ id: 1, name: 'open' }]);
        this.set('noop', () => {});
        this.set("statusClass", {});

        await render(hbs`
            <div class="board" style="width: 150px">
                <AppUi::TaskBoard::Milestones
                    @milestone={{this.milestone}}
                    @statuses={{this.statuses}}
                    @statusClass={{this.statusClass}}
                    @selectIssue={{this.noop}}
                    @getMilestoneProgress={{this.noop}}
                    @getCompletedIssuesCount={{this.noop}}
                />
            </div>
        `);

        let link = this.element.querySelector('[data-issue-subject]');
        assert.ok(link, 'subject link is rendered');
        assert.strictEqual(link.getAttribute('title'), subject, 'subject link has the full subject as title');

        let style = window.getComputedStyle(link);
        assert.ok(['anywhere', 'break-word'].includes(style.overflowWrap) || style.wordBreak === 'break-word',
            'long tokens are allowed to break');
        assert.strictEqual(style.overflow, 'hidden', 'subject overflow is hidden');
    });

    test('status bar chips show counts and scroll to their lane', async function (assert) {
        let issue = (id, status) => ({
            id, issueNumber: id, subject: `Issue ${id}`, status, priority: 'medium',
            issuetype: { name: 'Bug', get() { return null; } }, dateModified: '2026-01-01'
        });
        this.set('milestone', { id: 1, issues: [issue(1, 'open'), issue(2, 'open'), issue(3, 'done')] });
        this.set('statuses', [{ id: 1, name: 'open' }, { id: 2, name: 'inprogress' }, { id: 3, name: 'done' }]);
        this.set('noop', () => {});
        this.set('statusClass', {});

        this.owner.register('service:viewport', class extends Service { isPhone = true; });

        // The real observer reports lanes in view asynchronously and would override the tapped chip
        let RealObserver = window.IntersectionObserver;
        window.IntersectionObserver = undefined;
        await render(hbs`
            <div class="board">
                <AppUi::TaskBoard::Milestones
                    @milestone={{this.milestone}}
                    @statuses={{this.statuses}}
                    @statusClass={{this.statusClass}}
                    @selectIssue={{this.noop}}
                    @getMilestoneProgress={{this.noop}}
                    @getCompletedIssuesCount={{this.noop}}
                />
            </div>
        `);

        let chips = this.element.querySelectorAll('[data-lane-chip]');
        assert.strictEqual(chips.length, 3, 'one chip per status');
        assert.ok(chips[0].textContent.includes('(2)'), 'chip shows the count');

        let board = this.element.querySelector('.task-board__lanes');
        let scrolls = [];
        board.scrollTo = (options) => scrolls.push(options);

        await click('[data-lane-chip="done"]');
        assert.ok(chips[2].classList.contains('task-board__chip--active'), 'tapped chip is highlighted');
        assert.strictEqual(scrolls.length, 1, 'the board is asked to scroll once');
        assert.strictEqual(typeof scrolls[0].left, 'number', 'to the position of the lane');
        window.IntersectionObserver = RealObserver;
    });

    test('the open tab follows @activeMilestoneId and a tab click reports the change', async function (assert) {
        this.set('milestones', [
            { id: null, name: 'Backlog', milestoneType: 'backlog', issues: [] },
            { id: 5, name: 'Sprint 5', milestoneType: 'sprint', issues: [] },
            { id: 6, name: 'Sprint 6', milestoneType: 'sprint', issues: [] }
        ]);
        this.set('statuses', []);
        this.set('statusClass', {});
        this.set('noop', () => 0);
        this.set('activeMilestoneId', '6');
        this.set('changeMilestone', (key) => assert.step(`change ${key}`));

        await render(hbs`
            <AppUi::TaskBoard @milestones={{this.milestones}} @activeMilestoneId={{this.activeMilestoneId}} @onMilestoneChange={{this.changeMilestone}} @statuses={{this.statuses}} @statusClass={{this.statusClass}} @selectIssue={{this.noop}} @getMilestoneProgress={{this.noop}} @getCompletedIssuesCount={{this.noop}} />
        `);

        assert.dom('[data-milestone-id="6"]').hasClass('app-ui-tabs__tab--active', 'the tab from the argument is open');
        assert.dom('[data-milestone-id="6"]').hasAttribute('aria-selected', 'true');
        assert.dom('[data-milestone-id="backlog"]').doesNotHaveClass('app-ui-tabs__tab--active');
        assert.dom('#tab_6').hasClass('task-board__pane--open', 'its pane is shown');

        await click('[data-milestone-id="backlog"]');
        assert.verifySteps(['change backlog'], 'a tab click reports the backlog key');
        assert.dom('[data-milestone-id="6"]').hasClass('app-ui-tabs__tab--active', 'the tab stays until the owner changes the argument');

        this.set('activeMilestoneId', 'unknown');
        assert.dom('[data-milestone-id="backlog"]').hasClass('app-ui-tabs__tab--active', 'an unknown milestone opens the first tab');
        assert.dom('#tab_backlog').hasClass('task-board__pane--open');
    });

    test('an empty lane shows the empty state, a filled lane does not', async function (assert) {
        this.set('milestone', { id: 1, issues: [{
            id: 1, issueNumber: 1, subject: 'Issue 1', status: 'open', priority: 'medium',
            issuetype: { name: 'Bug', get() { return null; } }, dateModified: '2026-01-01'
        }] });
        this.set('statuses', [{ id: 1, name: 'open' }, { id: 2, name: 'inprogress' }]);
        this.set('noop', () => {});
        this.set('statusClass', {});

        await render(hbs`
            <div class="board">
                <AppUi::TaskBoard::Milestones
                    @milestone={{this.milestone}}
                    @statuses={{this.statuses}}
                    @statusClass={{this.statusClass}}
                    @selectIssue={{this.noop}}
                    @getMilestoneProgress={{this.noop}}
                    @getCompletedIssuesCount={{this.noop}}
                />
            </div>
        `);

        assert.dom('[data-lane-empty="open"]').doesNotExist('a lane with issues has no empty state');
        assert.dom('[data-lane-empty="inprogress"]').exists('an empty lane has the empty state');
        assert.dom('[data-lane-empty="inprogress"] [data-icon="inbox"]').exists('the empty state has the inbox icon');
        assert.dom('[data-lane-empty="inprogress"] span').hasText('No issues', 'the empty state says so');
    });

    test('every lane starts with an add row that opens the add issue dialog', async function (assert) {
        this.set('milestone', { id: 1, issues: [{
            id: 1, issueNumber: 1, subject: 'Issue 1', status: 'open', priority: 'medium',
            issuetype: { name: 'Bug', get() { return null; } }, dateModified: '2026-01-01'
        }] });
        this.set('statuses', [{ id: 1, name: 'open' }, { id: 2, name: 'inprogress' }]);
        this.set('noop', () => {});
        this.set('statusClass', {});

        await render(hbs`
            <div class="board">
                <AppUi::TaskBoard::Milestones
                    @milestone={{this.milestone}}
                    @statuses={{this.statuses}}
                    @statusClass={{this.statusClass}}
                    @selectIssue={{this.noop}}
                    @getMilestoneProgress={{this.noop}}
                    @getCompletedIssuesCount={{this.noop}}
                />
            </div>
        `);

        assert.dom('[data-lane-add]').exists({ count: 2 }, 'filled and empty lanes both have the row');
        assert.dom('[data-lane-add="inprogress"] [data-icon="plus"]').exists('the row has the plus icon');
        assert.dom('[data-lane-add="inprogress"]').includesText('Add to', 'the row says what it does');
        assert.dom('[data-lane-add="inprogress"] .task-board__lane-add-status').exists('the status label is in its own span');
    });

    test('the add row is hidden without issue.create', async function (assert) {
        this.owner.register('service:acl', class extends Service {
            checkAccess() {
                return false;
            }
        });
        this.set('milestone', { id: 1, issues: [] });
        this.set('statuses', [{ id: 1, name: 'open' }]);
        this.set('noop', () => {});
        this.set('statusClass', {});

        await render(hbs`
            <AppUi::TaskBoard::Milestones
                @milestone={{this.milestone}}
                @statuses={{this.statuses}}
                @statusClass={{this.statusClass}}
                @selectIssue={{this.noop}}
                @getMilestoneProgress={{this.noop}}
                @getCompletedIssuesCount={{this.noop}}
            />
        `);

        assert.dom('[data-lane-add]').doesNotExist();
    });
    test('assignee caret stays beside the avatar when the footer has several tags', async function (assert) {
        this.set('milestone', {
            id: 1,
            issues: [{
                id: 1,
                issueNumber: 1,
                subject: 'Several tags',
                status: 'open',
                priority: 'medium',
                issuetype: { name: 'Task', get() { return null; } },
                infoTag: 'Reopened',
                files: [{ id: 1 }, { id: 2 }],
                comments: [{ id: 1 }, { id: 2 }],
                assignedTo: { id: 1, name: 'Some Person' },
                dateModified: '2026-01-01'
            }]
        });
        this.set('statuses', [{ id: 1, name: 'open' }]);
        this.set('noop', () => {});
        this.set('statusClass', {});

        await render(hbs`
            <div class="board">
                <AppUi::TaskBoard::Milestones
                    @milestone={{this.milestone}}
                    @statuses={{this.statuses}}
                    @statusClass={{this.statusClass}}
                    @selectIssue={{this.noop}}
                    @getMilestoneProgress={{this.noop}}
                    @getCompletedIssuesCount={{this.noop}}
                />
            </div>
        `);

        this.element.querySelector('.board').style.width = '260px';

        let toggle = this.element.querySelector('.task-card__assignee [data-test-dropdown-trigger]');
        let caret = toggle.lastElementChild;
        let avatar = toggle.querySelector('[data-issue-assignee-toggle]');
        let avatarBox = avatar.getBoundingClientRect();
        let caretBox = caret.getBoundingClientRect();

        assert.strictEqual(window.getComputedStyle(toggle).display, 'inline-flex', 'toggle is inline-flex');
        let sameLine = caretBox.top < avatarBox.bottom;
        assert.true(sameLine, 'caret is on the same line as the avatar');
        assert.strictEqual(window.getComputedStyle(this.element.querySelector('.task-card__counts')).flexShrink, '0', 'right meta does not shrink');
    });

    test('the Blocked by tag sits between the time-left row and the footer, only on blocked cards', async function (assert) {
        let issue = (id, extra = {}) => ({
            id, issueNumber: id, projectId: 'p1', subject: `Issue ${id}`, status: 'open', priority: 'medium',
            issuetype: { name: 'Bug', get() { return null; } }, dateModified: '2026-01-01', ...extra
        });
        let blocker = { id: 99, issueNumber: 99, projectId: 'p1', projectShortcode: 'APROM' };
        this.set('milestone', { id: 1, issues: [
            issue(1),
            issue(2),
            issue(3, { status: 'deferred' })
        ] });
        this.set('blockers', { for: (id) => (String(id) === '3' || String(id) === '1' ? [blocker] : []) });
        this.set('statuses', [{ id: 1, name: 'open' }, { id: 2, name: 'deferred' }]);
        this.set('noop', () => {});
        this.set('statusClass', {});

        await render(hbs`
            <div class="board">
                <AppUi::TaskBoard::Milestones
                    @milestone={{this.milestone}}
                    @statuses={{this.statuses}}
                    @statusClass={{this.statusClass}}
                    @blockers={{this.blockers}}
                    @selectIssue={{this.noop}}
                    @getMilestoneProgress={{this.noop}}
                    @getCompletedIssuesCount={{this.noop}}
                />
            </div>
        `);

        assert.dom('[data-test-blocked-by]').exists({ count: 2 }, 'only the two blocked cards show the tag');
        let cards = [...this.element.querySelectorAll('.task-card__blocked-by')];
        assert.dom('.task-card__time-left').exists({ count: 2 }, 'the deferred card has no time-left row');
        cards.forEach((wrap) => {
            assert.true(wrap.nextElementSibling?.classList.contains('task-card__footer'), 'the tag row is directly above the footer');
            assert.dom('.task-card__footer [data-test-blocked-by]').doesNotExist();
            assert.strictEqual(wrap.textContent.replace(/\s+/g, ' ').trim(), 'Blocked by #99');
        });
    });

    module('rows picker placement', function () {
        let renderBoard = (context) => render(hbs`
            <div class="board">
                <AppUi::TaskBoard::Milestones
                    @milestone={{this.milestone}}
                    @statuses={{this.statuses}}
                    @statusClass={{this.statusClass}}
                    @rowsBy="none"
                    @onRowsChange={{this.noop}}
                    @selectIssue={{this.noop}}
                    @getMilestoneProgress={{this.noop}}
                    @getCompletedIssuesCount={{this.noop}}
                />
            </div>
        `, context);

        test('above 767px the picker is the first item of the totals line and there is no lanes bar', async function (assert) {
            this.owner.register('service:viewport', class extends Service { isPhone = false; });
            this.set('milestone', { id: 1, issues: [] });
            this.set('statuses', [{ id: 1, name: 'open' }]);
            this.set('noop', () => {});
            this.set('statusClass', {});
            await renderBoard(this);

            assert.dom('[data-test-rows-picker]').exists({ count: 1 });
            assert.dom('.task-board__totals > [data-test-rows-picker]:first-child').exists('first in the totals line');
            assert.dom('.task-board__lanes-bar').doesNotExist();
        });

        test('at 767px and below the picker sits at the start of the lanes bar, beside the chips', async function (assert) {
            this.owner.register('service:viewport', class extends Service { isPhone = true; });
            this.set('milestone', { id: 1, issues: [] });
            this.set('statuses', [{ id: 1, name: 'open' }]);
            this.set('noop', () => {});
            this.set('statusClass', {});
            await renderBoard(this);

            assert.dom('[data-test-rows-picker]').exists({ count: 1 });
            assert.dom('.task-board__lanes-bar [data-test-rows-picker]').exists();
            assert.dom('.task-board__totals [data-test-rows-picker]').doesNotExist();
            assert.dom('.task-board__lanes-bar [data-lane-chip]').exists();
        });
    });

    module('rows', function (rowHooks) {
        let clearRows = () => Object.keys(window.localStorage)
            .filter((key) => key.startsWith('board-collapsed-rows:'))
            .forEach((key) => window.localStorage.removeItem(key));

        rowHooks.beforeEach(function () {
            clearRows();
            let issue = (id, extra = {}) => ({
                id, issueNumber: id, subject: `Issue ${id}`, status: 'open', priority: 'medium', assignee: null, typeId: null,
                issuetype: { name: 'Bug', get() { return null; } }, dateModified: `2026-01-0${id}`, ...extra
            });
            this.set('milestone', { id: 1, issues: [
                issue(1, { assignee: 'u2', typeId: 't2', priority: 'low' }),
                issue(2, { assignee: 'u1', typeId: 't1', priority: 'high', status: 'done' }),
                issue(3, { assignee: 'u2', typeId: 't2', priority: 'blocker' })
            ] });
            let member = (id, name) => ({ id, name, get(key) { return this[key]; } });
            this.set('members', [member('u1', 'Zoe Zed'), member('u2', 'Adam Ash'), member('u3', 'Mia Moe')]);
            this.set('issueTypes', [{ id: 't1', name: 'Story' }, { id: 't2', name: 'Bug' }]);
            this.set('statuses', [{ id: 1, name: 'open' }, { id: 2, name: 'done' }]);
            this.set('noop', () => {});
            this.set('statusClass', {});
            this.set('rowsBy', 'none');
        });

        rowHooks.afterEach(clearRows);

        let renderBoard = (context) => render(hbs`
            <div class="board">
                <AppUi::TaskBoard::Milestones
                    @milestone={{this.milestone}}
                    @statuses={{this.statuses}}
                    @statusClass={{this.statusClass}}
                    @members={{this.members}}
                    @issueTypes={{this.issueTypes}}
                    @rowsBy={{this.rowsBy}}
                    @selectIssue={{this.noop}}
                    @getMilestoneProgress={{this.noop}}
                    @getCompletedIssuesCount={{this.noop}}
                />
            </div>
        `, context);

        let rowNames = (element) => [...element.querySelectorAll('[data-test-row-name]')].map((el) => el.textContent.trim());
        let cellIssues = (element, field, value, status) => [...element.querySelectorAll(
            `[data-row-field="${field}"][data-row-value="${value}"][data-field-status="${status}"] [data-field-issue-id]`
        )].map((el) => el.getAttribute('data-field-issue-id'));

        test('none renders today\'s board: lanes straight under the board, no row heads or row attributes', async function (assert) {
            await renderBoard(this);

            assert.dom('[data-test-row-head]').doesNotExist();
            assert.dom('[data-row-field]').doesNotExist();
            assert.dom('.task-board__lanes').doesNotHaveClass('task-board__lanes--rows');
            assert.dom('.task-board__lanes').doesNotHaveAttribute('style');
            assert.dom('.task-board__lanes > .task-board__lane').exists({ count: 2 }, 'one lane per status, as today');
            assert.dom('[data-field-issue-id]').exists({ count: 3 });
            assert.dom('[data-lane-header-strip] [data-lane-head]').exists({ count: 2 }, 'one head strip');
        });

        test('rows by assignee: users by name, Unassigned last, cards in the cell of their row and status', async function (assert) {
            this.set('rowsBy', 'assignee');
            await renderBoard(this);

            assert.deepEqual(rowNames(this.element), ['Adam Ash', 'Zoe Zed', 'Unassigned'], 'members without issues are left out, Unassigned is kept');
            assert.dom('[data-test-row-head="assignee:u2"] [data-test-avatar]').exists('the row head has the avatar');
            assert.dom('[data-test-row-head="assignee:u2"] [data-test-row-count]').hasText('2 issues');
            assert.dom('[data-test-row-head="assignee:u1"] [data-test-row-count]').hasText('1 issue');
            assert.dom('[data-test-row-head="assignee:"] [data-test-row-count]').hasText('0 issues');
            assert.deepEqual(cellIssues(this.element, 'assignee', 'u2', 'open'), ['3', '1'], 'newest first, as the lanes sort');
            assert.deepEqual(cellIssues(this.element, 'assignee', 'u1', 'done'), ['2']);
            assert.dom('.task-board__lanes > .task-board__lane').exists({ count: 6 }, 'one cell per row and status');
            assert.dom('[data-row-field="assignee"][data-field-milestone-id="1"][data-field-status="open"]').exists({ count: 3 }, 'cells keep the drag attributes');
            assert.dom('[data-lane-header-strip] [data-lane-head]').exists({ count: 2 }, 'still one head strip');
        });

        test('empty cells show No issues', async function (assert) {
            this.set('rowsBy', 'assignee');
            await renderBoard(this);

            assert.dom('[data-row-value="u2"][data-field-status="done"] [data-lane-empty="done"]').hasText('No issues');
            assert.dom('[data-row-value="u2"][data-field-status="open"] [data-lane-empty]').doesNotExist();
            assert.dom('[data-row-value=""][data-field-status="open"] [data-lane-empty="open"]').exists('the empty Unassigned row shows empty cells');
        });

        test('rows by type follow the project type order; rows by priority run blocker to low', async function (assert) {
            this.set('rowsBy', 'type');
            await renderBoard(this);

            assert.deepEqual(rowNames(this.element), ['Story', 'Bug']);
            assert.deepEqual(cellIssues(this.element, 'type', 't2', 'open'), ['3', '1']);

            this.set('rowsBy', 'priority');
            assert.deepEqual(rowNames(this.element), ['Blocker', 'High', 'Low']);
            assert.dom('[data-test-row-head="priority:blocker"] .app-ui-priority-icon').exists();
            assert.deepEqual(cellIssues(this.element, 'priority', 'low', 'open'), ['1']);
        });

        test('a row collapses to its head and the choice is remembered per field', async function (assert) {
            this.set('rowsBy', 'assignee');
            await renderBoard(this);

            assert.dom('[data-test-row-toggle="assignee:u2"]').hasAttribute('aria-expanded', 'true');
            await click('[data-test-row-toggle="assignee:u2"]');

            assert.dom('[data-test-row-toggle="assignee:u2"]').hasAttribute('aria-expanded', 'false');
            assert.dom('[data-row-value="u2"]').doesNotExist('the collapsed row has no cells');
            assert.dom('[data-test-row-head="assignee:u2"]').exists('the head stays');
            assert.dom('[data-row-value="u1"]').exists({ count: 2 }, 'other rows stay open');

            this.set('rowsBy', 'priority');
            assert.dom('[data-row-field="priority"]').exists({ count: 6 }, 'another field has its own collapsed rows');

            this.set('rowsBy', 'assignee');
            assert.dom('[data-row-value="u2"]').doesNotExist('the collapsed row is remembered');

            await renderBoard(this);
            assert.dom('[data-test-row-toggle="assignee:u2"]').hasAttribute('aria-expanded', 'false', 'and survives a new render');
        });

        test('Add to <status> inside a row presets the status and the row value', async function (assert) {
            let defaults = [];
            class QuickCreateStub extends Component {
                constructor() {
                    super(...arguments);
                    defaults.push(this.args.defaults);
                }
            }
            this.owner.register('component:issue/quick-create-modal', setComponentTemplate(hbs``, QuickCreateStub));
            this.set('rowsBy', 'assignee');
            await renderBoard(this);

            await click('[data-row-value="u1"] [data-lane-add="open"]');
            assert.deepEqual(defaults[0], { statusId: 1, status: 'open', milestoneId: 1, assignee: 'u1', assignedTo: this.members[0] });
        });

        test('Add to <status> in the Unassigned row leaves the new issue unassigned', async function (assert) {
            let defaults = [];
            class QuickCreateStub extends Component {
                constructor() {
                    super(...arguments);
                    defaults.push(this.args.defaults);
                }
            }
            this.owner.register('component:issue/quick-create-modal', setComponentTemplate(hbs``, QuickCreateStub));
            this.set('rowsBy', 'assignee');
            await renderBoard(this);

            await click('[data-row-value=""] [data-lane-add="done"]');
            assert.deepEqual(defaults[0], { statusId: 2, status: 'done', milestoneId: 1, assignee: null, assignedTo: null });
        });

        test('an issue whose assignee or priority changes elsewhere moves to its new row', async function (assert) {
            class Issue {
                @tracked assignee;
                @tracked priority;
                constructor(fields) {
                    Object.assign(this, fields);
                }
            }
            this.set('milestone', { ...this.milestone, issues: this.milestone.issues.map((issue) => new Issue(issue)) });
            this.set('rowsBy', 'assignee');
            await renderBoard(this);

            this.milestone.issues[0].assignee = 'u1';
            await settled();
            assert.deepEqual(cellIssues(this.element, 'assignee', 'u1', 'open'), ['1']);
            assert.deepEqual(cellIssues(this.element, 'assignee', 'u2', 'open'), ['3']);

            this.set('rowsBy', 'priority');
            this.milestone.issues[0].priority = 'blocker';
            await settled();
            assert.deepEqual(cellIssues(this.element, 'priority', 'blocker', 'open'), ['3', '1']);
            assert.dom('[data-test-row-head="priority:low"]').doesNotExist('the emptied row goes away');
        });
    });
});
