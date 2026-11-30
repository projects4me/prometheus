import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/dotted-add-button', function (hooks) {
	setupRenderingTest(hooks);

	test('it renders a labelled round button with a plus icon', async function (assert) {
		this.set('onClick', () => true);
		await render(hbs`
			<AppUi::DottedAddButton
				@title="Add a member"
				@onClick={{this.onClick}}
				@data-add="module"
			/>
		`);
		assert.dom('[data-add="module"]').exists();
		assert
			.dom('[data-test-dotted-add-button]')
			.hasTagName('button')
			.hasAttribute('type', 'button')
			.hasAttribute('aria-label', 'Add a member')
			.hasClass('app-ui-dotted-add-button');
		assert.dom('[data-test-dotted-add-button] i').exists('the plus icon');
	});

	test('a click calls @onClick', async function (assert) {
		let clicks = 0;
		this.set('onClick', () => clicks++);
		await render(hbs`<AppUi::DottedAddButton @title="Add" @onClick={{this.onClick}} />`);
		await click('[data-test-dotted-add-button]');
		assert.strictEqual(clicks, 1);
	});

	test('it passes @class to the button', async function (assert) {
		this.set('onClick', () => true);
		await render(hbs`<AppUi::DottedAddButton @title="Add" @onClick={{this.onClick}} @class="pull-right" />`);
		assert.dom('[data-test-dotted-add-button]').hasClass('pull-right');
	});
});
