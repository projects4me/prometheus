/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, fillIn, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';
import { CollabRequestError } from 'prometheus/utils/docs/collab-messages';

const NAME = '[data-field="docs-name-version-name"] input';
const SAVE = '[data-btn="save"]';

module('Integration | Component | docs/name-version-modal', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		let test = this;
		test.names = [];
		test.fail = null;
		test.hold = false;
		test.release = null;
		test.closed = 0;
		test.named = [];
		test.owner.register(
			'service:doc-collab',
			class extends Service {
				async nameVersion(name) {
					test.names.push(name);
					if (test.hold) {
						await new Promise((resolve) => (test.release = resolve));
					}
					if (test.fail) {
						throw new CollabRequestError(test.fail);
					}
					return 'v1';
				}
			}
		);
		test.onClose = () => test.closed++;
		test.onNamed = (id) => test.named.push(id);
		test.timeouts = 0;
		test.onTimeout = () => test.timeouts++;
	});

	const open = () => render(hbs`<Docs::NameVersionModal @onClose={{this.onClose}} @onNamed={{this.onNamed}} @onTimeout={{this.onTimeout}} />`);

	test('Save is disabled for an empty or blank name and shows the count', async function (assert) {
		await open();
		assert.dom(SAVE).isDisabled();
		await fillIn(NAME, '   ');
		assert.dom(SAVE).isDisabled();
		await fillIn(NAME, 'Draft');
		assert.dom(SAVE).isNotDisabled();
		assert.dom('.field-text__count').hasText('5/200');
	});

	test('Save sends the trimmed name, tells the page and closes', async function (assert) {
		await open();
		await fillIn(NAME, '  Before launch ');
		await click(SAVE);
		await waitUntil(() => this.closed === 1);
		assert.deepEqual(this.names, ['Before launch']);
		assert.deepEqual(this.named, ['v1']);
	});

	test('Save is disabled while the request is pending', async function (assert) {
		this.hold = true;
		await open();
		await fillIn(NAME, 'Draft');
		click(SAVE);
		await waitUntil(() => this.names.length === 1);
		assert.dom(SAVE).isDisabled();
		assert.strictEqual(this.names.length, 1);
		this.release();
		await waitUntil(() => this.closed === 1);
	});

	test('a failure shows a message by code and stays open', async function (assert) {
		this.fail = 'doc_locked';
		await open();
		await fillIn(NAME, 'Draft');
		await click(SAVE);
		await waitUntil(() => document.querySelector('[data-test-docs-name-version-error]'));
		assert.dom('[data-test-docs-name-version-error]').hasText('The doc is locked, so its versions cannot be named.');
		assert.strictEqual(this.closed, 0);
		assert.deepEqual(this.named, []);
	});

	test('an unknown code shows the generic message', async function (assert) {
		this.fail = 'something_new';
		await open();
		await fillIn(NAME, 'Draft');
		await click(SAVE);
		await waitUntil(() => document.querySelector('[data-test-docs-name-version-error]'));
		assert.dom('[data-test-docs-name-version-error]').hasText('The version could not be named.');
	});

	test('a timeout says the version may be named already and tells the page to reload the list', async function (assert) {
		this.fail = 'timeout';
		await open();
		await fillIn(NAME, 'Draft');
		await click(SAVE);
		await waitUntil(() => document.querySelector('[data-test-docs-name-version-error]'));
		assert.dom('[data-test-docs-name-version-error]').includesText('the version may be named already');
		assert.strictEqual(this.timeouts, 1);
		assert.strictEqual(this.closed, 0);
	});

	test('other failures do not reload the list', async function (assert) {
		this.fail = 'doc_locked';
		await open();
		await fillIn(NAME, 'Draft');
		await click(SAVE);
		await waitUntil(() => document.querySelector('[data-test-docs-name-version-error]'));
		assert.strictEqual(this.timeouts, 0);
	});
});
