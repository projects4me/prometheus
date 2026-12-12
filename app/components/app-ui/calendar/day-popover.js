/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { DAY_SEGMENTS, defaultSegment, filterEvents, groupByStatus, partitionDay } from 'prometheus/utils/calendar/day-groups';
import { dayIssuesQuery } from 'prometheus/utils/calendar/queries';
import { formatCalendarDate } from 'prometheus/utils/calendar/format-date';
import { issueStatusLabel } from 'prometheus/utils/issue-status/label';

/**
 * The content of the month view's "+N more" popover: the day and its total, a filter, the segments Due today /
 * Starts today / Ongoing with their counts, and the segment's events grouped by status. Only the list scrolls.
 * Splitting, filtering and grouping are in `utils/calendar/day-groups.js`.
 *
 * Data in, events out: `@onSelect(event)` is called when a row is chosen and `@onClose()` when the close button is
 * pressed. Esc and the arrow keys (the focus moves through the buttons and rows) are handled by the
 * `AppUi::Dropdown` the popover sits in.
 *
 * @class AppUiCalendarDayPopoverComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <AppUi::Calendar::DayPopover @date="2026-12-17" @title="Thu 17 December" @events={{this.events}} @statusOrder={{this.order}}
 *   @tooltip={{this.tip}} @eventText={{this.text}} @onSelect={{this.select}} @onClose={{this.close}} />
 */
export default class AppUiCalendarDayPopoverComponent extends Component {
	/**
	 * Translates the segment and status names.
	 *
	 * @property intl
	 * @type Ember.Service
	 * @for AppUiCalendarDayPopoverComponent
	 * @private
	 */
	@service intl;

	/**
	 * What was typed in the filter.
	 *
	 * @property query
	 * @type String
	 * @for AppUiCalendarDayPopoverComponent
	 * @private
	 */
	@tracked query = '';

	/**
	 * The segment the user chose; null until then, so the default follows the events.
	 *
	 * @property chosenSegment
	 * @type String
	 * @for AppUiCalendarDayPopoverComponent
	 * @private
	 */
	@tracked chosenSegment = null;

	/**
	 * The day's events split into the three segments.
	 *
	 * @property parts
	 * @type Object
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get parts() {
		return partitionDay(this.args.events, this.args.date);
	}

	/**
	 * The day's total: every event once.
	 *
	 * @property total
	 * @type Number
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get total() {
		return Array.from(this.args.events ?? []).length;
	}

	/**
	 * The issues of the day: what "Open all" opens (milestones are not in the Issues list).
	 *
	 * @property issueCount
	 * @type Number
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get issueCount() {
		return Array.from(this.args.events ?? []).filter((event) => event.kind !== 'milestone').length;
	}

	/**
	 * The shown segment: the chosen one, else Due today or the first segment with events.
	 *
	 * @property segment
	 * @type String
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get segment() {
		return this.chosenSegment ?? defaultSegment(this.parts);
	}

	/**
	 * The segment buttons: name, label, count and whether it is the shown one. Counts ignore the filter, so they
	 * add up to the day's total.
	 *
	 * @property segments
	 * @type Array
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get segments() {
		return DAY_SEGMENTS.map((name) => ({
			name,
			label: this.intl.t(`components.calendarDayPopover.segment.${name}`),
			count: this.parts[name].length,
			selected: name === this.segment
		}));
	}

	/**
	 * The events of the shown segment.
	 *
	 * @property segmentCount
	 * @type Number
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get segmentCount() {
		return this.parts[this.segment].length;
	}

	/**
	 * The events of the shown segment that the filter keeps.
	 *
	 * @property visible
	 * @type Array
	 * @for AppUiCalendarDayPopoverComponent
	 * @private
	 */
	get visible() {
		return filterEvents(this.parts[this.segment], this.query);
	}

	/**
	 * How many events the list shows.
	 *
	 * @property shownCount
	 * @type Number
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get shownCount() {
		return this.visible.length;
	}

	/**
	 * Whether the filter narrows the segment: the footer says "Showing N of M" then.
	 *
	 * @property isFiltered
	 * @type Boolean
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get isFiltered() {
		return this.shownCount < this.segmentCount;
	}

	/**
	 * The status groups of the list, each with its heading ("In Progress").
	 *
	 * @property groups
	 * @type Array
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get groups() {
		return groupByStatus(this.visible, this.args.statusOrder).map((group) => ({
			key: group.status === null ? 'milestones' : group.status,
			title: group.status === null ? this.intl.t('components.calendarDayPopover.milestones') : issueStatusLabel(this.intl, group.status),
			events: group.events
		}));
	}

	/**
	 * What the empty list says: nothing matches the filter, or the segment has no events.
	 *
	 * @property emptyMessage
	 * @type String
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get emptyMessage() {
		return this.intl.t(this.segmentCount ? 'components.calendarDayPopover.noMatch' : 'components.calendarDayPopover.noEvents');
	}

	/**
	 * The issue list's query for the day's issues, with the calendar's active search (`@search`) ANDed in.
	 *
	 * @property issuesQuery
	 * @type String
	 * @for AppUiCalendarDayPopoverComponent
	 * @public
	 */
	get issuesQuery() {
		return dayIssuesQuery(this.args.date, this.args.search);
	}

	/**
	 * The date range of an event for its row: one date, or "start – end".
	 *
	 * @method datesLabel
	 * @param {Object} event
	 * @returns {String}
	 * @action
	 */
	@action
	datesLabel(event) {
		let locale = this.intl.primaryLocale || 'en-us';
		let options = { day: 'numeric', month: 'short' };
		let start = formatCalendarDate(locale, event.start, options);
		return event.start === event.end ? start : this.intl.t('components.calendarMonth.dates', { start, end: formatCalendarDate(locale, event.end, options) });
	}

	/**
	 * Sets the filter text.
	 *
	 * @method setQuery
	 * @param {String} value
	 * @action
	 */
	@action
	setQuery(value) {
		this.query = value;
	}

	/**
	 * Shows a segment.
	 *
	 * @method selectSegment
	 * @param {String} name `due`, `starts` or `ongoing`
	 * @action
	 */
	@action
	selectSegment(name) {
		this.chosenSegment = name;
	}

	/**
	 * Chooses an event.
	 *
	 * @method select
	 * @param {Object} event
	 * @action
	 */
	@action
	select(event) {
		this.args.onSelect?.(event);
	}

	/**
	 * The close button.
	 *
	 * @method close
	 * @action
	 */
	@action
	close() {
		this.args.onClose?.();
	}
}
