/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { postApiErrorToast } from 'prometheus/utils/ui/toast-api-error';

module('Unit | Utility | ui/toast-api-error', function (hooks) {
	setupTest(hooks);

	test('posts an error toast with the correlation id of the failed call as its reference', function (assert) {
		let intl = this.owner.lookup('service:intl');
		let toasts = this.owner.lookup('service:toasts');

		let toast = postApiErrorToast(toasts, intl, 'components.toast.close', { correlationId: 'corr-1' });

		assert.strictEqual(toast.kind, 'err');
		assert.strictEqual(toast.reference, 'corr-1');
		assert.strictEqual(toasts.items.length, 1);
	});

	test('posts the toast without a reference when the error has none', function (assert) {
		let intl = this.owner.lookup('service:intl');
		let toasts = this.owner.lookup('service:toasts');

		let toast = postApiErrorToast(toasts, intl, 'components.toast.close', new Error('x'));

		assert.strictEqual(toast.reference, undefined);
	});
});
