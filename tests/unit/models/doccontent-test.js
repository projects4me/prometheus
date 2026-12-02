/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { authenticateSession } from 'prometheus/tests/helpers/session';

module('Unit | Model | doccontent', function (hooks) {
	setupTest(hooks);
	setupMirage(hooks);

	test('declares its attributes and relationships', function (assert) {
		const store = this.owner.lookup('service:store');
		const Doccontent = store.modelFor('doccontent');

		['docId', 'projectId', 'html', 'plainText', 'byteSize', 'createdUser', 'createdUserName', 'modifiedUser', 'modifiedUserName', 'dateCreated', 'dateModified'].forEach((attr) => {
			assert.true(Doccontent.attributes.has(attr), `has ${attr}`);
		});
		assert.false(Doccontent.attributes.has('state'), 'leaves the Yjs state out');
		assert.strictEqual(Doccontent.relationshipsByName.get('createdBy').options.inverse, null);
		assert.strictEqual(Doccontent.relationshipsByName.get('modifiedBy').options.inverse, null);
	});

	test('store.query lists the content of one doc on Mirage', async function (assert) {
		authenticateSession(this.owner);
		this.server.create('doccontent', { docId: '7' });
		this.server.create('doccontent', { docId: '8' });
		const store = this.owner.lookup('service:store');

		const result = await store.query('doccontent', { query: '(Doccontent.docId : 7)' });

		assert.strictEqual(result.length, 1);
		assert.true(result.slice()[0].html.includes('<h1>'));
	});
});
