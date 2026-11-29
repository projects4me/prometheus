import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | developer/demos/banner', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.set('entry', { name: 'banner', label: 'Banner', status: 'experimental', summary: 's', usedIn: [] });
		this.banners = this.owner.lookup('service:banners');
	});

	test('shows each kind in place', async function (assert) {
		await render(hbs`<Developer::Demos::Banner @entry={{this.entry}} />`);
		assert.dom('[data-test-demo-banner="warn"]').exists();
		assert.dom('[data-test-demo-banner="info"]').exists();
		assert.dom('[data-test-demo-banner="err"]').hasAttribute('role', 'alert');
		assert.dom('[data-test-demo-banner="warn"] [data-test-banner-action]').exists({ count: 2 });
	});

	test('posts a banner through the service', async function (assert) {
		await render(hbs`<AppUi::BannerHost /><Developer::Demos::Banner @entry={{this.entry}} />`);
		await click('[data-entry-controls] [data-state="err"]');
		await click('[data-test-demo-banner-post]');
		assert.strictEqual(this.banners.items.length, 1);
		assert.strictEqual(this.banners.items[0].kind, 'err');
	});
});
