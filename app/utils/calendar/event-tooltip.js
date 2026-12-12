/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * The state of the one `Issue::Tooltip` a calendar view shares among its issues, as the Gantt does: the element that
 * holds the card and the issue it shows. Each host (bar, block, chip, popover row) uses
 * `{{initialize-tooltip contentElement=… interactive=true theme="issue-tooltip" touch=false}}` and calls `show(event)`
 * on hover and focus; tippy moves the card into the host's tooltip.
 *
 * @class CalendarEventTooltip
 * @namespace Prometheus.Utils.Calendar
 */
export default class CalendarEventTooltip {
	/**
	 * The issue record the card shows.
	 *
	 * @property issue
	 * @type {Object}
	 * @default null
	 */
	@tracked issue = null;

	/**
	 * The element holding the card.
	 *
	 * @property element
	 * @type {Element}
	 * @default null
	 */
	@tracked element = null;

	/**
	 * Remembers the element holding the card.
	 *
	 * @method register
	 * @param {Element} element
	 */
	@action
	register(element) {
		this.element = element;
	}

	/**
	 * An event was hovered or focused: show its issue in the card. A milestone keeps its plain tooltip.
	 *
	 * @method show
	 * @param {Object} event a calendar event
	 */
	@action
	show(event) {
		if (event?.record) {
			this.issue = event.record;
		}
	}
}
