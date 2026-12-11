/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, fillIn, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';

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
			aiMode: 'asked',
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
				this.aiMode = 'asked';
			}
		};
		test.destroyed = 0;
		test.destroyFail = null;
		test.allowDelete = true;
		test.allowUpdate = true;
		test.deleted = 0;
		test.answer = true;
		test.asked = null;
		test.doc.destroyRecord = async function () {
			test.destroyed++;
			if (test.destroyFail) {
				throw test.destroyFail;
			}
		};
		test.onDeleted = () => test.deleted++;
		test.owner.register(
			'service:acl',
			class extends Service {
				checkAccess(context) {
					if (context === 'doc.update') {
						return test.allowUpdate;
					}
					return context === 'doc.delete' ? test.allowDelete : true;
				}
			}
		);
		test.owner.register(
			'service:confirm-prompt',
			class extends Service {
				async ask(options) {
					test.asked = options;
					return test.answer;
				}
			}
		);
		test.onClose = () => test.closed++;
		test.onSaved = () => test.saved++;
	});

	const open = () =>
		render(hbs`<Docs::SettingsModal @doc={{this.doc}} @onClose={{this.onClose}} @onSaved={{this.onSaved}} @onDeleted={{this.onDeleted}} />`);

	test('it shows the saved title and lock state', async function (assert) {
		this.doc.locked = true;
		this.allowDelete = false;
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

	test('Save sends the chosen AI mode', async function (assert) {
		await open();
		assert.dom('[data-field="docs-settings-ai-mode"] .ember-power-select-selected-item').includesText('When asked');
		await click('[data-field="docs-settings-ai-mode"] .ember-power-select-trigger');
		let option = [...document.querySelectorAll('.ember-power-select-option')].find((el) => el.textContent.includes('Only my blocks'));
		assert.ok(option.textContent.includes('Unprompted too'), 'the option shows its description');
		await click(option);
		await click('[data-btn="save"]');
		await waitUntil(() => this.closed === 1);
		assert.strictEqual(this.doc.aiMode, 'mine');
	});

	test('a refused save puts the AI mode back', async function (assert) {
		this.fail = { errors: [{ detail: 'Refused.' }] };
		await open();
		await click('[data-field="docs-settings-ai-mode"] .ember-power-select-trigger');
		await click([...document.querySelectorAll('.ember-power-select-option')].find((el) => el.textContent.includes('Off')));
		await click('[data-btn="save"]');
		await waitUntil(() => document.querySelector('[data-test-docs-settings-error]'));
		assert.strictEqual(this.doc.aiMode, 'asked');
		assert.dom('[data-field="docs-settings-ai-mode"] .ember-power-select-selected-item').includesText('When asked');
	});

	test('without doc.update the settings are read-only and there is no Save', async function (assert) {
		this.allowUpdate = false;
		this.doc.locked = true;
		this.doc.aiMode = 'mine';
		await open();
		assert.dom(TITLE).doesNotExist();
		assert.dom('[data-test-docs-settings-readonly="title"]').includesText('Release plan');
		assert.dom('[data-test-docs-settings-readonly="lock"]').hasText('Yes');
		assert.dom('[data-test-docs-settings-readonly="aiMode"]').hasText('Only my blocks');
		assert.dom('[data-btn="save"]').doesNotExist();
		assert.dom('[data-btn="cancel"]').hasText('Close');
		assert.dom('[data-btn="left"]').exists('Delete still follows doc.delete');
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

	test('Delete doc is hidden without doc.delete', async function (assert) {
		this.allowDelete = false;
		await open();
		assert.dom('[data-btn="left"]').doesNotExist();
	});

	test('Delete doc asks with the title, destroys the doc and tells the page', async function (assert) {
		await open();
		assert.dom('[data-btn="left"]').hasText('Delete doc');
		await click('[data-btn="left"]');
		await waitUntil(() => this.deleted === 1);
		assert.deepEqual(this.asked.messageParams, { title: 'Release plan' });
		assert.strictEqual(this.destroyed, 1);
		assert.strictEqual(this.closed, 0, 'the page closes the modal');
	});

	test('declining the confirm keeps the doc and the modal', async function (assert) {
		this.answer = false;
		await open();
		await click('[data-btn="left"]');
		await waitUntil(() => document.querySelector('[data-test-docs-settings-modal]'));
		assert.strictEqual(this.destroyed, 0);
		assert.strictEqual(this.closed, 0);
		assert.dom('[data-test-docs-settings-modal]').exists();
	});

	test('a refused delete rolls back and shows the error in the modal', async function (assert) {
		this.destroyFail = { errors: [{ detail: 'Only the owner can delete this doc.' }] };
		await open();
		await click('[data-btn="left"]');
		await waitUntil(() => document.querySelector('[data-test-docs-settings-error]'));
		assert.strictEqual(this.rolledBack, 1);
		assert.dom('[data-test-docs-settings-error]').hasText('Only the owner can delete this doc.');
		assert.strictEqual(this.deleted, 0);
		assert.strictEqual(this.closed, 0);
	});
});
