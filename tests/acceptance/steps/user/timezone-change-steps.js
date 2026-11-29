/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import steps from '../steps';
import { click, waitUntil } from '@ember/test-helpers';
import window from 'ember-window-mock';

export const given = function () {
	return [
		{
			'Browser timezone is detected as $timezone': (assert, ctx) =>
				async function (timezone) {
					// utils/date reads the browser zone from window-mock's Intl; setupWindowMock resets it.
					window.Intl = {
						DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: timezone }) })
					};
					assert.ok(
						true,
						`Browser timezone is detected as ${timezone}`
					);
				}
		}
	];
};

export const when = function () {
	return [
		{
			'User accepts timezone change prompt': (assert) =>
				async function () {
					let confirmBtn = document.querySelector(
						'[data-test-banner-action="0"]'
					);
					await click(confirmBtn);
					assert.ok(
						true,
						'User clicked confirm button on timezone change prompt'
					);
				}
		}
	];
};

export const then = function () {
	return [
		{
			'User should see timezone updated success message': (assert) =>
				async function () {
					// Check if success message is displayed
					let successMessage = null;
						// The toast shows after the user save resolves and lives outside the test root.
						try {
							successMessage = await waitUntil(
								() => document.querySelector('[data-test-toast]'),
								{ timeout: 2000 }
							);
						} catch {
							successMessage = null;
						}
						assert.ok(!!successMessage, 'Success message is displayed');
				}
		},
		{
			'User timezone should be updated to $timezone': (assert, ctx) =>
				async function (timezone) {
					let currentUser = ctx.get('currentUser');
					assert.equal(
						currentUser.timezone,
						timezone,
						`User timezone should be updated to ${timezone}`
					);
				}
		},
		{
			'User should not see timezone change prompt': (assert) =>
				async function () {
					let visiblePrompt = document.querySelector('[data-test-banner]');
						assert.ok(
						!visiblePrompt,
						'User should not see timezone change prompt'
					);
				}
		}
	];
};

export default function (assert) {
	return steps(assert);
}
