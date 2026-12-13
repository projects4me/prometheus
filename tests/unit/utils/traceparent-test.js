/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { buildTraceparent, correlationIdFrom } from 'prometheus/utils/traceparent';

module('Unit | Utility | traceparent', function () {
	test('builds a W3C traceparent', function (assert) {
		assert.ok(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/.test(buildTraceparent()));
	});

	test('every call starts a new trace', function (assert) {
		assert.notStrictEqual(buildTraceparent(), buildTraceparent());
	});

	test('the correlation id comes from the body, else from the header in any case', function (assert) {
		assert.strictEqual(correlationIdFrom({ correlationId: 'abc' }, { 'x-correlation-id': 'zzz' }), 'abc');
		assert.strictEqual(correlationIdFrom({}, { 'X-Correlation-Id': 'hdr' }), 'hdr');
		assert.strictEqual(correlationIdFrom(undefined, undefined), null);
	});
});
