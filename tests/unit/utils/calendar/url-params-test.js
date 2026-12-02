import { module, test } from 'qunit';
import { formatAlso, parseAlso } from 'prometheus/utils/calendar/url-params';

module('Unit | Utility | calendar/url-params', function () {
	test('also: upper-case codes, once each, in order, without this project', function (assert) {
		assert.deepEqual(parseAlso('agaia, ah,AGAIA,aprom', ['aprom']), ['AGAIA', 'AH']);
		assert.deepEqual(parseAlso(''), []);
		assert.deepEqual(parseAlso(undefined), []);
	});

	test('also: anything that is not a project code is dropped', function (assert) {
		assert.deepEqual(parseAlso('ok_1,bad code,x) OR (y,a-b'), ['OK_1', 'A-B']);
	});

	test('also: formats a list of codes', function (assert) {
		assert.strictEqual(formatAlso(['agaia', 'AH', 'agaia']), 'AGAIA,AH');
		assert.strictEqual(formatAlso([]), '');
	});
});
