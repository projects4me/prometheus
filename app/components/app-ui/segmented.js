/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';

/**
 * A switch between two or more options, shown as a bordered row (docs/ui/components/segmented.md). It is a
 * `radiogroup`: Left/Up and Right/Down (and Home/End) move to the neighbouring option and select it. An option
 * that carries `route` renders as a LinkTo and the arrows move focus to it and follow the link.
 *
 * @class AppUiSegmentedComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class AppUiSegmentedComponent extends Component {
	/**
	 * The value that takes the tab stop: the selected one, else the first option.
	 *
	 * @property focusValue
	 * @type String
	 */
	get focusValue() {
		const options = this.args.options || [];
		const selected = options.find((option) => option.value === this.args.value);
		return (selected || options[0] || {}).value;
	}

	/**
	 * Calls @onChange with the option's value; the selected option is not selected again.
	 *
	 * @method select
	 * @param {Object} option the option clicked
	 */
	@action
	select(option) {
		if (option.value !== this.args.value && this.args.onChange) {
			this.args.onChange(option.value);
		}
	}

	/**
	 * Moves between the options with the arrow, Home and End keys and activates the one reached.
	 *
	 * @method onKeydown
	 * @param {KeyboardEvent} event the keydown event
	 */
	@action
	onKeydown(event) {
		const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: 'first', End: 'last' };
		if (!(event.key in keys) || event.altKey || event.ctrlKey || event.metaKey) {
			return;
		}
		const buttons = Array.from(event.currentTarget.querySelectorAll('[data-segmented-value]'));
		if (!buttons.length) {
			return;
		}
		const current = buttons.indexOf(event.target.closest('[data-segmented-value]'));
		const step = keys[event.key];
		let next;
		if (step === 'first') {
			next = 0;
		} else if (step === 'last') {
			next = buttons.length - 1;
		} else {
			const from = current >= 0 ? current : Math.max(buttons.findIndex((b) => b.getAttribute('aria-checked') === 'true'), 0);
			next = (from + step + buttons.length) % buttons.length;
		}
		event.preventDefault();
		const target = buttons[next];
		target.focus();
		target.click();
	}
}
