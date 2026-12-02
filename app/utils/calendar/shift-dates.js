/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { addDays, toCalendarDate } from 'prometheus/utils/calendar/range';

/**
 * An issue's dates moved by a number of days, keeping the length: each date that is set moves by the same days
 * (an issue with only an end date moves its end date). The text after the date (a time) is kept as it was.
 *
 * @function shiftIssueDates
 * @param {Object} dates `{ startDate, endDate }` as the issue holds them
 * @param {Number} days the days to move, negative for earlier
 * @returns {Object|null} `{ startDate?, endDate? }` with the dates that are set, or null when neither is a date
 * @module Utils.Calendar
 */
export function shiftIssueDates({ startDate, endDate } = {}, days) {
	let shifted = {};
	for (let [key, value] of Object.entries({ startDate, endDate })) {
		let day = toCalendarDate(value);
		if (day) {
			shifted[key] = addDays(day, days) + value.trim().slice(day.length);
		}
	}
	return Object.keys(shifted).length ? shifted : null;
}
