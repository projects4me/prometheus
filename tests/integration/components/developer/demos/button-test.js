import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../../stub-services/acl-stub';

module('Integration | Component | developer/demos/button', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.owner.register('service:acl', AclStub);
		this.set('entry', { name: 'button', label: 'Button', status: 'stable', summary: 's', usedIn: [] });
	});

	test('shows every variant and size', async function (assert) {
		await render(hbs`<Developer::Demos::Button @entry={{this.entry}} />`);
		assert.dom('[data-demo-button-variants] .app-ui-button').exists({ count: 7 });
		assert.dom('[data-demo-button-sizes] .app-ui-button').exists({ count: 3 });
	});

	test('the segmented control selects one view', async function (assert) {
		await render(hbs`<Developer::Demos::Button @entry={{this.entry}} />`);
		assert.dom('[data-demo-segment="List"]').hasClass('is-selected');
		await click('[data-demo-segment="Timeline"]');
		assert.dom('[data-demo-segment="Timeline"]').hasAttribute('aria-pressed', 'true');
		assert.dom('[data-demo-segment="List"]').doesNotHaveClass('is-selected');
	});
});
