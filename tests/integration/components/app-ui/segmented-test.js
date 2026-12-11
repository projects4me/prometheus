import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, focus, triggerKeyEvent } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/segmented', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.set('options', [
			{ value: 'project', label: 'Project', icon: 'folder' },
			{ value: 'people', label: 'People' },
			{ value: 'all', label: 'All' }
		]);
		this.set('value', 'project');
		this.set('changed', []);
		this.set('onChange', (value) => {
			this.changed.push(value);
			this.set('value', value);
		});
	});

	const template = hbs`<AppUi::Segmented @options={{this.options}} @value={{this.value}} @onChange={{this.onChange}} />`;

	test('it renders a radiogroup with the selected option checked', async function (assert) {
		await render(template);
		assert.dom('[data-test-segmented]').hasAttribute('role', 'radiogroup');
		assert.dom('[data-test-segmented-option]').exists({ count: 3 });
		assert.dom('[data-segmented-value="project"]').hasAttribute('aria-checked', 'true').hasAttribute('tabindex', '0');
		assert.dom('[data-segmented-value="people"]').hasAttribute('aria-checked', 'false').hasAttribute('tabindex', '-1');
		assert.dom('[data-segmented-value="project"] i').exists('the icon');
	});

	test('a click selects an option, and the selected one is not selected again', async function (assert) {
		await render(template);
		await click('[data-segmented-value="people"]');
		assert.deepEqual(this.changed, ['people']);
		assert.dom('[data-segmented-value="people"]').hasAttribute('aria-checked', 'true');
		await click('[data-segmented-value="people"]');
		assert.deepEqual(this.changed, ['people']);
	});

	test('arrow, Home and End keys move and select', async function (assert) {
		await render(template);
		await focus('[data-segmented-value="project"]');
		await triggerKeyEvent('[data-segmented-value="project"]', 'keydown', 'ArrowRight');
		assert.strictEqual(this.value, 'people');
		assert.dom('[data-segmented-value="people"]').isFocused().hasClass('is-selected');
		await triggerKeyEvent('[data-segmented-value="people"]', 'keydown', 'End');
		assert.strictEqual(this.value, 'all');
		await triggerKeyEvent('[data-segmented-value="all"]', 'keydown', 'ArrowRight');
		assert.strictEqual(this.value, 'project', 'wraps around');
		await triggerKeyEvent('[data-segmented-value="project"]', 'keydown', 'ArrowLeft');
		assert.strictEqual(this.value, 'all');
		await triggerKeyEvent('[data-segmented-value="all"]', 'keydown', 'Home');
		assert.strictEqual(this.value, 'project');
	});

	test('a modified arrow key is left to the browser', async function (assert) {
		await render(template);
		await triggerKeyEvent('[data-segmented-value="project"]', 'keydown', 'ArrowRight', { altKey: true });
		assert.strictEqual(this.value, 'project');
	});
});
