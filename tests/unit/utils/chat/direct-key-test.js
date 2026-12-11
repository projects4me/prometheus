/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import directKey from 'prometheus/utils/chat/direct-key';

module('Unit | Utility | chat/direct-key', function () {
	test('the same pair gives the same key in either order', function (assert) {
		assert.strictEqual(directKey('3', '12'), directKey('12', '3'));
	});

	test('the ids are sorted as text and joined with a colon', function (assert) {
		assert.strictEqual(directKey('b', 'a'), 'a:b');
		assert.strictEqual(directKey(7, 2), '2:7');
	});

	test('an empty id gives no key', function (assert) {
		assert.strictEqual(directKey(null, '5'), null);
		assert.strictEqual(directKey('5', undefined), null);
		assert.strictEqual(directKey('', '5'), null);
	});

	test('equal ids give a key of the pair', function (assert) {
		assert.strictEqual(directKey('4', '4'), '4:4');
	});
});
