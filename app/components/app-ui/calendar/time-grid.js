/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { htmlSafe } from '@ember/template';
import { toCalendarDate, today } from 'prometheus/utils/calendar/range';
import {
	ALL_DAY_CHIPS,
	TIME_GRID_HOURS,
	WEEK_COLUMNS,
	plannedSchedule,
	timeGridDays,
	timeLayout,
} from 'prometheus/utils/calendar/time-layout';
import { eventTint } from 'prometheus/utils/calendar/status-tint';
import { issueEventText } from 'prometheus/utils/calendar/events';
import { WORK_DAY_START_HOUR, dayStart, isWorkingDay } from 'prometheus/utils/gantt/working-time';
import { issueStatusLabel } from 'prometheus/utils/issue-status/label';
import { formatCalendarDate } from 'prometheus/utils/calendar/format-date';
import CalendarEventDrag, { isMovableEvent } from 'prometheus/utils/calendar/event-drag';

/**
 * The token whose width is the narrowest a block may get in the Day view, and its width in px where it can't be read.
 *
 * @property BLOCK_MIN_WIDTH_TOKEN
 * @type String
 * @final
 * @private
 */
const BLOCK_MIN_WIDTH_TOKEN = '--p4m-space-100';
const BLOCK_MIN_WIDTH_FALLBACK = 100;

/**
 * The Week and Day views of the calendar: a time grid from 09:00 to 18:00 with an hour gutter, one column per day
 * (seven, Monday first, or one) and an all-day row on top. Issues are blocks at their planned working hours, the
 * planning the Gantt shows (`utils/gantt/schedule.js` through `utils/calendar/time-layout.js`): an issue planned
 * over several days has one block per day. Milestones due that day and issues the plan can't place go in the
 * all-day row. Overlapping blocks sit side by side. Weekend columns are muted and today's column is tinted.
 *
 * Overflow: an overlapping group never takes more than `WEEK_COLUMNS` columns in the Week view (two blocks), or in
 * the Day view as many as keep a block `--p4m-space-100` wide; past that it shows its longest blocks and a "+N" chip
 * over the group's hours. The all-day row shows one chip, then "+N more". Both open the day's
 * `AppUi::Calendar::DayPopover` (pass `@statusOrder` and `@search` as for the month) in an `AppUi::Dropdown`. Each
 * day header shows the day's total.
 *
 * Data in, events out: it takes the events of `utils/calendar/events.js`, the "blocks" links and the estimates, and
 * calls `@onSelectEvent(event)` when a block or an all-day chip is chosen.
 *
 * Drag: with `@onMoveEvent`, an issue block or chip that is not read-only can be dragged with the mouse to another
 * day column; only the day counts (the hours come from the plan). A ghost follows the pointer, the target column is
 * highlighted and Esc cancels. The drop calls `@onMoveEvent(event, days)` (see `utils/calendar/event-drag.js`).
 *
 * @class AppUiCalendarTimeGridComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <AppUi::Calendar::TimeGrid @days={{7}} @date="2026-11-11" @events={{this.events}} @statusOrder={{this.order}} @blocksLinks={{this.links}} @estimates={{this.estimates}} @onSelectEvent={{this.open}} @onMoveEvent={{this.move}} />
 */
export default class AppUiCalendarTimeGridComponent extends Component {
	/**
	 * Formats the days, the hours and the tooltips in the user's language.
	 *
	 * @property intl
	 * @type Ember.Service
	 * @for AppUiCalendarTimeGridComponent
	 * @private
	 */
	@service intl;

	/**
	 * The width of the Day view's column, once measured; the Day view fits as many columns as keep a block readable.
	 *
	 * @property columnWidth
	 * @type Number
	 * @for AppUiCalendarTimeGridComponent
	 * @private
	 */
	@tracked columnWidth = null;

