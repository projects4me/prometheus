/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import Service from '@ember/service';
import EmberObject from '@ember/object';
import { render, click, fillIn, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

const TITLE = '[data-field="doc.title"] input';
const SAVE = 'dialog [data-btn="save"]';

module('Integration | Component | docs/new-doc-modal', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		const test = this;
		this.records = [];
		this.saveResult = () => Promise.resolve();
		this.owner.register(
			'service:store',
			class extends Service {
				createRecord(model, values) {
					let record = EmberObject.create({ ...values, unloaded: false });
					record.id = '7';
					record.save = () => test.saveResult();
					record.unloadRecord = () => record.set('unloaded', true);
					test.records.push(record);
					return record;
				}
			}
		);
		this.owner.register('service:current-user', class extends Service { user = { id: 'u1' }; });
		this.owner.register(
			'service:tracked-project',
			class extends Service {
				getProjectId() {
					return 'p1';
				}
			}
		);
		this.created = [];
		this.set('onCreated', (doc) => this.created.push(doc));
		this.set('onClose', () => {});
	});

	const renderModal = () => render(hbs`<Docs::NewDocModal @onCreated={{this.onCreated}} @onClose={{this.onClose}} />`);

	test('an empty title shows the validation message and saves nothing', async function (assert) {
		await renderModal();
		await click(SAVE);
		assert.dom('[data-field="doc.title"] [data-field-text="message"]').includesText('Enter a title');
		assert.strictEqual(this.records.length, 0, 'no record was created');
	});

	test('create saves a trimmed title for the project and the current user, then reports it', async function (assert) {
		await renderModal();
		await fillIn(TITLE, '  Release plan ');
		await click(SAVE);
		let [record] = this.records;
		assert.strictEqual(record.title, 'Release plan');
		assert.strictEqual(record.projectId, 'p1');
		assert.strictEqual(record.ownerId, 'u1');
		assert.strictEqual(this.created[0], record, 'onCreated got the doc');
	});

	test('a second submit is dropped while one is pending and the button is busy', async function (assert) {
		let release;
		this.saveResult = () => new Promise((resolve) => (release = resolve));
		await renderModal();
		await fillIn(TITLE, 'Pending doc');
		click(SAVE);
		await new Promise((resolve) => setTimeout(resolve, 20));
		assert.dom(SAVE).hasAttribute('aria-busy', 'true');
		assert.dom(SAVE).isDisabled('a second submit is not possible while pending');
		assert.strictEqual(this.records.length, 1, 'only one record');
		release();
		await settled();
	});

	test('a refused save unloads the record and shows the error, the modal stays open', async function (assert) {
		this.saveResult = () => Promise.reject({ errors: [{ detail: 'You cannot create docs here' }] });
		await renderModal();
		await fillIn(TITLE, 'Refused doc');
		await click(SAVE);
		assert.true(this.records[0].unloaded, 'the new record is unloaded');
		assert.dom('[data-test-new-doc-error]').includesText('You cannot create docs here');
		assert.dom('dialog[open]').exists();
		assert.strictEqual(this.created.length, 0, 'onCreated was not called');
	});
});
