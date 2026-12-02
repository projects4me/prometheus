/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { authenticateSession } from 'prometheus/tests/helpers/session';

module('Unit | Model | doc', function (hooks) {
	setupTest(hooks);
	setupMirage(hooks);

	test('declares its attributes and relationships', function (assert) {
		const store = this.owner.lookup('service:store');
		const Doc = store.modelFor('doc');

		['title', 'projectId', 'ownerId', 'locked', 'createdUser', 'createdUserName', 'modifiedUser', 'modifiedUserName', 'dateCreated', 'dateModified'].forEach((attr) => {
			assert.true(Doc.attributes.has(attr), `has ${attr}`);
		});
		assert.strictEqual(Doc.relationshipsByName.get('createdBy').options.inverse, null);
		assert.strictEqual(Doc.relationshipsByName.get('modifiedBy').options.inverse, null);
	});

	test('queries by project sorted by last modified, finds, creates, patches and destroys on Mirage', async function (assert) {
		authenticateSession(this.owner);
		this.server.create('doc', { projectId: '1', title: 'Old', dateModified: '2026-01-01 10:00:00.000' });
		this.server.create('doc', { projectId: '1', title: 'New', dateModified: '2026-02-01 10:00:00.000' });
		this.server.create('doc', { projectId: '2', title: 'Other' });
		const store = this.owner.lookup('service:store');

		const result = await store.query('doc', { query: '(Doc.projectId : 1)', sort: 'Doc.dateModified', order: 'DESC' });
		assert.deepEqual(result.slice().map((doc) => doc.title), ['New', 'Old']);

		const found = await store.findRecord('doc', result.slice()[0].id);
		assert.strictEqual(found.title, 'New');

		const created = store.createRecord('doc', { projectId: '1', title: 'Fresh', locked: false });
		await created.save();
		assert.ok(created.id, 'has an id');

		created.title = 'Renamed';
		created.locked = true;
		await created.save();
		assert.strictEqual(this.server.schema.docs.find(created.id).title, 'Renamed');
		assert.true(this.server.schema.docs.find(created.id).locked);

		const id = created.id;
		await created.destroyRecord();
		assert.strictEqual(this.server.schema.docs.find(id), null);
	});

	test('rejects an unknown id', async function (assert) {
		authenticateSession(this.owner);
		const store = this.owner.lookup('service:store');

		try {
			await store.findRecord('doc', '999');
			assert.ok(false, 'should have rejected');
		} catch (error) {
			assert.strictEqual(error.errors?.[0]?.title, 'Not Found');
		}
	});
});
