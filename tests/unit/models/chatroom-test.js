/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Model | chatroom', function (hooks) {
	setupTest(hooks);

	test('isDirect and isGroup follow the room type', function (assert) {
		let store = this.owner.lookup('service:store');
		let direct = store.createRecord('chatroom', { roomType: 'direct', directKey: '1:2' });
		let group = store.createRecord('chatroom', { roomType: 'group', subject: 'Team' });
		assert.true(direct.isDirect);
		assert.false(direct.isGroup);
		assert.true(group.isGroup);
		assert.false(group.isDirect);
	});
});
