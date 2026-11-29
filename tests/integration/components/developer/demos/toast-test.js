import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | developer/demos/toast', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.set('entry', { name: 'toast', label: 'Toast', status: 'experimental', summary: 's', usedIn: [] });
		this.toasts = this.owner.lookup('service:toasts');
	});

	test('shows each kind and a long message in place', async function (assert) {
		await render(hbs`<Developer::Demos::Toast @entry={{this.entry}} />`);

		assert.dom('[data-test-demo-toast="ok"]').hasAttribute('role', 'status');
		assert.dom('[data-test-demo-toast="err"]').hasAttribute('role', 'alert');
		assert.dom('[data-test-demo-toast="err"] [data-test-toast-action]').hasText('Retry');
		assert.dom('[data-test-demo-toast="info"] [data-test-toast-action]').hasText('Undo');
		assert.dom('[data-test-demo-toast="long"] [data-test-toast-text]').includesText('averyveryverylongword');
	});

	test('posts a toast with the chosen options through the service', async function (assert) {
		await render(hbs`<Developer::Demos::Toast @entry={{this.entry}} />`);

		await click('[data-entry-controls] [data-state="err"]');
		await click('[data-entry-controls] [data-state="markup"]');
		await click('[data-entry-controls] [data-state="Undo"]');
		await click('[data-test-demo-toast-post]');

		assert.strictEqual(this.toasts.items.length, 1);
		assert.strictEqual(this.toasts.items[0].kind, 'err');
		assert.strictEqual(this.toasts.items[0].text, '<b>Markup</b> shows as text.');
		assert.strictEqual(this.toasts.items[0].actionLabel, 'Undo');
	});
});
