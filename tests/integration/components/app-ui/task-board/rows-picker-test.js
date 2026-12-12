/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/task-board rows picker', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.set('milestones', [{ id: 1, name: 'M1', milestoneType: 'sprint', issues: [] }]);
        this.set('querySchema', { fields: [] });
        this.set('statuses', []);
        this.set('statusClass', {});
        this.set('noop', () => 0);
        this.set('picked', []);
        this.set('onRowsChange', (value) => this.picked.push(value));
        this.set('rowsBy', 'none');
    });

    async function renderBoard() {
        await render(hbs`
            <AppUi::TaskBoard @milestones={{this.milestones}} @querySchema={{this.querySchema}} @statuses={{this.statuses}} @statusClass={{this.statusClass}} @selectIssue={{this.noop}} @getMilestoneProgress={{this.noop}} @getCompletedIssuesCount={{this.noop}} @rowsBy={{this.rowsBy}} @onRowsChange={{this.onRowsChange}} />
        `);
    }

    test('the picker lists None, Assignee, Type and Priority with a check on the current one', async function (assert) {
        this.set('rowsBy', 'type');
        await renderBoard();
        await click('[data-test-rows-picker] [data-test-dropdown-trigger]');

        assert.dom('[data-rows-choice]').exists({ count: 4 });
        assert.dom('[data-rows-choice="type"] [data-icon="check"]').exists('the current choice is checked');
        assert.dom('[data-rows-choice="none"] [data-icon="check"]').doesNotExist();
        assert.dom('[data-test-rows-picker] .task-board__rows-label').hasText('Rows: Type');
    });

    test('the picker is highlighted unless the rows are none', async function (assert) {
        await renderBoard();
        assert.dom('[data-test-rows-picker] [data-test-dropdown-trigger]').doesNotHaveClass('app-ui-button--primary');

        this.set('rowsBy', 'priority');
        assert.dom('[data-test-rows-picker] [data-test-dropdown-trigger]').hasClass('app-ui-button--primary');
    });

    test('an unknown rows value shows None', async function (assert) {
        this.set('rowsBy', 'bogus');
        await renderBoard();
        assert.dom('[data-test-rows-picker] .task-board__rows-label').hasText('Rows: None');
    });

    test('picking a choice reports it and closes the menu', async function (assert) {
        await renderBoard();
        await click('[data-test-rows-picker] [data-test-dropdown-trigger]');
        await click('[data-rows-choice="assignee"]');

        assert.deepEqual(this.picked, ['assignee']);
        assert.dom('[data-test-rows-picker] [data-test-dropdown-menu]').doesNotHaveClass('is-open');
    });
});
