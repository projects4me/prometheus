import { module, test } from 'qunit';
import { confirmToast } from 'prometheus/utils/ui/confirm-toast';

module('Unit | Utility | ui/confirm-toast', function () {
	test('it posts an info toast with one button that confirms with the toast', function (assert) {
		let shown;
		let toasts = {
			show(options) {
				shown = { ...options, toast: true };
				return shown;
			}
		};
		let confirmed;

		let toast = confirmToast(toasts, { text: 'Delete it?', actionLabel: 'Delete', onConfirm: (t) => (confirmed = t) });

		assert.strictEqual(shown.kind, 'info');
		assert.strictEqual(shown.text, 'Delete it?');
		assert.strictEqual(shown.actionLabel, 'Delete');
		assert.strictEqual(confirmed, undefined, 'nothing is confirmed until the button is clicked');
		shown.onAction();
		assert.strictEqual(confirmed, toast, 'the confirm callback receives the toast');
	});
});
