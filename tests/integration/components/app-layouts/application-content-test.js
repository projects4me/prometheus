/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';

module('Integration | Component | app-layouts/application-content', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		let context = this;
		this.closed = 0;
		this.owner.register('service:sidebar', class extends Service {
			close = () => context.closed++;
		});
	});

	test('it renders the page in the page root of the main landmark and a tap on it closes the sidebar', async function (assert) {
		await render(hbs`<AppLayouts::ApplicationContent><span data-test-inside>page</span></AppLayouts::ApplicationContent>`);
		assert.dom('[data-test-application-content]').hasTagName('main');
		assert.dom('[data-test-application-content] [data-test-page-root] [data-test-inside]').hasText('page');

		await click('[data-test-inside]');
		assert.strictEqual(this.closed, 1);
	});

	test('the page stays clickable: the tap reaches its target and is not prevented', async function (assert) {
		let clicked = 0;
		let prevented = null;
		this.press = (event) => {
			clicked++;
			prevented = event.defaultPrevented;
		};
		await render(hbs`<AppLayouts::ApplicationContent><button type="button" data-test-button {{on "click" this.press}}></button></AppLayouts::ApplicationContent>`);
		await click('[data-test-button]');
		assert.strictEqual(clicked, 1);
		assert.false(prevented);
	});

	test('with the real service only an open phone sidebar is closed by a tap', async function (assert) {
		this.owner.unregister('service:sidebar');
		this.owner.register('service:viewport', class extends Service { isPhone = true; });
		let sidebar = this.owner.lookup('service:sidebar');
		await render(hbs`<AppLayouts::ApplicationContent />`);

		await click('[data-test-application-content]');
		assert.false(sidebar.open);

		sidebar.toggle();
		assert.true(sidebar.open);
		await click('[data-test-application-content]');
		assert.false(sidebar.open);
	});

	test('the page root carries the route-derived page class and width, updated on every transition', async function (assert) {
		class RouterStub extends Service {
			@tracked currentRouteName = 'app.project.issue.index';
		}
		this.owner.register('service:router', RouterStub);
		let router = this.owner.lookup('service:router');
		await render(hbs`<AppLayouts::ApplicationContent />`);

		assert.dom('[data-test-page-root]').hasClass('page-project-issue-index');
		assert.dom('[data-test-page-root]').doesNotHaveClass('app-layouts-application-content__page--wide');

		router.currentRouteName = 'app.project.gantt';
		await settled();
		assert.dom('[data-test-page-root]').hasClass('page-project-gantt');
		assert.dom('[data-test-page-root]').doesNotHaveClass('page-project-issue-index');
		assert.dom('[data-test-page-root]').hasClass('app-layouts-application-content__page--wide');
	});
});
