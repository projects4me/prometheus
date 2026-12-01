/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { addDays, MONTH_WEEKS, toCalendarDate, visibleRange } from 'prometheus/utils/calendar/range';

/**
 * The layout of the month grid (`AppUi::Calendar::Month`): its six week rows, the lane each event takes in a week
 * row, the bar segments that are drawn and how many events each day hides behind "+N more". Pure: dates are calendar
 * dates (`YYYY-MM-DD`) and events are those of `utils/calendar/events.js` (`{ id, start, end, … }`).
 *
 * Lanes are given per week row: the events of the week, longest first among those that start on the same day, take
 * the lowest lane that is free on all their days, so a bar keeps its lane across the days of the row. A day shows
 * up to `lanes` events; when it has more (or one of its events sits in a lane past the last), the last lane holds
 * "+N more" instead, so the day shows `lanes - 1` events and N counts the rest. A bar that is hidden on some of its
 * days is split into the runs of days on which it shows.
 *
 * @module Utils.Calendar
 */

/**
 * The lanes a day shows by default.
 *
 * @property MONTH_LANES
 * @type Number
 * @final
 */
export const MONTH_LANES = 3;

/**
 * The days of the month grid of a date, as six week rows of seven days, Monday first.
 *
 * @function monthWeeks
 * @param {String} date any day of the month, `YYYY-MM-DD`
 * @param {String} [today] today's date, to mark it
 * @returns {Array} `[{ key, days: [{ date, day, column, inMonth, isToday }] }]`; `column` counts from 1
 */
export function monthWeeks(date, today = null) {
	let { first } = visibleRange('month', date);
	let month = toCalendarDate(date).slice(0, 7);
	let weeks = [];
	for (let week = 0; week < MONTH_WEEKS; week++) {
		let days = [];
		for (let column = 1; column <= 7; column++) {
			let day = addDays(first, week * 7 + column - 1);
			days.push({
				date: day,
				day: Number(day.slice(8)),
				column,
				inMonth: day.slice(0, 7) === month,
				isToday: day === today
			});
		}
		weeks.push({ key: days[0].date, days });
	}
	return weeks;
}

/**
 * The layout of one week row.
 *
 * @function layoutWeek
 * @param {Array} days the seven days of the row (`monthWeeks`), Monday first
 * @param {Array} events the events, in date order
 * @param {Object} [options]
 * @param {Number} [options.lanes=MONTH_LANES] the lanes a day shows
 * @returns {Object} `{ segments, days }`:
 * - `segments`: `[{ key, event, lane, column, span, startsBefore, endsAfter }]`, the bars to draw; `column` counts
 *   from 1, `lane` from 0; `startsBefore`/`endsAfter` say the event goes on past the segment's first or last day;
 * - `days`: the days of the row, each with `events` (every event of the day, in date order) and `hiddenCount`.
 */
export function layoutWeek(days, events, { lanes = MONTH_LANES } = {}) {
	let first = days[0].date;
	let last = days[days.length - 1].date;
	let laneOf = assignLanes(
		events.filter((event) => event.start <= last && event.end >= first),
		first,
		last
	);

	let shownLanes = [];
	let dayLayouts = days.map((day) => {
		let dayEvents = events.filter((event) => laneOf.has(event) && event.start <= day.date && event.end >= day.date);
		let fits = dayEvents.length <= lanes && dayEvents.every((event) => laneOf.get(event) < lanes);
		let hiddenCount = dayEvents.filter((event) => laneOf.get(event) >= (fits ? lanes : lanes - 1)).length;
		shownLanes.push(fits ? lanes : lanes - 1);
		return { ...day, events: dayEvents, hiddenCount };
	});

	let segments = [];
	for (let [event, lane] of laneOf) {
		let run = null;
		dayLayouts.forEach((day, index) => {
			let shown = event.start <= day.date && event.end >= day.date && lane < shownLanes[index];
			if (shown && run) {
				run.span++;
			} else if (shown) {
				run = { index, span: 1 };
			}
			if (run && (!shown || index === dayLayouts.length - 1)) {
				segments.push(segment(event, lane, dayLayouts, run));
				run = null;
			}
		});
	}
	segments.sort((a, b) => a.lane - b.lane || a.column - b.column);

	return { segments, days: dayLayouts };
}

/**
 * The month grid of a date with the layout of each week row.
 *
 * @function monthLayout
 * @param {String} date any day of the month, `YYYY-MM-DD`
 * @param {Array} events the events, in date order
 * @param {Object} [options]
 * @param {String} [options.today] today's date, to mark it
 * @param {Number} [options.lanes=MONTH_LANES] the lanes a day shows
 * @returns {Array} `[{ key, days, segments }]`, see `monthWeeks` and `layoutWeek`
 */
export function monthLayout(date, events, { today = null, lanes = MONTH_LANES } = {}) {
	let list = Array.from(events ?? []).filter((event) => event?.start && event?.end);
	return monthWeeks(date, today).map((week) => ({ key: week.key, ...layoutWeek(week.days, list, { lanes }) }));
}

/**
 * The lane of each event of a week row: by start (clamped to the row), longest first, then in the given order;
 * each takes the lowest lane free on all its days in the row.
 */
function assignLanes(events, first, last) {
	let ordered = events
		.map((event, order) => ({
			event,
			order,
			from: event.start < first ? first : event.start,
			to: event.end > last ? last : event.end
		}))
		.sort((a, b) => a.from.localeCompare(b.from) || b.to.localeCompare(a.to) || a.order - b.order);

	let laneEnds = [];
	let laneOf = new Map();
	for (let item of ordered) {
		let lane = laneEnds.findIndex((end) => end < item.from);
		if (lane === -1) {
			lane = laneEnds.length;
		}
		laneEnds[lane] = item.to;
		laneOf.set(item.event, lane);
	}
	return laneOf;
}

function segment(event, lane, days, run) {
	let firstDay = days[run.index];
	let lastDay = days[run.index + run.span - 1];
	return {
		key: `${event.id}-${firstDay.date}`,
		event,
		lane,
		column: firstDay.column,
		span: run.span,
		startsBefore: event.start < firstDay.date,
		endsAfter: event.end > lastDay.date
	};
}
