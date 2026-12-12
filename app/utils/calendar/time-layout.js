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
 * The most columns an overlapping group takes in the Week view: two blocks, then the "+N" chip of the rest.
 *
 * @property WEEK_COLUMNS
 * @type Number
 * @final
 */
export const WEEK_COLUMNS = 3;

/**
 * The all-day chips a day shows before "+N more".
 *
 * @property ALL_DAY_CHIPS
 * @type Number
 * @final
 */
export const ALL_DAY_CHIPS = 1;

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
 * - `allDayHidden`: how many all-day events are left out past `allDayChips` (shown as "+N more");
 * - `blocks`: `{ event, start, end, startsBefore, endsAfter, column, columns }`, one per issue planned on the day,
 *   cut to the day's working hours; `startsBefore`/`endsAfter` say the planned work goes on on an earlier or a later
 *   day; `column` of `columns` places it beside the blocks it overlaps;
 * - `more`: the "+N" chips of the overlapping groups wider than `maxColumns` (see `collapseOverlaps`);
 * - `events`: every event of the day once (the all-day ones and the blocks), for the day's total and its popover.
 *
 * @function timeLayout
 * @param {String[]} days the grid's days, `YYYY-MM-DD`
 * @param {Array} events the events of `utils/calendar/events.js`
 * @param {Map} plan event id → `{ plannedStart, plannedEnd }` (see `plannedSchedule`)
 * @param {Object} [options]
 * @param {Number} [options.maxColumns=Infinity] the most columns an overlapping group takes, its "+N" chip included
 * @param {Number} [options.allDayChips=Infinity] the all-day chips a day shows
 * @returns {Array} `{ date, allDay, allDayHidden, blocks, more, events }` per day
 */
export function timeLayout(days, events = [], plan = new Map(), { maxColumns = Infinity, allDayChips = Infinity } = {}) {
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
		let collapsed = collapseOverlaps(blocks, maxColumns);
		return {
			date,
			allDay: allDay.slice(0, allDayChips),
			allDayHidden: Math.max(0, allDay.length - allDayChips),
			blocks: collapsed.blocks,
			more: collapsed.more,
			events: [...allDay, ...blocks.map((block) => block.event)],
		};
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
	return overlapGroups(blocks).flat();
}

/**
 * Lays out overlapping blocks as `layoutOverlaps` does, but a group that needs more than `maxColumns` columns is
 * collapsed so it stays readable: it shows its first `maxColumns - 1` blocks (the longest first, then by issue
 * number), one column each in the order they start, and a "+N" chip in the last column that spans the group's time
 * range and stands for the rest. `maxColumns` below 2 counts as 2 (one block and the chip).
 *
 * @function collapseOverlaps
 * @param {Array} blocks `{ start, end, event }` with any other keys, kept
 * @param {Number} [maxColumns=Infinity] the most columns a group takes, the chip included
 * @returns {Object} `{ blocks, more }`: the blocks shown, by start, with `column` and `columns`; the chips,
 *   `{ start, end, column, columns, count, hidden }` where `hidden` are the blocks left out
 */
export function collapseOverlaps(blocks = [], maxColumns = Infinity) {
	// A cap that isn't a number (a failed measurement) means no cap
	let cap = Number.isNaN(Number(maxColumns)) ? Infinity : Math.max(2, Math.floor(maxColumns));
	let shown = [];
	let more = [];
	for (let group of overlapGroups(blocks)) {
		if (group[0].columns <= cap) {
			shown.push(...group);
			continue;
		}
		let ranked = [...group].sort(byLengthThenNumber);
		let visible = new Set(ranked.slice(0, cap - 1));
		group.filter((block) => visible.has(block)).forEach((block, column) => shown.push({ ...block, column, columns: cap }));
		let hidden = ranked.slice(cap - 1);
		more.push({
			start: Math.min(...group.map((block) => block.start)),
			end: Math.max(...group.map((block) => block.end)),
			column: cap - 1,
			columns: cap,
			count: hidden.length,
			hidden,
		});
	}
	return { blocks: shown, more };
}

/**
 * The overlapping groups of blocks, by start (longest first), each block with the leftmost `column` free at its
 * start and its group's column count as `columns`.
 */
function overlapGroups(blocks) {
	let sorted = [...blocks].sort((a, b) => a.start - b.start || b.end - a.end);
	let groups = [];
	let group = [];
	let columnEnds = [];
	let groupEnd = -Infinity;
	let closeGroup = () => {
		for (let block of group) {
			block.columns = columnEnds.length;
		}
		if (group.length) {
			groups.push(group);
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
		groupEnd = Math.max(groupEnd, block.end);
	}
	closeGroup();
	return groups;
}

/**
 * Orders blocks longest first, then by issue number (blocks without a number last).
 */
function byLengthThenNumber(a, b) {
	let number = (block) => (Number.isFinite(block.event?.number) ? block.event.number : Infinity);
	return b.end - b.start - (a.end - a.start) || number(a) - number(b);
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
