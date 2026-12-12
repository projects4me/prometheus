import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | developer/demos/side-panel', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.set('entry', { name: 'side-panel', label: 'Side panel', status: 'experimental', summary: 's', usedIn: [] });
	});

	test('it shows the panel floating over the stand-in page; the control pins it', async function (assert) {
		await render(hbs`<Developer::Demos::SidePanel @entry={{this.entry}} />`);
		assert.dom('[data-test-demo-side-panel]').hasAttribute('data-test-side-panel', 'floating');
		await click('[data-control-pinned]');
		assert.dom('[data-test-demo-side-panel]').hasAttribute('data-test-side-panel', 'pinned');
		assert.dom('[data-test-demo-side-panel-pin]').hasAttribute('aria-pressed', 'true');
	});

	test('closing logs it and Open panel brings it back', async function (assert) {
		await render(hbs`<Developer::Demos::SidePanel @entry={{this.entry}} />`);
		await click('[data-test-demo-side-panel-close]');
		assert.dom('[data-test-demo-side-panel]').doesNotExist();
		await click('[data-test-demo-side-panel-reopen]');
		assert.dom('[data-test-demo-side-panel]').exists();
	});
});