	/**
	 * Dragging a block or chip to another day.
	 *
	 * @property drag
	 * @type CalendarEventDrag
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	drag = new CalendarEventDrag(this, {
		findEvent: (id) => Array.from(this.args.events ?? []).find((event) => event && String(event.id) === id),
		moveHandler: () => this.args.onMoveEvent
	});

	/**
	 * The ghost's place at the pointer while dragging.
	 *
	 * @property ghostStyle
	 * @type SafeString
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	get ghostStyle() {
		// Numbers only, so the style is safe
		return htmlSafe(`--app-ui-calendar-time-grid-ghost-x: ${Number(this.drag.x)}px; --app-ui-calendar-time-grid-ghost-y: ${Number(this.drag.y)}px;`);
	}

	/**
	 * The text of the dragged event, for the ghost.
	 *
	 * @property ghostText
	 * @type String
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	get ghostText() {
		return this.drag.event ? this.eventText(this.drag.event) : '';
	}

	/**
	 * The hour rows, with their gutter labels ("09:00").
	 *
	 * @property hours
	 * @type Array
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	get hours() {
		return TIME_GRID_HOURS.map((hour) => ({ hour, label: this.formatHour(hour) }));
	}

	/**
	 * Today, `YYYY-MM-DD`: `@today` or the viewer's today.
	 *
	 * @property today
	 * @type String
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	get today() {
		return toCalendarDate(this.args.today) ?? today();
	}

	/**
	 * The day shown, or a day of the week shown: `@date`, or today.
	 *
	 * @property date
	 * @type String
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	get date() {
		return toCalendarDate(this.args.date) ?? this.today;
	}

	/**
	 * How many day columns: 1 when `@days` is 1, else 7.
	 *
	 * @property dayCount
	 * @type Number
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	get dayCount() {
		return Number(this.args.days) === 1 ? 1 : 7;
	}

	/**
	 * The grid's accessible name: the day ("Wednesday, 11 November 2026") or the week ("9 Nov 2026 – 15 Nov 2026").
	 *
	 * @property label
	 * @type String
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	get label() {
		let days = timeGridDays(this.date, this.dayCount);
		if (days.length === 1) {
			return this.format(days[0], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
		}
		let options = { day: 'numeric', month: 'short', year: 'numeric' };
		return this.intl.t('components.calendarTimeGrid.range', {
			start: this.format(days[0], options),
			end: this.format(days[days.length - 1], options)
		});
	}

	/**
	 * The column count for the styles (only a number, so the style is safe).
	 *
	 * @property style
	 * @type SafeString
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	get style() {
		return htmlSafe(`--app-ui-calendar-time-grid-days: ${Number(this.dayCount)};`);
	}

	/**
	 * The most columns an overlapping group takes, its "+N" chip included: `WEEK_COLUMNS` in the Week view; in the
	 * Day view as many as keep a block at least the width of `--p4m-space-100`, and never fewer than the Week.
	 *
	 * @property maxColumns
	 * @type Number
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	get maxColumns() {
		if (this.dayCount !== 1 || !this.columnWidth) {
			return WEEK_COLUMNS;
		}
		return Math.max(WEEK_COLUMNS, Math.floor(this.columnWidth / blockMinWidth()));
	}

	/**
	 * Each event's planned working hours (event id → `{ plannedStart, plannedEnd }`), from the events, the "blocks"
	 * links and the estimates.
	 *
	 * @property plan
	 * @type Map
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	@cached
	get plan() {
		return plannedSchedule(this.args.events, { blocksLinks: this.args.blocksLinks, estimates: this.args.estimates });
	}

	/**
	 * The day columns with their header, all-day chips and blocks, ready to draw.
	 *
	 * @property days
	 * @type Array
	 * @for AppUiCalendarTimeGridComponent
	 * @public
	 */
	@cached
	get days() {
		let plan = this.plan;
		let options = { maxColumns: this.maxColumns, allDayChips: ALL_DAY_CHIPS };
		return timeLayout(timeGridDays(this.date, this.dayCount), this.args.events, plan, options).map((day) => {
			let label = this.format(day.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
			return {
				date: day.date,
				weekday: this.format(day.date, { weekday: 'short' }),
				number: Number(day.date.slice(8)),
				isToday: day.date === this.today,
				isWeekend: !isWorkingDay(dayStart(day.date)),
				events: day.events,
				count: day.events.length,
				popoverTitle: this.format(day.date, { weekday: 'short', day: 'numeric', month: 'long' }),
				allDay: day.allDay.map((event) => this.chipView(event, plan)),
				allDayHidden: day.allDayHidden,
				allDayMoreLabel: this.intl.t('components.calendarTimeGrid.more', { count: day.allDayHidden }),
				allDayMoreTitle: this.intl.t('components.calendarTimeGrid.showMore', { count: day.allDayHidden, day: label }),
				blocks: day.blocks.map((block) => this.blockView(block, plan)),
				more: day.more.map((more, index) => this.moreView(more, label, index))
			};
		});
	}

	/**
	 * The tooltip of a popover row: the event's full text with its planned hours.
	 *
	 * @method popoverTooltip
	 * @param {Object} event
	 * @returns {String}
	 * @action
	 */
	@action
	popoverTooltip(event) {
		return this.eventTooltip(event, this.plan);
	}

	/**
	 * Chooses an event from a day popover's row: closes the popover, then selects it.
	 *
	 * @method selectFromPopover
	 * @param {Function} close closes the popover
	 * @param {Object} event the calendar event
	 * @action
	 */
	@action
	selectFromPopover(close, event) {
		close?.();
		this.args.onSelectEvent?.(event);
	}

	/**
	 * Keeps the Day view's column width, measured as it changes.
	 *
	 * @method setColumnWidth
	 * @param {Number} width px
	 * @action
	 */
	@action
	setColumnWidth(width) {
		if (this.isDestroying || this.isDestroyed || width === this.columnWidth) {
			return;
		}
		this.columnWidth = width;
	}

	/**
	 * Asks to add an issue on a day: the + of the day header.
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
	 * Chooses an event: a block or an all-day chip was clicked.
	 *
	 * @method selectEvent
	 * @param {Object} event the calendar event
	 * @action
	 */
	@action
	selectEvent(event) {
		if (this.drag.consumeClick()) {
			return;
		}
		this.args.onSelectEvent?.(event);
	}

	/**
	 * Whether an event can be dragged here: the page lets events move and the event is a movable issue.
	 *
	 * @method isMovable
	 * @param {Object} event
	 * @returns {Boolean}
	 * @private
	 */
	isMovable(event) {
		return Boolean(this.args.onMoveEvent) && isMovableEvent(event);
	}

	/**
	 * What an all-day chip draws.
	 *
	 * @method chipView
	 * @param {Object} event
	 * @param {Map} plan
	 * @returns {Object}
	 * @private
	 */
	chipView(event, plan) {
		return {
			event,
			text: this.eventText(event),
			tint: eventTint(event),
			tooltip: this.eventTooltip(event, plan),
			movable: this.isMovable(event)
		};
	}

	/**
	 * What a block draws: its text, tint, tooltip and place in the day column.
	 *
	 * @method blockView
	 * @param {Object} block a block of `timeLayout`
	 * @param {Map} plan
	 * @returns {Object}
	 * @private
	 */
	blockView(block, plan) {
		let { event } = block;
		return {
			...block,
			text: this.eventText(event),
			tint: eventTint(event),
			tooltip: this.eventTooltip(event, plan),
			movable: this.isMovable(event),
			// Numbers only, so the style is safe
			style: htmlSafe(
				`--app-ui-calendar-time-grid-top: ${Number(block.start - WORK_DAY_START_HOUR)}; --app-ui-calendar-time-grid-length: ${Number(block.end - block.start)}; --app-ui-calendar-time-grid-column: ${Number(block.column)}; --app-ui-calendar-time-grid-columns: ${Number(block.columns)};`
			)
		};
	}

	/**
	 * What a "+N" chip draws: its label, title and place over the group's hours in the last column.
	 *
	 * @method moreView
	 * @param {Object} more a chip of `timeLayout`
	 * @param {String} day the day's long name, for the title
	 * @param {Number} index the chip's place in the day, its key: moving or filtering events keeps an open popover
	 * @returns {Object}
	 * @private
	 */
	moreView(more, day, index) {
		return {
			...more,
			key: `group-${index}`,
			label: this.intl.t('components.calendarTimeGrid.moreBlocks', { count: more.count }),
			title: this.intl.t('components.calendarTimeGrid.showMore', { count: more.count, day }),
			// Numbers only, so the style is safe
			style: htmlSafe(
				`--app-ui-calendar-time-grid-top: ${Number(more.start - WORK_DAY_START_HOUR)}; --app-ui-calendar-time-grid-length: ${Number(more.end - more.start)}; --app-ui-calendar-time-grid-column: ${Number(more.column)}; --app-ui-calendar-time-grid-columns: ${Number(more.columns)};`,
			)
		};
	}

	/**
	 * The one-line text of an event: "#N subject" for an issue ("CODE-N subject" for a shared calendar's), "<name>
	 * due" for a milestone.
	 *
	 * @method eventText
	 * @param {Object} event
	 * @returns {String}
	 * @private
	 */
	eventText(event) {
		if (event.kind === 'milestone') {
			return this.intl.t('components.calendarTimeGrid.milestoneDue', { name: event.subject });
		}
		return issueEventText(event);
	}

	/**
	 * The full text of an event for its tooltip: the text, the status, the assignee, the milestone, the dates and
	 * the planned hours, joined with " · ".
	 *
	 * @method eventTooltip
	 * @param {Object} event
	 * @param {Map} plan
	 * @returns {String}
	 * @private
	 */
	eventTooltip(event, plan) {
		let t = (key, values) => this.intl.t(`components.calendarTimeGrid.${key}`, values);
		let lines = [this.eventText(event)];
		if (event.shared && event.projectName) {
			lines.push(t('project', { name: event.projectName }));
		}
		if (event.status) {
			lines.push(t('status', { status: issueStatusLabel(this.intl, event.status) }));
		}
		if (event.assignee?.name) {
			lines.push(t('assignee', { name: event.assignee.name }));
		}
		if (event.kind === 'issue' && event.milestone?.name) {
			lines.push(t('milestone', { name: event.milestone.name }));
		}
		let options = { day: 'numeric', month: 'short', year: 'numeric' };
		let start = this.format(event.start, options);
		let end = this.format(event.end, options);
		lines.push(event.start === event.end ? start : t('dates', { start, end }));
		let planned = plan.get(event.id);
		if (planned) {
			lines.push(t('planned', { start: this.formatMoment(planned.plannedStart), end: this.formatMoment(planned.plannedEnd) }));
		} else if (event.kind === 'issue') {
			lines.push(t('unplanned'));
		}
		return lines.join(' · ');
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
		return formatCalendarDate(this.locale, date, options);
	}

	/**
	 * Formats a whole hour of the day, e.g. "09:00".
	 *
	 * @method formatHour
	 * @param {Number} hour
	 * @returns {String}
	 * @private
	 */
	formatHour(hour) {
		return new Intl.DateTimeFormat(this.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' }).format(
			new Date(Date.UTC(2026, 0, 1, hour))
		);
	}

	/**
	 * Formats a planned moment (local time, as the schedule works), e.g. "Wed 11 Nov, 13:30".
	 *
	 * @method formatMoment
	 * @param {Date} moment
	 * @returns {String}
	 * @private
	 */
	formatMoment(moment) {
		return new Intl.DateTimeFormat(this.locale, {
			weekday: 'short',
			day: 'numeric',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23'
		}).format(moment);
	}

	/**
	 * The user's language for the formats.
	 *
	 * @property locale
	 * @type String
	 * @for AppUiCalendarTimeGridComponent
	 * @private
	 */
	get locale() {
		return this.intl.primaryLocale || 'en-us';
	}
}

/**
 * The width of `BLOCK_MIN_WIDTH_TOKEN` in px, read from the page's styles (rem or px).
 */
function blockMinWidth() {
	if (typeof document === 'undefined') {
		return BLOCK_MIN_WIDTH_FALLBACK;
	}
	let root = getComputedStyle(document.documentElement);
	let value = root.getPropertyValue(BLOCK_MIN_WIDTH_TOKEN).trim();
	let number = parseFloat(value);
	if (!(number > 0)) {
		return BLOCK_MIN_WIDTH_FALLBACK;
	}
	return value.endsWith('rem') ? number * (parseFloat(root.fontSize) || 10) : number;
}
