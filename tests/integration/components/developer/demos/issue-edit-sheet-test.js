/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import Service from '@ember/service';
import { render, click, fillIn, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | developer/demos/issue-edit-sheet', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.created = [];
		const test = this;
		this.owner.register('service:store', class extends Service {
			peekAll() { return []; }
			async query() { return []; }
			createRecord(model) { test.created.push(model); return { save: async () => ({}) }; }
		});
		this.set('entry', { name: 'issue-edit-sheet', label: 'Issue edit sheet', status: 'experimental', summary: 's', usedIn: [] });
	});

	test('Open shows the sheet with every field; Save logs the values and the comment without the store', async function (assert) {
		await render(hbs`<Developer::Demos::IssueEditSheet @entry={{this.entry}} />`);
		await click('[data-test-demo-edit-sheet-open]');
		assert.dom('[data-test-demo-edit-sheet] [data-field="issueEdit.status"]').exists();
		await fillIn('[data-field="issueEdit.comment"] textarea', 'Looks good');
		await click('[data-btn="save"]');
		await waitUntil(() => !document.querySelector('[data-test-demo-edit-sheet]'));
		assert.deepEqual(this.created, [], 'the demo never reaches the store');
	});

	test('dates only hides the fields and shows the extra section; error keeps the sheet open', async function (assert) {
		await render(hbs`<Developer::Demos::IssueEditSheet @entry={{this.entry}} />`);
		await click('[data-entry-controls] [data-state="dates only"]');
		await click('[data-test-demo-edit-sheet-open]');
		assert.dom('[data-field="issueEdit.status"]').doesNotExist();
		assert.dom('[data-test-demo-edit-sheet] .app-ui-box').exists();
		await click('.app-ui-modal [data-btn="save"]');
		await waitUntil(() => !document.querySelector('[data-test-demo-edit-sheet]'));
		await click('[data-entry-controls] [data-state="error"]');
		await click('[data-test-demo-edit-sheet-open]');
		await click('[data-btn="save"]');
		assert.dom('[data-test-issue-edit-error]').hasText('The milestone Sprint 2 is closed.');
	});
});
