/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { cached } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { agendaRows } from 'prometheus/utils/calendar/agenda';
import { issueEventText } from 'prometheus/utils/calendar/events';
import { toCalendarDate, today } from 'prometheus/utils/calendar/range';
import { formatCalendarDate } from 'prometheus/utils/calendar/format-date';

/**
 * The phone view of the calendar (860px or less): a list of the month's events instead of the grid. One row per
 * event in date order: the day ("Mon 02"), then "#N subject" with the status, the assignee and the dates below it.
 * An event over several days is listed once, on its first day of the month. The whole row is the tap target: an
 * issue that may not be edited links to its page, any other row calls `@onSelectEvent(event)`.
 *
 * Data in, events out: it takes the events of `utils/calendar/events.js` and loads nothing.
 *
 * @class AppUiCalendarAgendaComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <AppUi::Calendar::Agenda @date="2026-11-15" @events={{this.events}} @onSelectEvent={{this.open}} />
 */
export default class AppUiCalendarAgendaComponent extends Component {
	/**
	 * Formats the days and dates in the user's language.
	 *
	 * @property intl
	 * @type Ember.Service
	 * @for AppUiCalendarAgendaComponent
	 * @private
	 */
	@service intl;

	/**
	 * A day of the month shown: `@date`, or today.
	 *
	 * @property date
	 * @type String
	 * @for AppUiCalendarAgendaComponent
	 * @public
	 */
	get date() {
		return toCalendarDate(this.args.date) ?? today();
	}

	/**
	 * The rows to draw, in date order.
	 *
	 * @property rows
	 * @type Array
	 * @for AppUiCalendarAgendaComponent
	 * @public
	 */
	@cached
	get rows() {
		return agendaRows(this.date, this.args.events).map(({ event, date }, index, all) => ({
			event,
			date,
			// The + to add an issue sits on the first row of each date
			firstOfDay: index === 0 || all[index - 1].date !== date,
			key: `${event.kind}-${event.id}-${event.start}`,
			day: this.dayLabel(date),
			text: event.number == null ? this.subjectText(event) : issueEventText(event),
			dates: this.datesLabel(event),
			// Only issues have a page; read-only ones open it, the rest report the choice
			isLink: event.kind === 'issue' && Boolean(event.readOnly) && Boolean(event.projectCode) && event.number != null,
			projectCode: String(event.projectCode ?? '').toLowerCase()
		}));
	}

	/**
	 * Asks to add an issue on a date: the + of a date group.
	 *
	 * @method addIssue
	 * @param {String} date `YYYY-MM-DD`
	 * @action
	 */
	@action
	addIssue(date) {
		this.args.onAddIssue?.(date);
	}

	/**
	 * Chooses an event: a tap on a row that is not a link.
	 *
	 * @method selectEvent
	 * @param {Object} event the calendar event
	 * @action
	 */
	@action
	selectEvent(event) {
		this.args.onSelectEvent?.(event);
	}

	/**
	 * The text of an event without a number: a milestone reads "<name> due".
	 *
	 * @method subjectText
	 * @param {Object} event
	 * @returns {String}
	 * @private
	 */
	subjectText(event) {
		return event.kind === 'milestone' ? this.intl.t('components.calendarMonth.milestoneDue', { name: event.subject }) : event.subject;
	}

	/**
	 * The day column: the short weekday and the two-digit day, e.g. "Mon 02".
	 *
	 * @method dayLabel
	 * @param {String} date `YYYY-MM-DD`
	 * @returns {String}
	 * @private
	 */
	dayLabel(date) {
		return `${this.format(date, { weekday: 'short' })} ${date.slice(8)}`;
	}

	/**
	 * The date range of an event: one date, or "start – end".
	 *
	 * @method datesLabel
	 * @param {Object} event
	 * @returns {String}
	 * @private
	 */
	datesLabel(event) {
		let options = { day: 'numeric', month: 'short' };
		let start = this.format(event.start, options);
		return event.start === event.end ? start : this.intl.t('components.calendarMonth.dates', { start, end: this.format(event.end, options) });
	}

	/**
	 * Formats a calendar date in the user's language, never shifted by the time zone.
	 *
	 * @method format
	 * @param {String} date `YYYY-MM-DD`
	 * @param {Object} options `Intl.DateTimeFormat` options
	 * @returns {String}
	 * @private
	 */
	format(date, options) {
		return formatCalendarDate(this.intl.primaryLocale || 'en-us', date, options);
	}
}
