/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, fillIn, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

const TITLE = '[data-field="docs-settings-title"] input';
const LOCK = '[data-test-docs-settings-lock] input';

module('Integration | Component | docs/settings-modal', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		let test = this;
		test.saves = 0;
		test.rolledBack = 0;
		test.fail = null;
		test.hold = false;
		test.release = null;
		test.closed = 0;
		test.saved = 0;
		test.doc = {
			title: 'Release plan',
			locked: false,
			async save() {
				test.saves++;
				if (test.hold) {
					await new Promise((resolve) => (test.release = resolve));
				}
				if (test.fail) {
					throw test.fail;
				}
			},
			rollbackAttributes() {
				test.rolledBack++;
				this.title = 'Release plan';
				this.locked = false;
			}
		};
		test.onClose = () => test.closed++;
		test.onSaved = () => test.saved++;
	});

	const open = () =>
		render(hbs`<Docs::SettingsModal @doc={{this.doc}} @onClose={{this.onClose}} @onSaved={{this.onSaved}} />`);

	test('it shows the saved title and lock state', async function (assert) {
		this.doc.locked = true;
		await open();
		assert.dom(TITLE).hasValue('Release plan');
		assert.dom(LOCK).isChecked();
		assert.dom('[data-btn="left"]').doesNotExist();
	});

	test('Save patches the title and the lock, tells the page and closes', async function (assert) {
		await open();
		await fillIn(TITLE, 'Roadmap');
		await click(LOCK);
		await click('[data-btn="save"]');
		await waitUntil(() => this.closed === 1);
		assert.strictEqual(this.doc.title, 'Roadmap');
		assert.true(this.doc.locked);
		assert.strictEqual(this.saved, 1);
	});

	test('Save is disabled without a title', async function (assert) {
		await open();
		await fillIn(TITLE, '  ');
		assert.dom('[data-btn="save"]').isDisabled();
	});

	test('a second submit is dropped while one is pending', async function (assert) {
		this.hold = true;
		await open();
		await fillIn(TITLE, 'Roadmap');
		click('[data-btn="save"]');
		await waitUntil(() => this.saves === 1);
		assert.dom('[data-btn="save"]').isDisabled();
		assert.strictEqual(this.saves, 1);
		this.release();
		await waitUntil(() => this.closed === 1);
	});

	test('a refused save rolls back, shows the error and stays open', async function (assert) {
		this.fail = { errors: [{ detail: 'Only the owner can lock this doc.' }] };
		await open();
		await fillIn(TITLE, 'Roadmap');
		await click(LOCK);
		await click('[data-btn="save"]');
		await waitUntil(() => document.querySelector('[data-test-docs-settings-error]'));
		assert.strictEqual(this.rolledBack, 1);
		assert.dom('[data-test-docs-settings-error]').hasText('Only the owner can lock this doc.');
		assert.dom(TITLE).hasValue('Release plan');
		assert.dom(LOCK).isNotChecked();
		assert.strictEqual(this.closed, 0);
		assert.strictEqual(this.saved, 0);
	});
});
