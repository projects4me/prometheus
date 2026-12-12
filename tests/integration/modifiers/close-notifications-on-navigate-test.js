import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Evented from '@ember/object/evented';
import EmberObject from '@ember/object';

class FakeRouter extends EmberObject.extend(Evented) {}

module('Integration | Modifier | close-notifications-on-navigate', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.router = FakeRouter.create();
		this.closed = 0;
		this.panel = { close: () => this.closed++ };
		this.viewport = { isPhone: true };
	});

	test('it closes the panel on route change on a phone', async function (assert) {
		await render(hbs`<div {{close-notifications-on-navigate this.router this.panel this.viewport}}></div>`);
		this.router.trigger('routeDidChange');
		assert.strictEqual(this.closed, 1);
	});

	test('it leaves the panel open off a phone', async function (assert) {
		this.viewport.isPhone = false;
		await render(hbs`<div {{close-notifications-on-navigate this.router this.panel this.viewport}}></div>`);
		this.router.trigger('routeDidChange');
		assert.strictEqual(this.closed, 0);
	});

	test('it removes the listener on teardown', async function (assert) {
		await render(hbs`<div {{close-notifications-on-navigate this.router this.panel this.viewport}}></div>`);
		await render(hbs``);
		this.router.trigger('routeDidChange');
		assert.strictEqual(this.closed, 0);
	});
});
