/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Styles | docs-doc toolbar', function (hooks) {
	setupRenderingTest(hooks);

	test('the toolbar sits below the menu drawer and the app header', async function (assert) {
		await render(hbs`
			<div class="docs-doc">
				<div class="docs-doc__toolbar" data-test-toolbar></div>
			</div>
		`);

		let toolbar = document.querySelector('[data-test-toolbar]');
		let root = window.getComputedStyle(document.documentElement);
		let drawer = parseInt(root.getPropertyValue('--p4m-z-drawer'), 10);
		let sticky = parseInt(root.getPropertyValue('--p4m-z-sticky'), 10);
		let toolbarZ = parseInt(window.getComputedStyle(toolbar).zIndex, 10);

		assert.true(toolbarZ > 0, 'the toolbar still beats the doc content');
		assert.true(toolbarZ < drawer, 'the drawer covers the toolbar');
		assert.true(toolbarZ < sticky, 'the app header and tab bar cover the toolbar');
	});
});
