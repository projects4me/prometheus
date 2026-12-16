/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import {
  addDays,
  addMonths,
  daysFromCivil,
  floorMod,
  truncDiv,
  weekday,
} from 'prometheus/utils/transform/calendar';
import { DURATION_PARTS } from 'prometheus/utils/transform/iso-date-time';

/**
 * Date arithmetic in a timezone (Transform D-011), step by step as Gaia's
 * `DateMath`: adding a duration, counting whole units between two instants
 * and rounding to the start or end of a period. It takes and returns plain
 * values (epoch milliseconds, calendar fields, `readDuration()` parts) and
 * knows nothing of function arguments or errors.
 *
 * @class DateMath
 */

/**
 * The units diff counts in.
 */
export const DIFF_UNITS = Object.freeze([
  'year',
  'month',
  'week',
  'day',
  'hour',
  'minute',
  'second',
  'millisecond',
]);

/**
 * The periods startOf and endOf round to.
 */
export const ROUND_UNITS = Object.freeze([
  'year',
  'month',
  'week',
  'day',
  'hour',
  'minute',
  'second',
]);

/**
 * The units a date (with no time of day) can be rounded to.
 */
export const DATE_UNITS = Object.freeze(['year', 'month', 'week', 'day']);

// Units counted on the local calendar: the duration part they step by and how many of it make one unit
const CALENDAR_UNITS = Object.freeze({
  year: ['months', 12],
  month: ['months', 1],
  week: ['days', 7],
  day: ['days', 1],
});

// Units counted as elapsed time, with their length in milliseconds
const ELAPSED_UNITS = Object.freeze({
  hour: 3600000,
  minute: 60000,
  second: 1000,
  millisecond: 1,
});

// The fields each calendar period resets
const RESET_FIELDS = Object.freeze({
  year: ['month', 'day', 'hour', 'minute', 'second', 'millisecond'],
  month: ['day', 'hour', 'minute', 'second', 'millisecond'],
  week: ['hour', 'minute', 'second', 'millisecond'],
  day: ['hour', 'minute', 'second', 'millisecond'],
});

function isElapsed(unit) {
  return Object.prototype.hasOwnProperty.call(ELAPSED_UNITS, unit);
}

/**
 * @param {Object} parts Some DURATION_PARTS
 * @return {Object} Every part, zero where not given
 */
function duration(parts) {
  return Object.fromEntries(
    DURATION_PARTS.map((name) => [name, parts[name] ?? 0]),
  );
}

/**
 * @param {Object} fields Calendar fields
 * @param {Object} parts readDuration() parts
 * @return {Object} The fields moved by the duration's years, months, weeks and days
 */
export function addCalendar(fields, parts) {
  let moved = addMonths(fields, parts.years * 12 + parts.months);

  return addDays(moved, parts.weeks * 7 + parts.days);
}

/**
 * An instant plus a duration: years and months first (the day kept unless
 * the month is shorter), then weeks and days on the local calendar, then
 * hours, minutes and seconds as elapsed time.
 *
 * @param {Number} instant Epoch milliseconds
 * @param {Object} parts readDuration() parts
 * @param {TimeZoneRules} zone
 * @return {Number}
 */
export function add(instant, parts, zone) {
  let result = instant;
  if (
    parts.years !== 0 ||
    parts.months !== 0 ||
    parts.weeks !== 0 ||
    parts.days !== 0
  ) {
    result = zone.instant(addCalendar(zone.local(result), parts));
  }

  return (
    result + ((parts.hours * 60 + parts.minutes) * 60 + parts.seconds) * 1000
  );
}

/**
 * The whole units from start to end, negative when end is earlier. Hours
 * and smaller count elapsed time; days, weeks, months and years count the
 * largest n for which add(start, n units) does not pass end.
 *
 * @param {Number} start Epoch milliseconds
 * @param {Number} end Epoch milliseconds
 * @param {String} unit One of DIFF_UNITS
 * @param {TimeZoneRules} zone
 * @return {Number}
 */
export function diff(start, end, unit, zone) {
  if (isElapsed(unit)) {
    return truncDiv(end - start, ELAPSED_UNITS[unit]) || 0;
  }
  let [part, size] = CALENDAR_UNITS[unit];
  let from = zone.local(start);
  let to = zone.local(end);
  let count =
    part === 'months'
      ? (to.year - from.year) * 12 + to.month - from.month
      : daysFromCivil(to.year, to.month, to.day) -
        daysFromCivil(from.year, from.month, from.day);
  let reached = add(start, duration({ [part]: count }), zone);
  if (end >= start && reached > end) {
    count--;
  } else if (end < start && reached < end) {
    count++;
  }

  return truncDiv(count, size) || 0;
}

/**
 * @param {Object} fields Local fields
 * @param {String} unit A RESET_FIELDS key
 * @return {Object} The fields of the period's first instant
 */
function periodStart(fields, unit) {
  let first = { ...fields };
  for (let field of RESET_FIELDS[unit]) {
    first[field] = field === 'month' || field === 'day' ? 1 : 0;
  }
  if (unit === 'week') {
    let day = weekday(daysFromCivil(first.year, first.month, first.day));
    first = addDays(first, 1 - day);
  }
  delete first.weekday;

  return first;
}

/**
 * @param {Object} first The fields of a period's first instant
 * @param {String} unit A RESET_FIELDS key
 * @return {Object} The fields of the next period's first instant
 */
function nextPeriod(first, unit) {
  return addCalendar(first, duration({ [`${unit}s`]: 1 }));
}

/**
 * The first or last day of a date's year, month or ISO week (from Monday).
 *
 * @param {Object} date Calendar fields
 * @param {String} unit One of DATE_UNITS
 * @param {Boolean} end The period's last day rather than its first
 * @return {Object}
 */
export function roundDate(date, unit, end) {
  let first = periodStart(date, unit);

  return end ? addDays(nextPeriod(first, unit), -1) : first;
}

/**
 * The first or last millisecond of an instant's year, month, ISO week, day,
 * hour, minute or second in the zone. Hours and smaller round the elapsed
 * time, so an hour in a DST overlap keeps its own offset; the end is the
 * next period's start minus one millisecond.
 *
 * @param {Number} instant Epoch milliseconds
 * @param {String} unit One of ROUND_UNITS
 * @param {TimeZoneRules} zone
 * @param {Boolean} end The period's last millisecond rather than its first
 * @return {Number}
 */
export function roundInstant(instant, unit, zone, end) {
  if (isElapsed(unit)) {
    let length = ELAPSED_UNITS[unit];
    let first =
      instant - floorMod(instant + zone.offsetAt(instant) * 1000, length);

    return end ? first + length - 1 : first;
  }
  let first = periodStart(zone.local(instant), unit);

  return end ? zone.instant(nextPeriod(first, unit)) - 1 : zone.instant(first);
}
