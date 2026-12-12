/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { issueEventText } from 'prometheus/utils/calendar/events';

/**
 * One tappable event row of the calendar's agenda: an optional day column, "#N subject" and, below it, the status
 * (or the milestone flag), the assignee and the dates. The whole row is the tap target (44px at 860px and narrower).
 * An issue that may not be edited links to its page; any other row calls `@onSelect(event)`.
 *
 * Data in, event out: the caller formats `@dates` and `@day`.
 *
 * @class AppUiCalendarEventRowComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <AppUi::Calendar::EventRow @event={{event}} @dates="Nov 2" @day="Mon 02" @projectCode="aprom" @onSelect={{this.open}} />
 */
export default class AppUiCalendarEventRowComponent extends Component {
	/**
	 * Translates the "<name> due" text of a milestone.
	 *
	 * @property intl
	 * @type Ember.Service
	 * @for AppUiCalendarEventRowComponent
	 * @private
	 */
	@service intl;

	/**
	 * The title: "#N subject" for an issue, "<name> due" for a milestone, the subject otherwise.
	 *
	 * @property text
	 * @type String
	 * @for AppUiCalendarEventRowComponent
	 * @public
	 */
	get text() {
		let event = this.args.event;
		if (event.number != null) {
			return issueEventText(event);
		}
		return event.kind === 'milestone' ? this.intl.t('components.calendarMonth.milestoneDue', { name: event.subject }) : event.subject;
	}

	/**
	 * Only issues have a page; a read-only one opens it, any other event reports the choice.
	 *
	 * @property isLink
	 * @type Boolean
	 * @for AppUiCalendarEventRowComponent
	 * @public
	 */
	get isLink() {
		let event = this.args.event;
		return event.kind === 'issue' && Boolean(event.readOnly) && Boolean(this.args.projectCode) && event.number != null;
	}

	/**
	 * Chooses the event: a tap on a row that is not a link.
	 *
	 * @method select
	 * @action
	 */
	@action
	select() {
		this.args.onSelect?.(this.args.event);
	}
}
