/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { htmlSafe } from '@ember/template';
import { addDays, toCalendarDate, today } from 'prometheus/utils/calendar/range';
import { MONTH_LANES, monthLayout } from 'prometheus/utils/calendar/month-layout';
import { issueStatusLabel } from 'prometheus/utils/issue-status/label';
import { eventTint } from 'prometheus/utils/calendar/status-tint';
import { issueEventText } from 'prometheus/utils/calendar/events';
import { formatCalendarDate } from 'prometheus/utils/calendar/format-date';
import CalendarEventDrag, { isMovableEvent } from 'prometheus/utils/calendar/event-drag';

/**
 * The keys that move between days, and by how many days.
 *
 * @property ARROW_STEPS
 * @type Object
 * @final
 * @private
 */
const ARROW_STEPS = Object.freeze({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 });

/**
 * The month view of the calendar: seven columns, Monday first, six week rows. Issues are bars from their start to
 * their end day that continue on the next week row; milestones are one-day "<name> due" bars. Each day shows three
 * lanes; a crowded day shows "+N more", an `AppUi::Dropdown` holding `AppUi::Calendar::DayPopover` (the day's events
 * split, filtered and grouped by status; pass `@statusOrder`, the project's status names in order). Lanes and overflow come
 * from `utils/calendar/month-layout.js`.
 *
 * Data in, events out: it takes the events of `utils/calendar/events.js` and calls `@onSelectEvent(event)` when a
 * bar or a popover row is chosen and `@onSelectDay(date)` when a day without events is chosen.
 *
 * Drag: with `@onMoveEvent`, an issue bar that is not read-only can be dragged with the mouse to another day cell;
 * a ghost follows the pointer, the target day is highlighted and Esc cancels. The drop calls
 * `@onMoveEvent(event, days)` with the days between the day pressed and the day dropped on (see
 * `utils/calendar/event-drag.js`); a short press stays a click.
 *
 * Keyboard: the grid is one tab stop; arrow keys move between days (into the months around), Home and End go to the
 * row's Monday and Sunday; Enter or Space on a day with events opens the popover of the day, on a day without events
 * selects the day.
 *
 * @class AppUiCalendarMonthComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <AppUi::Calendar::Month @date="2026-11-15" @events={{this.events}} @onSelectEvent={{this.open}} @onSelectDay={{this.add}} @onMoveEvent={{this.move}} />
 */
export default class AppUiCalendarMonthComponent extends Component {
	/**
	 * Formats the month, the weekday names and the days in the user's language.
	 *
	 * @property intl
	 * @type Ember.Service
	 * @for AppUiCalendarMonthComponent
	 * @private
	 */
	@service intl;

	/**
	 * The day that holds the grid's tab stop, once the user moved it; until then today or the 1st of the month.
	 *
	 * @property focusedDate
	 * @type String
	 * @for AppUiCalendarMonthComponent
	 * @private
	 */
	@tracked focusedDate = null;

	/**
	 * Dragging a bar to another day.
	 *
	 * @property drag
	 * @type CalendarEventDrag
	 * @for AppUiCalendarMonthComponent
	 * @public
	 */
	drag = new CalendarEventDrag(this, {
		findEvent: (id) => this.findEvent(id),
		moveHandler: () => this.args.onMoveEvent
	});

	/**
	 * The ghost's place at the pointer while dragging.
	 *
	 * @property ghostStyle
	 * @type SafeString
	 * @for AppUiCalendarMonthComponent
	 * @public
	 */
	get ghostStyle() {
		// Numbers only, so the style is safe
		return htmlSafe(`--app-ui-calendar-month-ghost-x: ${Number(this.drag.x)}px; --app-ui-calendar-month-ghost-y: ${Number(this.drag.y)}px;`);
	}

	/**
	 * The text of the dragged event, for the ghost.
	 *
	 * @property ghostText
	 * @type String
	 * @for AppUiCalendarMonthComponent
	 * @public
	 */
	get ghostText() {
		return this.drag.event ? this.eventText(this.drag.event) : '';
	}

	/**
	 * Today, `YYYY-MM-DD`: `@today` or the viewer's today.
	 *
	 * @property today
	 * @type String
	 * @for AppUiCalendarMonthComponent
	 * @public
	 */
	get today() {
		return toCalendarDate(this.args.today) ?? today();
	}

