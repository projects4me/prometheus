/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

const LIST = hbs`
  <Calendar::WorkspaceCalendars
    @ownCalendar={{this.own}}
    @rows={{this.rows}}
    @page={{this.page}}
    @listError={{this.listError}}
    @onToggle={{this.onToggle}}
    @onRetry={{this.onRetry}}
    @onRetryList={{this.onRetryList}}
    @onPageChange={{this.onPageChange}}
  />
`;

module('Integration | Component | calendar/workspace-calendars', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.own = { name: 'Prometheus', code: 'APROM' };
		this.rows = [
			{ code: 'AGAIA', name: 'Gaia', checked: true, failed: false },
			{ code: 'AH', name: 'Hermes', checked: false, failed: false }
		];
		this.page = { offset: 0, limit: 20, hasMore: false, count: 2 };
		this.toggles = [];
		this.retried = [];
		this.onToggle = (code, checked) => this.toggles.push([code, checked]);
		this.onRetry = (code) => this.retried.push(code);
		this.onRetryList = () => this.retried.push('list');
		this.onPageChange = (offset) => this.retried.push(offset);
	});

	test('this project is always on; the others are checkboxes with their code', async function (assert) {
		await render(LIST);

		assert.dom('[data-test-calendar-own-calendar] input[type="checkbox"]').isChecked().isDisabled();
		assert.dom('[data-test-calendar-own-calendar]').hasText('Prometheus (APROM)');
		assert.dom('[data-test-calendar-shared-row]').exists({ count: 2 });
		assert.dom('[data-test-calendar-shared-toggle="AGAIA"]').isChecked();
		assert.dom('[data-test-calendar-shared-toggle="AH"]').isNotChecked();
		assert.dom('[data-test-calendar-shared-row="AH"]').hasText('Hermes (AH)');
		assert.dom('[data-test-calendar-shared-pager]').doesNotExist('one page needs no pager');
	});

	test('ticking and unticking report the project code', async function (assert) {
		await render(LIST);

		await click('[data-test-calendar-shared-toggle="AH"]');
		await click('[data-test-calendar-shared-toggle="AGAIA"]');
		assert.deepEqual(this.toggles, [
			['AH', true],
			['AGAIA', false]
		]);
	});

	test('a ticked project that failed shows a warning with Try again in its row only', async function (assert) {
		this.rows = [
			{ code: 'AGAIA', name: 'Gaia', checked: true, failed: true },
			{ code: 'AH', name: 'Hermes', checked: true, failed: false }
		];
		await render(LIST);

		assert.dom('[data-test-calendar-shared-error="AGAIA"]').exists();
		assert.dom('[data-test-calendar-shared-error="AH"]').doesNotExist();
		await click('[data-test-calendar-shared-retry="AGAIA"]');
		assert.deepEqual(this.retried, ['AGAIA']);
	});

	test('a project outside a workspace shows only itself', async function (assert) {
		this.rows = [];
		await render(LIST);

		assert.dom('[data-test-calendar-own-calendar]').exists();
		assert.dom('[data-test-calendar-shared-row]').doesNotExist();
		assert.dom('.calendar-workspace-calendars__label').exists({ count: 1 });
	});

	test('the list pages when there is more, and a failed list offers Try again', async function (assert) {
		this.page = { offset: 0, limit: 20, hasMore: true, count: 20 };
		this.listError = true;
		await render(LIST);

		assert.dom('[data-test-calendar-shared-pager]').exists();
		await click('[data-test-pager-next]');
		await click('[data-test-calendar-shared-list-retry]');
		assert.deepEqual(this.retried, [20, 'list']);
	});
});
