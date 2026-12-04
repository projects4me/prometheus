/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Model | docassist', function (hooks) {
	setupTest(hooks);

	test('declares its attributes and leaves usage and content out', function (assert) {
		const store = this.owner.lookup('service:store');
		const Docassist = store.modelFor('docassist');

		['docId', 'projectId', 'kind', 'prompt', 'blockIds', 'requestedBy', 'status', 'reason', 'dateCreated', 'dateFinished'].forEach((attr) => {
			assert.true(Docassist.attributes.has(attr), `has ${attr}`);
		});
		['content', 'html', 'usage', 'cost', 'agent'].forEach((attr) => {
			assert.false(Docassist.attributes.has(attr), `no ${attr}`);
		});
	});
});
