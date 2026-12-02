import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, findAll, click, triggerEvent, triggerKeyEvent } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/dropdown', function (hooks) {
	setupRenderingTest(hooks);

	test('it renders with button content', async function (assert) {
		await render(hbs`
        <AppUi::Dropdown>
            <:button>
            <AppUi::Icon @name="filter" />
            <span>Filters</span>
            </:button>
            <:content>
            <a href="#">Option 1</a>
            <a href="#">Option 2</a>
            </:content>
        </AppUi::Dropdown>
        `);

		assert.dom('.app-ui-dropdown').exists('Dropdown container exists');
		assert.dom('.app-ui-dropdown__trigger').exists('Dropdown button exists');
		assert.dom('[data-icon="filter"]').exists('Filter icon exists');
		assert
			.dom('.app-ui-dropdown__trigger')
			.hasText('Filters', 'Button text is rendered');
		assert.dom('[data-icon="caret-down"]').exists('Caret icon exists');
	});

	test('it renders dropdown content', async function (assert) {
		await render(hbs`
        <AppUi::Dropdown>
            <:button>
            <span>Menu</span>
            </:button>
            <:content>
            <a href="#" data-test-option="1">Option 1</a>
            <a href="#" data-test-option="2">Option 2</a>
            <a href="#" data-test-option="3">Option 3</a>
            </:content>
        </AppUi::Dropdown>
        `);

		assert.dom('.app-ui-dropdown__menu').exists('Dropdown content exists');
		assert.dom('[data-test-option="1"]').exists('First option exists');
		assert.dom('[data-test-option="2"]').exists('Second option exists');
		assert.dom('[data-test-option="3"]').exists('Third option exists');
	});

	test('dropdown with complex content renders correctly', async function (assert) {
		await render(hbs`
        <AppUi::Dropdown>
            <:button>
            <AppUi::Icon @name="filter" />
            <span>Filters</span>
            <span class="count">2</span>
            </:button>
            <:content>
            <a href="#">
                <span>Assigned to Me</span>
                <AppUi::Icon @name="check" />
            </a>
            <a href="#">
                <span>In Progress</span>
                <AppUi::Icon @name="check" />
            </a>
            </:content>
        </AppUi::Dropdown>
        `);

		assert.dom('[data-icon="filter"]').exists('Filter icon exists');
		assert.dom('.count').exists('Count exists');
		assert.dom('.count').hasText('2', 'Count shows correct count');
		assert
			.dom('.app-ui-dropdown__menu [data-icon="check"]')
			.exists({ count: 2 }, 'Check icons exist');
		assert
			.dom('.app-ui-dropdown__menu a')
			.exists({ count: 2 }, 'Two options exist');
	});

	test('dropdown button has proper styling classes', async function (assert) {
		await render(hbs`
        <AppUi::Dropdown
        @isPrimary={{true}}
        >
            <:button>
            <span>Menu</span>
            </:button>
            <:content>
            <a href="#">Option 1</a>
            </:content>
        </AppUi::Dropdown>
        `);

		assert.dom('.app-ui-dropdown__trigger').hasClass('app-ui-button', 'Button has the app-ui-button class');
		assert
			.dom('.app-ui-dropdown__trigger')
			.hasClass('app-ui-button--primary', 'Button has the primary variant');
		assert
			.dom('.app-ui-dropdown__trigger')
			.hasClass('app-ui-dropdown__trigger', 'Button has the trigger class');
	});

	test('dropdown content has proper styling', async function (assert) {
		await render(hbs`
        <AppUi::Dropdown>
            <:button>
            <span>Menu</span>
            </:button>
            <:content>
            <a href="#">Option 1</a>
            <a href="#">Option 2</a>
            </:content>
        </AppUi::Dropdown>
        `);

		assert
			.dom('.app-ui-dropdown__menu')
			.hasClass('app-ui-dropdown__menu', 'Content has proper class');

		// Check that content items have proper styling
		const contentItems = findAll('.app-ui-dropdown__menu a');
		assert.equal(contentItems.length, 2, 'Two content items exist');

		contentItems.forEach((item) => {
			assert
				.dom(item)
				.hasAttribute('href', '#', 'Items have href attribute');
		});
	});

	test('dropdown with no content still renders button', async function (assert) {
		await render(hbs`
        <AppUi::Dropdown>
            <:button>
            <span>Empty Menu</span>
            </:button>
            <:content>
            </:content>
        </AppUi::Dropdown>
        `);

		assert
			.dom('.app-ui-dropdown__trigger')
			.exists('Button exists even with no content');
		assert
			.dom('.app-ui-dropdown__trigger')
			.hasText('Empty Menu', 'Button text is rendered');
		assert
			.dom('.app-ui-dropdown__menu')
			.exists('Content container exists even when empty');
	});

	module('alignment and Escape', function (hooks) {
		let originalRect;
		let originalOffsetWidth;
		let originalOffsetHeight;
		let originalWidth;
		let originalHeight;

		// Stubs the sizes: the trigger sits at `trigger`, the menu measures `menu` (unscaled, its origin at 0,0), in a
		// 1000x800 viewport.
		function stub(trigger, menu) {
			Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return this.classList.contains('app-ui-dropdown__menu') ? menu.width : 0; } });
			Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { return this.classList.contains('app-ui-dropdown__menu') ? menu.height : 0; } });
			Element.prototype.getBoundingClientRect = function () {
				let box = this.classList.contains('app-ui-dropdown__menu') ? menu : this.classList.contains('app-ui-dropdown__trigger') ? trigger : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
				return { ...box, right: box.left + box.width, bottom: box.top + box.height };
			};
		}

		hooks.beforeEach(function () {
			originalRect = Element.prototype.getBoundingClientRect;
			originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
			originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
			originalWidth = window.innerWidth;
			originalHeight = window.innerHeight;
			Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1000 });
			Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
		});

		hooks.afterEach(function () {
			Element.prototype.getBoundingClientRect = originalRect;
			Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalOffsetWidth);
			Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalOffsetHeight);
			Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
			Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalHeight });
		});

		async function open(align = '') {
			this.set('align', align || undefined);
			await render(hbs`
				<AppUi::Dropdown @align={{this.align}}>
					<:button>Menu</:button>
					<:content><a href="#">One</a></:content>
				</AppUi::Dropdown>
			`);
			await click('[data-test-dropdown-trigger]');
		}

		function menuLeft() {
			return parseFloat(document.querySelector('[data-test-dropdown-menu]').style.left);
		}

		test('start and end are applied when the menu fits', async function (assert) {
			stub({ left: 400, top: 10, width: 50, height: 30 }, { left: 0, top: 0, width: 200, height: 100 });
			await open.call(this, 'end');
			assert.dom('.app-ui-dropdown').hasClass('app-ui-dropdown--end');
			assert.strictEqual(menuLeft(), 250, 'the right edges line up');
			await click('[data-test-dropdown-trigger]');
			await open.call(this, 'start');
			assert.dom('.app-ui-dropdown').doesNotHaveClass('app-ui-dropdown--end');
			assert.strictEqual(menuLeft(), 400, 'the left edges line up');
		});

		test('auto picks start when the menu fits to the right', async function (assert) {
			stub({ left: 10, top: 10, width: 50, height: 30 }, { left: 0, top: 0, width: 200, height: 100 });
			await open.call(this);
			assert.dom('.app-ui-dropdown').doesNotHaveClass('app-ui-dropdown--end').doesNotHaveClass('app-ui-dropdown--up');
			assert.dom('[data-test-dropdown-menu]').hasStyle({ position: 'fixed' });
			assert.strictEqual(menuLeft(), 10);
			assert.strictEqual(parseFloat(document.querySelector('[data-test-dropdown-menu]').style.top), 40, 'below the trigger');
		});

		test('the menu flips to end at the right edge and opens upward near the bottom', async function (assert) {
			stub({ left: 900, top: 740, width: 50, height: 30 }, { left: 0, top: 0, width: 200, height: 100 });
			await open.call(this, 'start');
			assert.dom('.app-ui-dropdown').hasClass('app-ui-dropdown--end').hasClass('app-ui-dropdown--up');
			assert.strictEqual(menuLeft(), 750, "grows left from the trigger's right edge");
		});

		test('the menu flips to start at the left edge', async function (assert) {
			stub({ left: 20, top: 10, width: 50, height: 30 }, { left: 0, top: 0, width: 200, height: 100 });
			await open.call(this, 'end');
			assert.dom('.app-ui-dropdown').doesNotHaveClass('app-ui-dropdown--end');
			assert.strictEqual(menuLeft(), 20, "grows right from the trigger's left edge");
		});

		test('a menu that fits on neither side is clamped into the window', async function (assert) {
			stub({ left: 450, top: 10, width: 50, height: 30 }, { left: 0, top: 0, width: 600, height: 100 });
			await open.call(this, 'start');
			assert.strictEqual(menuLeft(), 392, 'its right edge keeps 8px to the window');
		});

		test('Escape closes the menu and returns the focus to the trigger', async function (assert) {
			stub({ left: 10, top: 10, width: 50, height: 30 }, { left: 0, top: 0, width: 200, height: 100 });
			await open.call(this);
			assert.dom('[data-test-dropdown-menu]').hasClass('is-open');
			await triggerKeyEvent(document, 'keydown', 'Escape');
			assert.dom('[data-test-dropdown-menu]').doesNotHaveClass('is-open');
			assert.dom('[data-test-dropdown-trigger]').isFocused();
		});

		test('the arrow keys move the focus between the items', async function (assert) {
			stub({ left: 10, top: 10, width: 50, height: 30 }, { left: 0, top: 0, width: 200, height: 100 });
			await open.call(this);
			await triggerKeyEvent(document, 'keydown', 'ArrowDown');
			assert.dom('[data-test-dropdown-menu] a').isFocused();
			await triggerKeyEvent(document, 'keydown', 'ArrowUp');
			assert.dom('[data-test-dropdown-menu] a').isFocused('one item: wraps onto itself');
		});

		test('scrolling right after opening keeps the menu open and places it again', async function (assert) {
			let trigger = { left: 10, top: 10, width: 50, height: 30 };
			stub(trigger, { left: 0, top: 0, width: 200, height: 100 });
			await open.call(this);
			trigger.top = 110;
			await triggerEvent(document.querySelector('#ember-testing'), 'scroll');
			assert.dom('[data-test-dropdown-menu]').hasClass('is-open', 'the scroll that follows the tap does not close it');
			assert.strictEqual(parseFloat(document.querySelector('[data-test-dropdown-menu]').style.top), 140, 'it follows the trigger');
		});

		test('scrolling the trigger out of view closes the menu once the open has settled', async function (assert) {
			let trigger = { left: 10, top: 10, width: 50, height: 30 };
			stub(trigger, { left: 0, top: 0, width: 200, height: 100 });
			await open.call(this);
			await triggerEvent('[data-test-dropdown-menu]', 'scroll');
			assert.dom('[data-test-dropdown-menu]').hasClass('is-open', 'scrolling the menu itself keeps it open');
			await new Promise((resolve) => setTimeout(resolve, 350));
			await triggerEvent(document.querySelector('#ember-testing'), 'scroll');
			assert.dom('[data-test-dropdown-menu]').hasClass('is-open', 'the trigger is still in view');
			trigger.top = -100;
			await triggerEvent(document.querySelector('#ember-testing'), 'scroll');
			assert.dom('[data-test-dropdown-menu]').doesNotHaveClass('is-open');
		});
	});

	test('opening a dropdown closes the one that is open', async function (assert) {
		await render(hbs`
			<AppUi::Dropdown data-test-first><:button>One</:button><:content><a href="#">A</a></:content></AppUi::Dropdown>
			<AppUi::Dropdown data-test-second><:button>Two</:button><:content><a href="#">B</a></:content></AppUi::Dropdown>
		`);
		await click('[data-test-first] [data-test-dropdown-trigger]');
		assert.dom('[data-test-first] [data-test-dropdown-menu]').hasClass('is-open');
		await click('[data-test-second] [data-test-dropdown-trigger]');
		assert.dom('[data-test-second] [data-test-dropdown-menu]').hasClass('is-open');
		assert.dom('[data-test-first] [data-test-dropdown-menu]').doesNotHaveClass('is-open');
	});
});