	/**
	 * A day of the month shown: `@date`, or today.
	 *
	 * @property date
	 * @type String
	 * @for AppUiCalendarMonthComponent
	 * @public
	 */
	get date() {
		return toCalendarDate(this.args.date) ?? this.today;
	}

	/**
	 * The six week rows with their days, bar segments and overflow counts, ready to draw.
	 *
	 * @property weeks
	 * @type Array
	 * @for AppUiCalendarMonthComponent
	 * @public
	 */
	@cached
	get weeks() {
		return monthLayout(this.date, this.args.events, { today: this.today, lanes: MONTH_LANES }).map((week) => ({
			key: week.key,
			days: week.days.map((day) => this.dayView(day)),
			segments: week.segments.map((segment) => this.segmentView(segment))
		}));
	}

	/**
	 * The day with the tab stop: the day the user moved to while it is in the grid, else today when it is in the
	 * month, else the 1st.
	 *
	 * @property activeDate
	 * @type String
	 * @for AppUiCalendarMonthComponent
	 * @public
	 */
	get activeDate() {
		let first = this.weeks[0].key;
		let last = addDays(first, this.weeks.length * 7 - 1);
		if (this.focusedDate && this.focusedDate >= first && this.focusedDate <= last) {
			return this.focusedDate;
		}
		return this.today.slice(0, 7) === this.date.slice(0, 7) ? this.today : `${this.date.slice(0, 8)}01`;
	}

	/**
	 * The grid's accessible name: the month and year, e.g. "November 2026".
	 *
	 * @property monthLabel
	 * @type String
	 * @for AppUiCalendarMonthComponent
	 * @public
	 */
	get monthLabel() {
		return this.format(`${this.date.slice(0, 8)}01`, { month: 'long', year: 'numeric' });
	}

	/**
	 * The column headers, Monday first: `{ short, long }` weekday names.
	 *
	 * @property weekdays
	 * @type Array
	 * @for AppUiCalendarMonthComponent
	 * @public
	 */
	get weekdays() {
		// 2026-11-23 is a Monday
		return Array.from({ length: 7 }, (_, index) => {
			let day = addDays('2026-11-23', index);
			return { short: this.format(day, { weekday: 'short' }), long: this.format(day, { weekday: 'long' }) };
		});
	}

	/**
	 * Chooses an event: a click on a bar, or a row of a popover.
	 *
	 * @method selectEvent
	 * @param {Object} event the calendar event
	 * @param {Function} [close] closes the popover the row is in
	 * @action
	 */
	@action
	selectEvent(event, close) {
		close?.();
		this.args.onSelectEvent?.(event);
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
		this.selectEvent(event, close);
	}

	/**
	 * A click on a bar chooses its event; a click elsewhere in a day (not on its popover) moves the tab stop there
	 * and, when the day has no events, selects it.
	 *
	 * @method onClick
	 * @param {MouseEvent} domEvent
	 * @action
	 */
	@action
	onClick(domEvent) {
		if (this.drag.consumeClick()) {
			return;
		}
		let target = domEvent.target;
		let bar = target.closest?.('[data-calendar-event]');
		if (bar) {
			let event = this.findEvent(bar.dataset.calendarEvent);
			if (event) {
				this.selectEvent(event);
			}
			return;
		}
		if (target.closest?.('[data-calendar-add]') || target.closest?.('.app-ui-dropdown')) {
			return;
		}
		let cell = target.closest?.('[data-calendar-day]');
		if (cell) {
			this.focusedDate = cell.dataset.calendarDay;
			if (!cell.hasAttribute('data-calendar-has-events')) {
				this.args.onSelectDay?.(cell.dataset.calendarDay);
			}
		}
	}

	/**
	 * Arrow keys, Home and End move between days; Enter or Space opens the day's popover or selects the day. Keys
	 * pressed inside a popover or on its trigger are left to the dropdown.
	 *
	 * @method onKeydown
	 * @param {KeyboardEvent} domEvent
	 * @action
	 */
	@action
	onKeydown(domEvent) {
		let cell = domEvent.target;
		if (!cell.matches?.('[data-calendar-day]')) {
			return;
		}
		let date = cell.dataset.calendarDay;
		let step = ARROW_STEPS[domEvent.key];
		if (step !== undefined) {
			domEvent.preventDefault();
			this.moveFocus(cell, addDays(date, step));
		} else if (domEvent.key === 'Home' || domEvent.key === 'End') {
			domEvent.preventDefault();
			let column = Number(cell.dataset.calendarColumn);
			this.moveFocus(cell, addDays(date, domEvent.key === 'Home' ? 1 - column : 7 - column));
		} else if (domEvent.key === 'Enter' || domEvent.key === ' ') {
			domEvent.preventDefault();
			this.activate(cell);
		}
	}

