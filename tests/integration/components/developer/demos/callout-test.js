import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | developer/demos/callout', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.set('entry', { name: 'callout', label: 'Callout', status: 'experimental', summary: 's', usedIn: [] });
	});

	test('shows each variant in place', async function (assert) {
		await render(hbs`<Developer::Demos::Callout @entry={{this.entry}} />`);
		for (let variant of ['info', 'warning', 'danger', 'success']) {
			assert.dom(`[data-test-demo-callout="${variant}"]`).exists();
		}
		assert.dom('[data-test-demo-callout="danger"]').hasAttribute('role', 'alert');
	});

	test('the controls change the chosen callout', async function (assert) {
		await render(hbs`<Developer::Demos::Callout @entry={{this.entry}} />`);
		await click('[data-entry-controls] [data-state="success"]');
		assert.dom('[data-test-demo-callout="chosen"]').hasAttribute('data-test-callout', 'success');
	});
});
