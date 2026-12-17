import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module(
	'Integration | Component | app-layouts/application-footer',
	function (hooks) {
		setupRenderingTest(hooks);

		test('it renders footer with year, dynamically for copyright', async function (assert) {
			await render(hbs`<AppLayouts::ApplicationFooter />`);
			let currentYear = new Date().getFullYear();

			assert
				.dom('[data-footer="copyright"]')
				.hasText(`Copyright © ${currentYear} Projects4Me Inc.`);
		});

		test('the copyright line ends in a single period', async function (assert) {
			await render(hbs`<AppLayouts::ApplicationFooter />`);

			assert
				.dom('[data-test-application-footer] p')
				.doesNotIncludeText('..');
		});

		test('it links the company name to prom.projects4.me', async function (assert) {
			await render(hbs`<AppLayouts::ApplicationFooter />`);

			assert
				.dom('[data-footer="copyright"] a')
				.hasAttribute('href', 'https://prom.projects4.me')
				.hasAttribute('target', '_blank')
				.hasAttribute('rel', 'noopener noreferrer');
		});
	}
);
