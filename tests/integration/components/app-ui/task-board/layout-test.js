/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { chooseOption, selectedItemSelector } from 'prometheus/tests/helpers/select';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/task-board layout', function (hooks) {
    setupRenderingTest(hooks);

    test('the milestone bar holds the tabs and the search, the progress is on the totals line', async function (assert) {
        this.set('milestones', Array.from({ length: 8 }, (_, i) => ({
            id: i + 1,
            name: `Milestone number ${i + 1}`,
            milestoneType: 'sprint',
            issues: []
        })));
        this.set('querySchema', { fields: [] });
        this.set('statuses', []);
        this.set('statusClass', {});
        this.set('noop', () => 0);

        await render(hbs`
            <div class="board" style="width: 900px">
                <AppUi::TaskBoard @milestones={{this.milestones}} @querySchema={{this.querySchema}} @statuses={{this.statuses}} @statusClass={{this.statusClass}} @selectIssue={{this.noop}} @getMilestoneProgress={{this.noop}} @getCompletedIssuesCount={{this.noop}} />
            </div>
        `);

        assert.dom('[data-test-task-board-bar] [data-milestone-tab]').exists({ count: 8 }, 'all tabs are in the bar');
        assert.dom('[data-test-task-board-bar] [data-milestones-taskboard-search]').exists('the search is in the bar');
        assert.dom('[data-test-task-board-bar] [data-milestone-progress]').doesNotExist('the bar holds no progress');
        assert.dom('[data-milestone-details] .task-board__totals [data-milestone-progress]').exists('the open milestone shows its progress on the totals line');
        assert.dom('.task-board__totals .task-board__complete').exists('Complete milestone is on the totals line');
        assert.dom('[data-add="milestone-create"]').doesNotExist('no New milestone button in the tab row');
    });

    test('the milestone tabs and the search are stacked, the Rows picker bar has its own class', async function (assert) {
        this.set('milestones', [{ id: 1, name: 'M1', milestoneType: 'sprint', issues: [] }]);
        this.set('querySchema', { fields: [] });
        this.set('statuses', []);
        this.set('statusClass', {});
        this.set('noop', () => 0);

        await render(hbs`
            <div class="board">
                <AppUi::TaskBoard @milestones={{this.milestones}} @querySchema={{this.querySchema}} @statuses={{this.statuses}} @statusClass={{this.statusClass}} @selectIssue={{this.noop}} @getMilestoneProgress={{this.noop}} @getCompletedIssuesCount={{this.noop}} />
            </div>
        `);

        const box = document.querySelector('[data-test-task-board-bar]');
        const tab = box.querySelector('[data-milestone-tab]').getBoundingClientRect();
        const search = box.querySelector('[data-milestones-taskboard-search]').getBoundingClientRect();
        assert.ok(search.top >= tab.bottom - 1, 'the search row is below the tabs');
        assert.notEqual(getComputedStyle(box).display, 'flex', 'the box is not a flex row');
        assert.dom('.task-board__lanes-bar').exists('the Rows picker bar renders');
    });

    test('every milestone tab shows its issue count, 0 when empty', async function (assert) {
        this.set('milestones', [
            { id: null, name: 'Backlog', milestoneType: 'backlog', issues: [{ id: 1 }, { id: 2 }] },
            { id: 5, name: 'Sprint', milestoneType: 'sprint', issues: [] }
        ]);
        this.set('statuses', []);
        this.set('statusClass', {});
        this.set('noop', () => 0);

        await render(hbs`<AppUi::TaskBoard @milestones={{this.milestones}} @statuses={{this.statuses}} @statusClass={{this.statusClass}} @selectIssue={{this.noop}} @getMilestoneProgress={{this.noop}} @getCompletedIssuesCount={{this.noop}} />`);

        let counts = [...this.element.querySelectorAll('[data-milestone-tab] [data-tab-count]')];
        assert.deepEqual(counts.map((el) => el.textContent.trim()), ['2', '0'], 'counts are shown');
    });
    test('tabs are labelled with the milestone name, the Backlog without "undefined"', async function (assert) {
        this.set('milestones', [
            { id: null, milestoneType: 'backlog', issues: [{ id: 1 }] },
            { id: 5, name: 'Claude-v1', milestoneType: 'milestone', issues: [] }
        ]);
        this.set('noop', () => 0);

        await render(hbs`<AppUi::TaskBoard @milestones={{this.milestones}} @statuses={{(array)}} @statusClass={{(hash)}} @selectIssue={{this.noop}} @getMilestoneProgress={{this.noop}} @getCompletedIssuesCount={{this.noop}} />`);

        let names = [...this.element.querySelectorAll('[data-milestone-tab-name]')].map((el) => el.textContent.trim());
        assert.deepEqual(names, ['Backlog', 'Claude-v1']);
    });

    test('the progress bar has a width and the count and dates show', async function (assert) {
        this.set('milestones', [
            { id: 5, name: 'Sprint 1', milestoneType: 'sprint', startDate: '2026-11-01', endDate: '2026-11-30', issues: [{ id: 1 }, { id: 2 }] }
        ]);
        this.set('noop', () => 0);
        this.set('progress', () => 50);
        this.set('completed', () => 1);

        await render(hbs`<div class="board"><AppUi::TaskBoard @milestones={{this.milestones}} @statuses={{(array)}} @statusClass={{(hash)}} @selectIssue={{this.noop}} @getMilestoneProgress={{this.progress}} @getCompletedIssuesCount={{this.completed}} /></div>`);

        assert.ok(this.element.querySelector('[data-milestone-progress] [role="progressbar"]').getBoundingClientRect().width > 50, 'the bar has a width');
        assert.dom('[data-milestone-count]').includesText('1/2');
        assert.dom('[data-milestone-count]').includesText('Issues', 'the count is labelled');
        assert.dom('[data-milestone-count]').doesNotIncludeText('Missing translation');
        assert.dom('[data-milestone-dates]').exists();
    });
    test('the phone milestone dropdown lists every milestone with its count and switches the milestone like a tab', async function (assert) {
        this.set('milestones', [
            { id: null, name: 'Backlog', milestoneType: 'backlog', issues: [{ id: 1 }, { id: 2 }] },
            { id: 5, name: 'Sprint 5', milestoneType: 'sprint', issues: [] }
        ]);
        this.set('statuses', []);
        this.set('statusClass', {});
        this.set('noop', () => 0);
        this.set('activeMilestoneId', '5');
        this.set('changeMilestone', (key) => assert.step(`change ${key}`));

        await render(hbs`<AppUi::TaskBoard @milestones={{this.milestones}} @activeMilestoneId={{this.activeMilestoneId}} @onMilestoneChange={{this.changeMilestone}} @statuses={{this.statuses}} @statusClass={{this.statusClass}} @selectIssue={{this.noop}} @getMilestoneProgress={{this.noop}} @getCompletedIssuesCount={{this.noop}} />`);

        assert.dom('[data-test-task-board-bar] [data-test-milestone-select]').exists('the dropdown is in the bar');
        assert.dom(selectedItemSelector('[data-test-milestone-select]')).hasText('Sprint 5 (0)', 'the open milestone is selected');

        await chooseOption('[data-test-milestone-select]', 'Backlog (2)');
        assert.verifySteps(['change backlog'], 'picking reports the milestone key like a tab');
    });

    test('the search row stays below the navigation drawer and above the lane heads', async function (assert) {
        this.set('milestones', []);
        this.set('statuses', []);
        this.set('statusClass', {});
        this.set('querySchema', { fields: [] });
        this.set('noop', () => 0);

        await render(hbs`
            <div class="board">
                <AppUi::TaskBoard @milestones={{this.milestones}} @querySchema={{this.querySchema}} @statuses={{this.statuses}} @statusClass={{this.statusClass}} @selectIssue={{this.noop}} @getMilestoneProgress={{this.noop}} @getCompletedIssuesCount={{this.noop}} />
            </div>
            <div data-test-z-probe></div>
            <div data-test-z-lane></div>
        `);

        Object.assign(this.element.querySelector('[data-test-z-probe]').style, { position: 'fixed', zIndex: 'var(--p4m-z-drawer-scrim)' });
        Object.assign(this.element.querySelector('[data-test-z-lane]').style, { position: 'relative', zIndex: 'var(--p4m-z-local-3)' });

        const z = (selector) => parseInt(getComputedStyle(document.querySelector(selector)).zIndex, 10);
        const search = z('.task-board__search');

        assert.true(search < z('[data-test-z-probe]'), 'the drawer scrim covers the search row');
        assert.true(search > z('[data-test-z-lane]'), 'the search menus open above the lane heads');
    });
});
