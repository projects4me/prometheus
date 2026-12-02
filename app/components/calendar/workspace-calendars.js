/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';

/**
 * The shared calendars list of the calendar page: this project (always on) and the other projects of the
 * workspace, each with a checkbox. Data in, events out: the page loads the projects and their issues; the list
 * only reports what was ticked.
 *
 * ```handlebars
 * <Calendar::WorkspaceCalendars
 *   @ownCalendar={{hash name="Gaia" code="AGAIA"}}
 *   @rows={{this.calendarRows}}
 *   @page={{this.calendarsPage}}
 *   @onToggle={{this.toggleCalendar}}
 *   @onRetry={{this.retryCalendar}}
 *   @onPageChange={{this.changeCalendarsPage}}
 * />
 * ```
 *
 * - `@rows`: `[{ code, name, checked, failed }]`; a failed row shows a warning with Try again under it.
 * - `@page`: `{ offset, limit, hasMore, count }`; the pager shows when there is more than one page.
 * - `@listError`: the list itself failed to load; `@onRetryList` loads it again.
 *
 * @class CalendarWorkspaceCalendarsComponent
 * @namespace Prometheus.Components
 * @module Calendar
 * @extends Glimmer.Component
 */
export default class CalendarWorkspaceCalendarsComponent extends Component {
	/**
	 * Whether the pager shows: the list has another page, or this is not the first one.
	 *
	 * @property hasPages
	 * @type Boolean
	 */
	get hasPages() {
		let page = this.args.page;
		return Boolean(page) && (Boolean(page.hasMore) || Number(page.offset) > 0);
	}

	/**
	 * Reports a ticked or unticked project.
	 *
	 * @method toggle
	 * @param {String} code the project code
	 * @param {Event} domEvent the checkbox's input event
	 * @action
	 */
	@action
	toggle(code, domEvent) {
		this.args.onToggle?.(code, Boolean(domEvent?.target?.checked));
	}
}
