/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import CurrentUserStub from '../../../stub-services/current-user-stub';

module('Integration | Component | developer/demos/issue-tooltip', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.owner.register('service:current-user', CurrentUserStub);
		this.set('entry', { name: 'issue-tooltip', label: 'Issue tooltip', status: 'experimental', summary: 's', usedIn: [] });
	});

	test('shows time and links, and leaves each out in its state', async function (assert) {
		await render(hbs`<Developer::Demos::IssueTooltip @entry={{this.entry}} />`);
		assert.dom('[data-test-gantt-tooltip-time]').exists();
		assert.dom('[data-test-gantt-tooltip-links]').exists();
		await click('[data-state="without time"]');
		assert.dom('[data-test-gantt-tooltip-time]').doesNotExist();
		assert.dom('[data-test-gantt-tooltip-links]').exists();
		await click('[data-state="without links"]');
		assert.dom('[data-test-gantt-tooltip-time]').exists();
		assert.dom('[data-test-gantt-tooltip-links]').doesNotExist();
	});
});
