/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * Asks the user a two-choice question in an `AppUi::Modal` (shown by `AppUi::ConfirmHost`). `ask` resolves
 * true when the user confirms and false when they decline, close the dialog or another question replaces it.
 *
 * @class ConfirmPromptService
 * @extends Service
 * @public
 */
export default class ConfirmPromptService extends Service {
	/**
	 * The question on screen: `{ title, message, messageParams, confirmLabel, confirmParams, closeLabel, resolve }`, or null.
	 * @type {Object|null}
	 */
	@tracked current = null;

	/**
	 * @method ask
	 * @param {Object} options
	 * @param {string} [options.title] Translation key of the dialog title
	 * @param {string} options.message Translation key of the question
	 * @param {Object} [options.messageParams] Interpolation values for the question
	 * @param {string} options.confirmLabel Translation key of the confirm button
	 * @param {Object} [options.confirmParams] Interpolation values for the confirm button
	 * @param {string} options.closeLabel Translation key of the decline button
	 * @return {Promise<boolean>}
	 */
	ask({ title = 'global.form.confirmTitle', message, messageParams, confirmLabel, confirmParams, closeLabel }) {
		this._settle(false);
		return new Promise((resolve) => {
			this.current = { title, message, messageParams, confirmLabel, confirmParams, closeLabel, resolve };
		});
	}

	@action
	confirm() {
		this._settle(true);
	}

	@action
	decline() {
		this._settle(false);
	}

	_settle(answer) {
		let current = this.current;
		if (current) {
			this.current = null;
			current.resolve(answer);
		}
	}
}
