/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { DEFAULT_VIEW } from 'prometheus/utils/calendar/range';

/**
 * The calendar's URL params (a `UrlState` schema): the view (`month`, `week`, `day`), the date it shows
 * (`YYYY-MM-DD`, empty for today), the active search and the ticked shared calendars (`also`, project codes
 * joined with commas), the day whose panel is open (`day`, `YYYY-MM-DD`) and the issue open from it (`issue`, an id).
 *
 * @property CALENDAR_PARAMS
 * @type Object
 * @module Utils.Calendar
 */
export const CALENDAR_PARAMS = Object.freeze({
	view: { default: DEFAULT_VIEW, type: 'string' },
	date: { default: '', type: 'string' },
	query: { default: '', type: 'string' },
	searchId: { default: '', type: 'string' },
	also: { default: '', type: 'string' },
	day: { default: '', type: 'string' },
	issue: { default: '', type: 'string' }
});

/**
 * The project codes a code can be made of; anything else in `also` is dropped, so a code is safe in a query.
 *
 * @property PROJECT_CODE
 * @type RegExp
 * @private
 */
const PROJECT_CODE = /^[A-Za-z0-9_-]+$/;

/**
 * The ticked shared calendars of the `also` param: the project codes, upper case, once each, in order, without
 * the codes in `exclude` (this project) and anything that is not a project code.
 *
 * @function parseAlso
 * @param {String} value the `also` param, e.g. `agaia,ah`
 * @param {Array} [exclude] codes to leave out
 * @returns {Array} the codes
 */
export function parseAlso(value, exclude = []) {
	let skip = new Set(exclude.filter(Boolean).map((code) => String(code).toUpperCase()));
	let codes = [];
	for (let part of String(value ?? '').split(',')) {
		let code = part.trim().toUpperCase();
		if (code && PROJECT_CODE.test(code) && !skip.has(code) && !codes.includes(code)) {
			codes.push(code);
		}
	}
	return codes;
}

/**
 * The `also` param of a list of project codes.
 *
 * @function formatAlso
 * @param {Array} codes
 * @returns {String}
 */
export function formatAlso(codes) {
	return parseAlso((codes ?? []).join(',')).join(',');
}
