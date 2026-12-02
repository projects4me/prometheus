/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The totals shown on the calendar: how many issues and milestones the loaded events are. Pure; events are those of
 * `utils/calendar/events.js` (`{ id, kind, … }`).
 *
 * @module Utils.Calendar
 */

/**
 * The distinct issues and milestones among the events. An issue that spans several days is one event, so it counts
 * once; events without an id are skipped.
 *
 * @function eventTotals
 * @param {Array} events the loaded events
 * @returns {Object} `{ issues, milestones }`
 */
export function eventTotals(events) {
	let seen = { issue: new Set(), milestone: new Set() };
	for (let event of Array.from(events ?? [])) {
		if (event?.id === undefined || event?.id === null) {
			continue;
		}
		seen[event.kind === 'milestone' ? 'milestone' : 'issue'].add(`${event.id}`);
	}
	return { issues: seen.issue.size, milestones: seen.milestone.size };
}
