/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { authenticateSession } from 'prometheus/tests/helpers/session';
import createDocHistory from 'prometheus/mirage/helpers/docversion-history';

module('Unit | Model | docversion', function (hooks) {
	setupTest(hooks);
	setupMirage(hooks);

	test('declares its attributes and relationships', function (assert) {
		const store = this.owner.lookup('service:store');
		const Docversion = store.modelFor('docversion');

		['docId', 'kind', 'name', 'byteSize', 'schemaVersion', 'restoredFromId', 'html', 'createdUser', 'createdUserName', 'dateCreated'].forEach((attr) => {
			assert.true(Docversion.attributes.has(attr), `has ${attr}`);
		});
		assert.false(Docversion.attributes.has('state'), 'leaves the Yjs state out');
		assert.strictEqual(Docversion.relationshipsByName.get('createdBy').options.inverse, null);
		assert.true(Docversion.relationshipsByName.get('createdBy').options.async);
	});

	test('store.query lists one doc newest first without html', async function (assert) {
		authenticateSession(this.owner);
		createDocHistory(this.server, '7');
		this.server.create('docversion', { docId: '8' });
		const store = this.owner.lookup('service:store');

		const result = (await store.query('docversion', { query: '(Docversion.docId : 7)', sort: 'Docversion.dateCreated', order: 'DESC' })).slice();

		assert.strictEqual(result.length, 6);
		assert.strictEqual(result[0].kind, 'restore');
		assert.strictEqual(result[5].kind, 'auto');
		assert.true(result.every((version) => !version.html), 'no html in the list');
		assert.deepEqual(result.map((version) => version.kind).sort(), ['auto', 'auto', 'checkpoint', 'named', 'named', 'restore']);
		assert.notStrictEqual(result[0].restoredFromId, null, 'the restore points at its source');
	});

	test('findRecord returns the html with data-block-id blocks', async function (assert) {
		authenticateSession(this.owner);
		const [, named] = createDocHistory(this.server, '7');
		const store = this.owner.lookup('service:store');

		const version = await store.findRecord('docversion', named.id, { reload: true });

		assert.strictEqual(version.name, 'First draft');
		assert.true(version.html.includes('data-block-id="b1"'));
	});

	test('findRecord of an unknown id fails with 404', async function (assert) {
		authenticateSession(this.owner);
		const store = this.owner.lookup('service:store');

		let failure = null;

		try {
			await store.findRecord('docversion', '999999', { reload: true });
		} catch (error) {
			failure = error;
		}

		assert.ok(failure, 'rejects');
		assert.strictEqual(failure?.errors?.[0]?.title, 'Not Found');
	});
});
