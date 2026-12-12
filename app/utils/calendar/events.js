/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { toCalendarDate } from 'prometheus/utils/calendar/range';

/**
 * Maps loaded issues and milestones to the calendar's events. Pure: it reads the records (already loaded
 * hasOne relations included) and never queries anything. Dates are calendar dates (`YYYY-MM-DD`) taken
 * from the text of the record, so they are never shifted by the viewer's time zone.
 *
 * An event is `{ id, kind, number, subject, status, start, end, assignee, milestone, projectCode, projectName, shared,
 * readOnly }`:
 * - `kind`: `issue` or `milestone`;
 * - `start`/`end`: the first and last day, both included; an issue with only one date shows on that day, a
 *   milestone shows on its due (end) date;
 * - `assignee`/`milestone`: `{ id, name }` of the loaded relation, or null;
 * - `readOnly`: a milestone is never moved from the calendar; an issue is read-only unless the caller says
 *   it may be edited;
 * - `shared`: the issue belongs to another project of the workspace (a shared calendar): it is read-only, has no
 *   assignee and its number reads with the project code (`CODE-12`).
 *
 * @module Utils.Calendar
 */

/**
 * The events of an issue list and a milestone list, in date order.
 *
 * @function calendarEvents
 * @param {Object} data
 * @param {Array} [data.issues]
 * @param {Array} [data.milestones]
 * @param {Object} [options]
 * @param {String} [options.projectCode] the project's short code, for the event links
 * @param {String} [options.projectName] the project's name, for the tooltips of shared events
 * @param {Boolean} [options.issuesEditable=false] whether issue events may be moved
 * @param {Boolean} [options.shared=false] whether the issues belong to another project of the workspace
 * @returns {Array} the events
 */
export function calendarEvents({ issues = [], milestones = [] } = {}, options = {}) {
	let events = [
		...Array.from(issues ?? [], (issue) => issueEvent(issue, options)),
		...Array.from(milestones ?? [], (milestone) => milestoneEvent(milestone, options))
	].filter(Boolean);
	return events.sort(compareEvents);
}

/**
 * The event of one issue, or null when it has neither a start nor an end date.
 *
 * @function issueEvent
 * @param {Object} issue an issue record
 * @param {Object} [options] see `calendarEvents`
 * @returns {Object|null}
 */
export function issueEvent(issue, { projectCode = null, projectName = null, issuesEditable = false, shared = false } = {}) {
	let span = dateSpan(read(issue, 'startDate'), read(issue, 'endDate'));
	if (!span) {
		return null;
	}
	let number = Number(read(issue, 'issueNumber'));
	return {
		id: issueEventId(read(issue, 'id')),
		kind: 'issue',
		number: Number.isFinite(number) ? number : null,
		subject: read(issue, 'subject') ?? '',
		status: read(issue, 'status') ?? null,
		start: span.start,
		end: span.end,
		assignee: shared ? null : reference(relation(issue, 'assignedTo')),
		milestone: reference(relation(issue, 'issuemilestone')),
		projectCode,
		projectName: shared ? projectName : null,
		shared: Boolean(shared),
		readOnly: shared || !issuesEditable,
		record: issue
	};
}

/**
 * The event id of an issue record id, e.g. `issue-12`; links and estimates keyed by issue id find their event with it.
 *
 * @function issueEventId
 * @param {String|Number} id the issue's record id
 * @returns {String}
 */
export function issueEventId(id) {
	return `issue-${id}`;
}

/**
 * The due-date event of one milestone, or null when it has no end date.
 *
 * @function milestoneEvent
 * @param {Object} milestone a milestone record
 * @param {Object} [options] see `calendarEvents`
 * @returns {Object|null}
 */
export function milestoneEvent(milestone, { projectCode = null } = {}) {
	let due = toCalendarDate(read(milestone, 'endDate'));
	if (!due) {
		return null;
	}
	return {
		id: `milestone-${read(milestone, 'id')}`,
		kind: 'milestone',
		number: null,
		subject: read(milestone, 'name') ?? '',
		status: read(milestone, 'status') ?? null,
		start: due,
		end: due,
		assignee: null,
		milestone: { id: String(read(milestone, 'id')), name: read(milestone, 'name') ?? '' },
		projectCode,
		projectName: null,
		shared: false,
		readOnly: true
	};
}

/**
 * The first and last day of two optional dates, in order; null when neither is a date.
 */
function dateSpan(startValue, endValue) {
	let start = toCalendarDate(startValue);
	let end = toCalendarDate(endValue);
	if (!start && !end) {
		return null;
	}
	start = start ?? end;
	end = end ?? start;
	return start <= end ? { start, end } : { start: end, end: start };
}

/**
 * The number an issue event reads with: `#12` for this project, `CODE-12` for a shared calendar's issue (as the
 * Gantt's other-project rows); empty when the event has no number.
 *
 * @function eventNumberText
 * @param {Object} event
 * @returns {String}
 */
export function eventNumberText(event) {
	if (event?.number === null || event?.number === undefined) {
		return '';
	}
	return event.shared && event.projectCode ? `${String(event.projectCode).toUpperCase()}-${event.number}` : `#${event.number}`;
}

/**
 * The one-line text of an issue event: its number (see `eventNumberText`) and subject, or the subject alone.
 *
 * @function issueEventText
 * @param {Object} event
 * @returns {String}
 */
export function issueEventText(event) {
	let number = eventNumberText(event);
	return number ? `${number} ${event.subject}` : (event?.subject ?? '');
}

/**
 * Events by start, then end, milestones before issues on the same days, then by number and subject.
 *
 * @function compareEvents
 * @param {Object} a
 * @param {Object} b
 * @returns {Number}
 */
export function compareEvents(a, b) {
	return (
		a.start.localeCompare(b.start) ||
		a.end.localeCompare(b.end) ||
		(a.kind === b.kind ? 0 : a.kind === 'milestone' ? -1 : 1) ||
		(a.number ?? 0) - (b.number ?? 0) ||
		a.subject.localeCompare(b.subject)
	);
}

/**
 * A belongsTo relation that is already loaded, without triggering a load; plain objects are read as they are.
 */
function relation(record, name) {
	if (typeof record?.belongsTo === 'function') {
		return record.belongsTo(name).value() ?? null;
	}
	return record?.[name] ?? null;
}

function reference(record) {
	if (!record) {
		return null;
	}
	return { id: String(read(record, 'id')), name: read(record, 'name') ?? '' };
}

function read(record, key) {
	return record?.[key];
}
