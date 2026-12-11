/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Model | converser', function (hooks) {
	setupTest(hooks);

	test('a converser links a user to a chat room', function (assert) {
		let store = this.owner.lookup('service:store');
		let converser = store.createRecord('converser', { chatRoomId: '5', userId: '9' });
		assert.strictEqual(converser.chatRoomId, '5');
		assert.strictEqual(converser.userId, '9');
		assert.strictEqual(converser.belongsTo('user').belongsToRelationship.definition.kind, 'belongsTo');
	});
});
