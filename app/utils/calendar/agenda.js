/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { toCalendarDate } from 'prometheus/utils/calendar/range';

/**
 * The rows of the phone agenda (`AppUi::Calendar::Agenda`): one row per event of the month, in date order. An event
 * that runs over several days shows once, on its first day inside the month. Pure: dates are calendar dates
 * (`YYYY-MM-DD`) and events are those of `utils/calendar/events.js`.
 *
 * @module Utils.Calendar
 */

/**
 * The agenda rows of a month: the events that touch it, each with the day it is listed on, ordered by that day and
 * then as given (`calendarEvents` already orders by start, end, kind and number).
 *
 * @function agendaRows
 * @param {String} date any day of the month, `YYYY-MM-DD`
 * @param {Array} events the calendar events
 * @returns {Array} `[{ event, date }]`; `date` is the first day of the event inside the month
 */
export function agendaRows(date, events) {
	let month = toCalendarDate(date)?.slice(0, 7);
	if (!month) {
		return [];
	}
	let first = `${month}-01`;
	let rows = [];
	Array.from(events ?? []).forEach((event, index) => {
		if (!event?.start || !event?.end || event.end.slice(0, 7) < month || event.start.slice(0, 7) > month) {
			return;
		}
		rows.push({ event, date: event.start < first ? first : event.start, index });
	});
	return rows.sort((a, b) => a.date.localeCompare(b.date) || a.index - b.index).map(({ event, date }) => ({ event, date }));
}
