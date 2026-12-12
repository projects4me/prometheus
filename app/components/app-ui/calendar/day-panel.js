/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { guidFor } from '@ember/object/internals';
import { service } from '@ember/service';
import CalendarEventTooltip from 'prometheus/utils/calendar/event-tooltip';
import { DAY_SEGMENTS, defaultSegment, filterEvents, groupByStatus, partitionDay } from 'prometheus/utils/calendar/day-groups';
import { dayIssuesQuery } from 'prometheus/utils/calendar/queries';
import { issueEventText } from 'prometheus/utils/calendar/events';
import { formatCalendarDate } from 'prometheus/utils/calendar/format-date';
import { issueStatusLabel } from 'prometheus/utils/issue-status/label';

/**
 * A day's events in the side panel (the calendar's "+N more"): previous / next day, the day and its total, pin and
 * close in the header; a filter, the segments Due today / Starts today / Ongoing with their counts and the segment's
 * events grouped by status in the body (only the list scrolls); the segment count and "Open all N in Issues" in the
 * footer. The list has four states: rows, skeleton (`@loading`), empty / no match and error (`@error`).
 * Splitting, filtering and grouping are in `utils/calendar/day-groups.js`.
 *
 * Data down, actions up. The segment and the filter can be kept by the page (`@segment` / `@filter` with
 * `@onSegmentChange` / `@onFilterChange`), so they survive while an issue is open; without them the panel keeps its own.
 *
 * @class AppUiCalendarDayPanelComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <AppUi::Calendar::DayPanel @date="2026-12-17" @title="Thu 17 December" @events={{this.events}} @statusOrder={{this.order}}
 *   @onStep={{this.step}} @onSelect={{this.select}} @onClose={{this.close}} />
 */
export default class AppUiCalendarDayPanelComponent extends Component {
	/**
	 * Translates the segment and status names.
	 *
	 * @property intl
	 * @type Ember.Service
	 * @for AppUiCalendarDayPanelComponent
	 * @private
	 */
	@service intl;

	/**
	 * The one issue card the rows share.
	 *
	 * @property tip
	 * @type CalendarEventTooltip
	 * @for AppUiCalendarDayPanelComponent
	 * @public
	 */
	tip = new CalendarEventTooltip();

	/**
	 * The id of the title, unique per instance, for `aria-labelledby`.
	 *
	 * @property titleId
	 * @type String
	 * @for AppUiCalendarDayPanelComponent
	 * @public
	 */
	titleId = `${guidFor(this)}-title`;

	/**
	 * The filter text typed here, starting from `@filter`.
	 *
	 * @property draft
	 * @type String
	 * @for AppUiCalendarDayPanelComponent
	 * @private
	 */
	@tracked draft = this.args.filter ?? '';

	/**
	 * The segment chosen here when the page does not keep it (`@segment`); null until then.
	 *
	 * @property chosenSegment
	 * @type String
	 * @for AppUiCalendarDayPanelComponent
	 * @private
	 */
	@tracked chosenSegment = null;

	/**
	 * The filter text in force.
	 *
	 * @property query
	 * @type String
	 * @for AppUiCalendarDayPanelComponent
	 * @public
	 */
	get query() {
		return this.args.filter ?? this.draft;
	}

	/**
	 * The day's events split into the three segments.
	 *
	 * @property parts
	 * @type Object
	 * @for AppUiCalendarDayPanelComponent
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
	 * @for AppUiCalendarDayPanelComponent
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
	 * @for AppUiCalendarDayPanelComponent
	 * @public
	 */
	get issueCount() {
		return Array.from(this.args.events ?? []).filter((event) => event.kind !== 'milestone').length;
	}

	/**
	 * The shown segment: `@segment`, else the chosen one, else Due today or the first segment with events.
	 *
	 * @property segment
	 * @type String
	 * @for AppUiCalendarDayPanelComponent
	 * @public
	 */
	get segment() {
		let wanted = this.args.segment ?? this.chosenSegment;
		return DAY_SEGMENTS.includes(wanted) ? wanted : defaultSegment(this.parts);
	}

	/**
	 * The segment buttons: name, label, count and whether it is the shown one. Counts ignore the filter, so they
	 * add up to the day's total.
	 *
	 * @property segments
	 * @type Array
	 * @for AppUiCalendarDayPanelComponent
	 * @public
	 */
	get segments() {
		return DAY_SEGMENTS.map((name) => ({
			name,
			label: this.intl.t(`components.calendarDayPanel.segment.${name}`),
			count: this.parts[name].length,
			selected: name === this.segment
		}));
	}

	/**
	 * The events of the shown segment.
	 *
	 * @property segmentCount
	 * @type Number
	 * @for AppUiCalendarDayPanelComponent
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
	 * @for AppUiCalendarDayPanelComponent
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
	 * @for AppUiCalendarDayPanelComponent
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
	 * @for AppUiCalendarDayPanelComponent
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
	 * @for AppUiCalendarDayPanelComponent
	 * @public
	 */
	get groups() {
		return groupByStatus(this.visible, this.args.statusOrder).map((group) => ({
			key: group.status === null ? 'milestones' : group.status,
			title: group.status === null ? this.intl.t('components.calendarDayPanel.milestones') : issueStatusLabel(this.intl, group.status),
			events: group.events
		}));
	}

	/**
	 * The issue ids in the order the list shows them (milestones are not issues), for the quick view's up / down.
	 *
	 * @property order
	 * @type Array
	 * @for AppUiCalendarDayPanelComponent
	 * @public
	 */
	get order() {
		return this.groups
			.flatMap((group) => group.events)
			.filter((event) => event.kind !== 'milestone')
			.map((event) => event.record?.id ?? event.id);
	}

	/**
	 * What the empty list says: nothing matches the filter, or the segment has no events.
	 *
	 * @property emptyMessage
	 * @type String
	 * @for AppUiCalendarDayPanelComponent
	 * @public
	 */
	get emptyMessage() {
		return this.intl.t(this.segmentCount ? 'components.calendarDayPanel.noMatch' : 'components.calendarDayPanel.noEvents');
	}

	/**
	 * The issue list's query for the day's issues, with the calendar's active search (`@search`) ANDed in.
	 *
	 * @property issuesQuery
	 * @type String
	 * @for AppUiCalendarDayPanelComponent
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
	 * The text of an event's plain tooltip (milestones; issues show the card).
	 *
	 * @method eventText
	 * @param {Object} event
	 * @returns {String}
	 * @action
	 */
	@action
	eventText(event) {
		if (event.kind === 'milestone') {
			return this.intl.t('components.calendarMonth.milestoneDue', { name: event.subject });
		}
		return issueEventText(event);
	}

	/**
	 * Sets the filter text and reports it.
	 *
	 * @method setQuery
	 * @param {String} value
	 * @action
	 */
	@action
	setQuery(value) {
		this.draft = value;
		this.args.onFilterChange?.(value);
	}

	/**
	 * Shows a segment and reports it.
	 *
	 * @method selectSegment
	 * @param {String} name `due`, `starts` or `ongoing`
	 * @action
	 */
	@action
	selectSegment(name) {
		this.chosenSegment = name;
		this.args.onSegmentChange?.(name);
	}

	/**
	 * Goes to the previous (-1) or next (1) day.
	 *
	 * @method step
	 * @param {Number} direction
	 * @action
	 */
	@action
	step(direction) {
		this.args.onStep?.(direction);
	}

	/**
	 * Chooses an event, with the issue ids in the shown order.
	 *
	 * @method select
	 * @param {Object} event
	 * @action
	 */
	@action
	select(event) {
		this.args.onSelect?.(event, this.order);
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
