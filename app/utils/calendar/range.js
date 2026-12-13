/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Calendar dates and the range a calendar view shows. Every date is a calendar date (`YYYY-MM-DD`): the
 * arithmetic runs on UTC days, so a date is never shifted by the viewer's time zone.
 *
 * @module Utils.Calendar
 */

/**
 * The calendar views, in the order of the view switcher.
 *
 * @property VIEWS
 * @type Array
 */
export const VIEWS = Object.freeze(['month', 'week', 'day']);

/**
 * The default view.
 *
 * @property DEFAULT_VIEW
 * @type String
 */
export const DEFAULT_VIEW = 'week';

/**
 * Week rows of the month grid, which always shows six weeks so it keeps its height from month to month.
 *
 * @property MONTH_WEEKS
 * @type Number
 */
export const MONTH_WEEKS = 6;

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * The calendar date at the start of a value (`YYYY-MM-DD`, `YYYY-MM-DD HH:mm:ss` or ISO 8601), read as text
 * so no time zone moves it; null when the value has no valid date.
 *
 * @function toCalendarDate
 * @param {*} value
 * @returns {String|null}
 */
export function toCalendarDate(value) {
	if (typeof value !== 'string') {
		return null;
	}
	let match = ISO_DATE.exec(value.trim());
	if (!match) {
		return null;
	}
	let [, year, month, day] = match.map(Number);
	let time = Date.UTC(year, month - 1, day);
	let date = new Date(time);
	if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
		return null;
	}
	return match[0];
}

/**
 * The view when it is a calendar view, otherwise the default.
 *
 * @function normalizeView
 * @param {*} view
 * @returns {String}
 */
export function normalizeView(view) {
	return VIEWS.includes(view) ? view : DEFAULT_VIEW;
}

/**
 * Today's calendar date where the viewer is.
 *
 * @function today
 * @param {Date} [now] the current instant
 * @returns {String}
 */
export function today(now = new Date()) {
	return fromParts(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Adds days to a calendar date.
 *
 * @function addDays
 * @param {String} date `YYYY-MM-DD`
 * @param {Number} days may be negative
 * @returns {String}
 */
export function addDays(date, days) {
	return fromTime(toTime(date) + days * DAY_MS);
}

/**
 * The first and last day a view shows for a date, both included:
 * - `day`: the date itself;
 * - `week`: Monday to Sunday of the date's week;
 * - `month`: the six full weeks of the month grid, from the Monday on or before the 1st.
 *
 * @function visibleRange
 * @param {String} view `month`, `week` or `day` (anything else is the default view)
 * @param {String} date `YYYY-MM-DD`
 * @returns {Object} `{ view, date, first, last }`
 */
export function visibleRange(view, date) {
	let active = normalizeView(view);
	let day = toCalendarDate(date);
	if (!day) {
		throw new Error(`visibleRange: "${date}" is not a calendar date`);
	}
	switch (active) {
		case 'day':
			return { view: active, date: day, first: day, last: day };
		case 'week': {
			let first = mondayOf(day);
			return { view: active, date: day, first, last: addDays(first, 6) };
		}
		default: {
			let first = mondayOf(`${day.slice(0, 8)}01`);
			return { view: active, date: day, first, last: addDays(first, MONTH_WEEKS * 7 - 1) };
		}
	}
}

/**
 * The Monday on or before a date.
 *
 * @function mondayOf
 * @param {String} date `YYYY-MM-DD`
 * @returns {String}
 */
export function mondayOf(date) {
	let weekday = new Date(toTime(date)).getUTCDay();
	// getUTCDay: 0 is Sunday; Monday first
	return addDays(date, -((weekday + 6) % 7));
}

function toTime(date) {
	let [year, month, day] = date.split('-').map(Number);
	return Date.UTC(year, month - 1, day);
}

function fromTime(time) {
	let date = new Date(time);
	return fromParts(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function fromParts(year, monthIndex, day) {
	return `${String(year).padStart(4, '0')}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