	/**
	 * Asks to add an issue on a day: the + of the day cell.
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
	 * Opens the popover of a day with events and puts the focus on its first row; selects a day without events.
	 *
	 * @method activate
	 * @param {HTMLElement} cell the day's grid cell
	 * @private
	 */
	activate(cell) {
		let trigger = cell.querySelector('.app-ui-dropdown__trigger');
		if (!trigger) {
			this.args.onSelectDay?.(cell.dataset.calendarDay);
			return;
		}
		if (trigger.getAttribute('aria-expanded') !== 'true') {
			trigger.click();
		}
		cell.querySelector('.app-ui-dropdown__menu [data-test-calendar-popover-select]')?.focus({ preventScroll: true });
	}

	/**
	 * Moves the tab stop and the focus to a day; a day outside the grid is ignored.
	 *
	 * @method moveFocus
	 * @param {HTMLElement} from the cell that has the focus
	 * @param {String} date the day to move to
	 * @private
	 */
	moveFocus(from, date) {
		let grid = from.closest('[role="grid"]');
		let target = grid?.querySelector(`[data-calendar-day="${date}"]`);
		if (!target) {
			return;
		}
		this.focusedDate = date;
		target.focus();
	}

	/**
	 * The event of an id among `@events`.
	 *
	 * @method findEvent
	 * @param {String} id
	 * @returns {Object|undefined}
	 * @private
	 */
	findEvent(id) {
		return Array.from(this.args.events ?? []).find((event) => event && String(event.id) === id);
	}

	/**
	 * What a day cell draws: its accessible name, the "+N more" label and the popover's title.
	 *
	 * @method dayView
	 * @param {Object} day a day of `layoutWeek`
	 * @returns {Object}
	 * @private
	 */
	dayView(day) {
		let label = this.format(day.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
		let count = day.events.length;
		return {
			...day,
			label,
			cellLabel: count ? this.intl.t('components.calendarMonth.dayEvents', { day: label, count }) : label,
			moreLabel: this.intl.t('components.calendarMonth.more', { count: day.hiddenCount }),
			showLabel: this.intl.t('components.calendarMonth.show', { day: label, count }),
			popoverTitle: this.format(day.date, { weekday: 'short', day: 'numeric', month: 'long' }),
			count,
			hasEvents: count > 0
		};
	}

	/**
	 * What a bar draws: its text, tooltip, tint and place in the week row.
	 *
	 * @method segmentView
	 * @param {Object} segment a segment of `layoutWeek`
	 * @returns {Object}
	 * @private
	 */
	segmentView(segment) {
		let { event } = segment;
		return {
			...segment,
			text: this.eventText(event),
			tooltip: this.eventTooltip(event),
			tint: eventTint(event),
			showAssignee: event.kind === 'issue' && Boolean(event.assignee) && segment.span > 1,
			movable: Boolean(this.args.onMoveEvent) && isMovableEvent(event),
			// Numbers only, so the style is safe
			style: htmlSafe(
				`--app-ui-calendar-month-column: ${Number(segment.column)}; --app-ui-calendar-month-span: ${Number(segment.span)}; --app-ui-calendar-month-lane: ${Number(segment.lane) + 2};`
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
	 * The full text of an event for its tooltip: the text, then the status, the assignee, the milestone and the
	 * dates, joined with " · ".
	 *
	 * @method eventTooltip
	 * @param {Object} event
	 * @returns {String}
	 * @action
	 */
	@action
	eventTooltip(event) {
		let t = (key, values) => this.intl.t(`components.calendarMonth.${key}`, values);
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
		let start = this.format(event.start, { day: 'numeric', month: 'short', year: 'numeric' });
		let end = this.format(event.end, { day: 'numeric', month: 'short', year: 'numeric' });
		lines.push(event.start === event.end ? start : t('dates', { start, end }));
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
		return formatCalendarDate(this.intl.primaryLocale || 'en-us', date, options);
	}
}
