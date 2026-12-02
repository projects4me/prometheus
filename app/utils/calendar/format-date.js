/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Formats a calendar date for the calendar views.
 *
 * @module Utils.Calendar
 */

/**
 * Formats a `YYYY-MM-DD` calendar date in the given language. The date is read and formatted in UTC, so the
 * user's time zone never moves it to the day before or after.
 *
 * @method formatCalendarDate
 * @param {String} locale e.g. `en-us`
 * @param {String} date `YYYY-MM-DD`
 * @param {Object} options `Intl.DateTimeFormat` options
 * @returns {String}
 * @public
 */
export function formatCalendarDate(locale, date, options) {
	let [year, month, day] = date.split('-').map(Number);
	return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
}
