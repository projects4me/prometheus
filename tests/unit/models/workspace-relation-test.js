/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { authenticateSession } from 'prometheus/tests/helpers/session';

const MODELS = { agent: 'Agent', toolserver: 'Toolserver', skill: 'Skill', workflow: 'Workflow' };

module('Unit | Model | workspace relation', function (hooks) {
	setupTest(hooks);
	setupMirage(hooks);

	for (let [name, label] of Object.entries(MODELS)) {
		test(`${label} has a workspaceId attribute and a workspace relation`, function (assert) {
			const Model = this.owner.lookup('service:store').modelFor(name);

			assert.true(Model.attributes.has('workspaceId'));
			assert.strictEqual(Model.relationshipsByName.get('workspace').type, 'workspace');
		});

		test(`${label} can be queried by workspaceId and resolves its workspace`, async function (assert) {
			authenticateSession(this.owner);
			const workspace = this.server.create('workspace', { name: 'Engineering', shortCode: 'ENG' });
			this.server.create(name, { workspaceId: workspace.id });
			const other = this.server.create('workspace', { name: 'Sales', shortCode: 'SAL' });
			this.server.create(name, { workspaceId: other.id });
			const store = this.owner.lookup('service:store');

			const found = await store.query(name, { query: `((${label}.workspaceId : ${workspace.id}))` });

			assert.strictEqual(found.length, 1);
			assert.strictEqual(found[0].workspaceId, workspace.id);
			assert.strictEqual((await found[0].workspace).shortCode, 'ENG');
		});
	}
});
