/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { schedule } from 'prometheus/utils/gantt/schedule';
import { WORK_DAY_END_HOUR, WORK_DAY_START_HOUR, dayStart, workDayEnd, workDayStart } from 'prometheus/utils/gantt/working-time';
import { addDays, mondayOf } from 'prometheus/utils/calendar/range';
import { issueEventId } from 'prometheus/utils/calendar/events';

/**
 * The layout of the calendar's Week and Day time grid. Pure: it places the events of `utils/calendar/events.js` at
 * their planned working hours (`utils/gantt/schedule.js`, the planning the Gantt shows), one block per day an issue
 * is planned on, puts milestones and issues the schedule can't place in the all-day row, and sets overlapping blocks
 * side by side.
 *
 * Hours are fractional hours of the day (`9.5` is 09:30), in the viewer's local time as the schedule is.
 *
 * @module Utils.Calendar
 */

const MS_PER_HOUR = 60 * 60 * 1000;

/**
 * The hours the grid has a row for: 09 to 17, each row from the hour to the next (the working day of
 * `utils/gantt/working-time.js`).
 *
 * @property TIME_GRID_HOURS
 * @type Number[]
 * @final
 */
export const TIME_GRID_HOURS = Object.freeze(
	Array.from({ length: WORK_DAY_END_HOUR - WORK_DAY_START_HOUR }, (_, index) => WORK_DAY_START_HOUR + index)
);

/**
 * The days a time grid shows for a date: Monday to Sunday of its week, or the date alone.
 *
 * @function timeGridDays
 * @param {String} date `YYYY-MM-DD`
 * @param {Number} [count=7] 7 for a week, 1 for a day
 * @returns {String[]} the days, `YYYY-MM-DD`
 */
export function timeGridDays(date, count = 7) {
	if (Number(count) === 1) {
		return [date];
	}
	let monday = mondayOf(date);
	return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/**
 * The planned working hours of the issue events, the same planning as the Gantt: each issue's window is its start
 * day 09:00 to its end day 18:00, its length its estimate (unestimated issues share their window), and it starts
 * no earlier than the issues blocking it end.
 *
 * @function plannedSchedule
 * @param {Array} events the events of `utils/calendar/events.js`; only issues are planned
 * @param {Object} [options]
 * @param {Array} [options.blocksLinks] `{ sourceId, targetId }` issue record ids: the source blocks the target
 * @param {Map|Object} [options.estimates] issue record id → estimated hours
 * @returns {Map} event id → `{ plannedStart, plannedEnd, durationHours, pushed }`
 */
export function plannedSchedule(events = [], { blocksLinks = [], estimates = null } = {}) {
	let hours = estimatesByEvent(estimates);
	let issues = Array.from(events ?? [])
		.filter((event) => event?.kind === 'issue')
		.map((event) => ({ id: event.id, startDate: event.start, endDate: event.end, estimateHours: hours.get(event.id) ?? null }));
	let links = Array.from(blocksLinks ?? [])
		.filter((link) => link && link.sourceId !== null && link.sourceId !== undefined && link.targetId !== null && link.targetId !== undefined)
		.map((link) => ({ sourceId: issueEventId(link.sourceId), targetId: issueEventId(link.targetId) }));
	return schedule(issues, links);
}

/**
 * The days of a time grid with what each draws:
 * - `allDay`: the milestones due that day, and the issues on that day that the plan has no hours for;
 * - `blocks`: `{ event, start, end, startsBefore, endsAfter, column, columns }`, one per issue planned on the day,
 *   cut to the day's working hours; `startsBefore`/`endsAfter` say the planned work goes on on an earlier or a later
 *   day; `column` of `columns` places it beside the blocks it overlaps.
 *
 * @function timeLayout
 * @param {String[]} days the grid's days, `YYYY-MM-DD`
 * @param {Array} events the events of `utils/calendar/events.js`
 * @param {Map} plan event id → `{ plannedStart, plannedEnd }` (see `plannedSchedule`)
 * @returns {Array} `{ date, allDay, blocks }` per day
 */
export function timeLayout(days, events = [], plan = new Map()) {
	let list = Array.from(events ?? []).filter(Boolean);
	return days.map((date) => {
		let open = workDayStart(date);
		let close = workDayEnd(date);
		let allDay = [];
		let blocks = [];
		for (let event of list) {
			let planned = event.kind === 'issue' ? plan.get(event.id) : null;
			if (planned) {
				let from = planned.plannedStart > open ? planned.plannedStart : open;
				let to = planned.plannedEnd < close ? planned.plannedEnd : close;
				if (to > from) {
					blocks.push({
						event,
						start: hourOf(from, date),
						end: hourOf(to, date),
						startsBefore: planned.plannedStart < open,
						endsAfter: planned.plannedEnd > close
					});
				}
			} else if (event.kind === 'milestone' ? event.end === date : event.start <= date && date <= event.end) {
				allDay.push(event);
			}
		}
		return { date, allDay, blocks: layoutOverlaps(blocks) };
	});
}

/**
 * Sets overlapping blocks side by side: each block takes the leftmost column free at its start, and every block of
 * a group that overlaps (directly or through others) gets the group's column count, so they share the width
 * equally. Blocks that only touch (one ends as the next starts) don't overlap.
 *
 * @function layoutOverlaps
 * @param {Array} blocks `{ start, end }` with any other keys, kept
 * @returns {Array} the blocks by start, longest first, with `column` (from 0) and `columns`
 */
export function layoutOverlaps(blocks = []) {
	let sorted = [...blocks].sort((a, b) => a.start - b.start || b.end - a.end);
	let placed = [];
	let group = [];
	let columnEnds = [];
	let groupEnd = -Infinity;
	let closeGroup = () => {
		for (let block of group) {
			block.columns = columnEnds.length;
		}
		group = [];
		columnEnds = [];
	};
	for (let source of sorted) {
		if (source.start >= groupEnd) {
			closeGroup();
		}
		let block = { ...source };
		let column = columnEnds.findIndex((end) => end <= block.start);
		if (column === -1) {
			column = columnEnds.length;
			columnEnds.push(block.end);
		} else {
			columnEnds[column] = block.end;
		}
		block.column = column;
		group.push(block);
		placed.push(block);
		groupEnd = Math.max(groupEnd, block.end);
	}
	closeGroup();
	return placed;
}

/**
 * The fractional hour of a moment on a calendar day.
 */
function hourOf(moment, date) {
	return (moment.getTime() - dayStart(date).getTime()) / MS_PER_HOUR;
}

/**
 * Estimated hours by event id, from a Map or an object keyed by issue record id; non-positive values are left out.
 */
function estimatesByEvent(estimates) {
	let entries = estimates instanceof Map ? [...estimates] : Object.entries(estimates ?? {});
	let result = new Map();
	for (let [id, value] of entries) {
		let hours = Number(value);
		if (value !== null && value !== undefined && hours > 0) {
			result.set(issueEventId(id), hours);
		}
	}
	return result;
}
