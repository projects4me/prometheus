import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Service | confirm-prompt', function (hooks) {
	setupTest(hooks);

	test('ask resolves true when confirmed and clears the question', async function (assert) {
		let service = this.owner.lookup('service:confirm-prompt');
		let answer = service.ask({ message: 'm', confirmLabel: 'c', closeLabel: 'x' });
		assert.strictEqual(service.current.message, 'm');
		service.confirm();
		assert.true(await answer);
		assert.strictEqual(service.current, null);
	});

	test('decline resolves false, and a new question declines the open one', async function (assert) {
		let service = this.owner.lookup('service:confirm-prompt');
		let first = service.ask({ message: 'a', confirmLabel: 'c', closeLabel: 'x' });
		let second = service.ask({ message: 'b', confirmLabel: 'c', closeLabel: 'x' });
		assert.false(await first);
		service.decline();
		assert.false(await second);
		service.decline();
		assert.strictEqual(service.current, null);
	});
});
