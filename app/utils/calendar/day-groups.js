/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * What the month view's day popover shows for one day: the events split into Due today / Starts today / Ongoing,
 * narrowed by the filter and grouped by status. Pure; events are those of `utils/calendar/events.js`.
 *
 * @module Utils.Calendar
 */

/**
 * The segments of a day, in the order they show.
 *
 * @property DAY_SEGMENTS
 * @type Array
 * @final
 */
export const DAY_SEGMENTS = Object.freeze(['due', 'starts', 'ongoing']);

/**
 * Splits the events covering a day into three lists that together hold each event once: `due` (the event ends
 * that day; milestones are due on their date), `starts` (it starts that day and ends later) and `ongoing` (the rest).
 *
 * @function partitionDay
 * @param {Array} events the events of the day
 * @param {String} date `YYYY-MM-DD`
 * @returns {Object} `{ due, starts, ongoing }`
 */
export function partitionDay(events, date) {
	let parts = { due: [], starts: [], ongoing: [] };
	for (let event of Array.from(events ?? [])) {
		if (!event) {
			continue;
		}
		if (event.end === date) {
			parts.due.push(event);
		} else if (event.start === date) {
			parts.starts.push(event);
		} else {
			parts.ongoing.push(event);
		}
	}
	return parts;
}

/**
 * The segment the popover opens on: Due today, or the first segment that has events when it is empty.
 *
 * @function defaultSegment
 * @param {Object} parts the result of `partitionDay`
 * @returns {String} `due`, `starts` or `ongoing`
 */
export function defaultSegment(parts) {
	return DAY_SEGMENTS.find((segment) => parts[segment]?.length) ?? 'due';
}

/**
 * The events whose number or subject contains the text, ignoring case, spaces around it and a leading "#".
 * A blank text keeps every event.
 *
 * @function filterEvents
 * @param {Array} events
 * @param {String} text what was typed
 * @returns {Array}
 */
export function filterEvents(events, text) {
	let list = Array.from(events ?? []);
	let query = `${text ?? ''}`.trim().replace(/^#/, '').toLowerCase();
	if (!query) {
		return list;
	}
	return list.filter((event) => {
		let number = event.number === null || event.number === undefined ? '' : `${event.number}`;
		return number.includes(query) || `${event.subject ?? ''}`.toLowerCase().includes(query);
	});
}

/**
 * Groups events by status, in the project's status order; a status the order does not list comes after the listed
 * ones, in the order first met. Milestones have no status and make the first group, with `status` null.
 *
 * @function groupByStatus
 * @param {Array} events
 * @param {Array} [statusOrder] status names, in the project's order
 * @returns {Array} `[{ status, events }]`, no empty groups
 */
export function groupByStatus(events, statusOrder = []) {
	let order = Array.from(statusOrder ?? []);
	let groups = new Map();
	for (let event of Array.from(events ?? [])) {
		let status = event.kind === 'milestone' ? null : (event.status ?? '');
		if (!groups.has(status)) {
			groups.set(status, []);
		}
		groups.get(status).push(event);
	}
	let rank = (status) => {
		if (status === null) {
			return -1;
		}
		let index = order.indexOf(status);
		return index === -1 ? order.length : index;
	};
	// Array sort is stable, so statuses of equal rank keep the order they were met in
	return Array.from(groups, ([status, list]) => ({ status, events: list })).sort((a, b) => rank(a.status) - rank(b.status));
}
