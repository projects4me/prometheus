import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

// The computed colour of a token, read from a probe element (the menus take their colours from tokens).
function tokenColor(property, token) {
	const probe = document.createElement('div');
	probe.style[property] = `var(${token})`;
	document.body.appendChild(probe);
	const value = getComputedStyle(probe)[property];
	probe.remove();
	return value;
}

module('Integration | Component | quick-list/toolbar', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.groupOptions = [
			{ key: '', label: 'None' },
			{ key: 'status', label: 'Status' },
		];
		this.sortOptions = [
			{ key: 'title', label: 'Title' },
			{ key: 'date', label: 'Date' },
		];
		this.groupBy = 'status';
		this.sort = 'title';
		this.order = 'asc';
		this.onGroup = () => {};
		this.onSort = () => {};
	});

	const template = hbs`<QuickList::Toolbar
		@groupOptions={{this.groupOptions}} @groupBy={{this.groupBy}} @onGroup={{this.onGroup}}
		@sortOptions={{this.sortOptions}} @sort={{this.sort}} @order={{this.order}} @onSort={{this.onSort}}>
		<:start><span data-test-start>all</span></:start>
	</QuickList::Toolbar>`;

	test('it renders both menus with current labels', async function (assert) {
		await render(template);
		assert.dom('.quick-list__toolbar-group [data-icon="object-group"]').exists();
		assert.dom('.quick-list__toolbar-group .app-ui-dropdown__trigger').includesText('Status');
		assert.dom('.quick-list__toolbar-sort [data-icon="sort-amount-asc"]').exists();
		assert.dom('.quick-list__toolbar-sort .app-ui-dropdown__trigger').includesText('Title');
	});

	test('it renders the start block', async function (assert) {
		await render(template);
		assert.dom('[data-test-start]').hasText('all');
	});

	test('group menu marks the current choice and calls onGroup', async function (assert) {
		assert.expect(3);
		this.onGroup = (key) => assert.strictEqual(key, '');
		await render(template);
		await click('.quick-list__toolbar-group .app-ui-dropdown__trigger');
		assert.dom('[data-test-group-option="status"]').hasClass('is-current');
		assert.dom('[data-test-group-option="status"] [data-icon="check"]').exists();
		await click('[data-test-group-option=""]');
	});

	test('sort menu marks current and picking it again flips order', async function (assert) {
		const calls = [];
		this.onSort = (k, o) => calls.push([k, o]);
		await render(template);
		await click('.quick-list__toolbar-sort .app-ui-dropdown__trigger');
		assert.dom('[data-test-sort-option="title"]').hasClass('is-current');
		assert.dom('[data-test-sort-option="title"] [data-icon="sort-amount-asc"]').exists();
		await click('[data-test-sort-option="title"]');
		await click('[data-test-sort-option="date"]');
		assert.deepEqual(calls, [['title', 'desc'], ['date', 'asc']]);
	});

	test('desc order shows the desc icon', async function (assert) {
		this.order = 'desc';
		await render(template);
		assert.dom('.quick-list__toolbar-sort [data-icon="sort-amount-desc"]').exists();
	});

	test('menus are hidden without options', async function (assert) {
		this.groupOptions = [];
		this.sortOptions = [];
		await render(template);
		assert.dom('.quick-list__toolbar-group').doesNotExist();
		assert.dom('.quick-list__toolbar-sort').doesNotExist();
	});
	for (const menu of ['group', 'sort']) {
		test(`the current ${menu} option stays crimson on hover and focus`, async function (assert) {
			await render(template);
			await click(`.quick-list__toolbar-${menu} .app-ui-dropdown__trigger`);
			const item = this.element.querySelector(`[data-test-${menu}-option].is-current`);
			const rest = getComputedStyle(item).color;
			assert.notStrictEqual(rest, tokenColor('color', '--p4m-color-text'), 'marker colour at rest');
			item.focus();
			assert.strictEqual(getComputedStyle(item).color, rest, 'still crimson when focused');
			assert.strictEqual(getComputedStyle(item).backgroundColor, tokenColor('backgroundColor', '--p4m-color-surface-hover'), 'no crimson fill when focused');
		});
	}

	test('the toolbar stays inside a narrow box and wraps its menus', async function (assert) {
		this.groupOptions = [{ key: 'long', label: 'A very long group option label that cannot fit' }];
		this.groupBy = 'long';
		await render(hbs`<div class="narrow-box" style="width: 160px"><QuickList::Toolbar
			@groupOptions={{this.groupOptions}} @groupBy={{this.groupBy}}
			@sortOptions={{this.sortOptions}} @sort={{this.sort}} @order={{this.order}}
			@onGroup={{this.onGroup}} @onSort={{this.onSort}} /></div>`);
		const box = this.element.querySelector('.narrow-box').getBoundingClientRect();
		const toolbar = this.element.querySelector('.quick-list__toolbar');
		assert.strictEqual(getComputedStyle(toolbar).flexWrap, 'wrap');
		for (const btn of this.element.querySelectorAll('.app-ui-dropdown__trigger')) {
			assert.true(btn.getBoundingClientRect().right <= box.right + 1, 'button stays inside the box');
		}
	});

	// Renders the toolbar in a box of the given width (set on the element, templates cannot interpolate).
	async function renderSized(context, width) {
		await render(hbs`<div class="sized-box"><QuickList::Toolbar
			@groupOptions={{this.groupOptions}} @groupBy={{this.groupBy}}
			@sortOptions={{this.sortOptions}} @sort={{this.sort}} @order={{this.order}}
			@onGroup={{this.onGroup}} @onSort={{this.onSort}} /></div>`);
		context.element.querySelector('.sized-box').style.width = `${width}px`;
	}

	test('Group is on the left and Sort on the right', async function (assert) {
		await renderSized(this, 600);
		const box = this.element.querySelector('.quick-list__toolbar').getBoundingClientRect();
		const group = this.element.querySelector('.quick-list__toolbar-group').getBoundingClientRect();
		const sort = this.element.querySelector('.quick-list__toolbar-sort').getBoundingClientRect();
		assert.true(group.left < sort.left, 'Group comes first');
		assert.true(group.left - box.left < 40, 'Group is at the start edge');
		assert.true(box.right - sort.right < 40, 'Sort is at the end edge');
	});

	test('in a narrow container the labels are hidden and the aria-labels carry the choices', async function (assert) {
		await renderSized(this, 300);
		assert.dom('.quick-list__toolbar-group .quick-list__toolbar-label').isNotVisible();
		assert.dom('.quick-list__toolbar-sort .quick-list__toolbar-label').isNotVisible();
		assert.dom('.quick-list__toolbar-group .app-ui-dropdown__trigger').hasAttribute('aria-label', 'Group by: Status');
		assert.dom('.quick-list__toolbar-sort .app-ui-dropdown__trigger').hasAttribute('aria-label', 'Sort: Title');
		// offsetWidth/offsetHeight ignore the test container's scale transform.
		const trigger = this.element.querySelector('.quick-list__toolbar-group .app-ui-dropdown__trigger');
		assert.true(trigger.offsetWidth >= 36, 'the trigger is at least 36px wide');
		assert.strictEqual(trigger.offsetHeight, 36, 'the trigger is 36px high');
		const caret = trigger.querySelector('[data-icon^="caret"]');
		assert.ok(caret, 'the caret is rendered');
		const box = trigger.getBoundingClientRect();
		const c = caret.getBoundingClientRect();
		assert.true(c.width > 0, 'the caret is visible');
		assert.true(c.left >= box.left, 'the caret starts inside the trigger');
		assert.true(c.right <= box.right, 'the caret ends inside the trigger');
	});

	test('in a wide container the labels show', async function (assert) {
		await renderSized(this, 600);
		assert.dom('.quick-list__toolbar-group .quick-list__toolbar-label').isVisible();
		assert.dom('.quick-list__toolbar-sort .quick-list__toolbar-label').isVisible();
	});
});
