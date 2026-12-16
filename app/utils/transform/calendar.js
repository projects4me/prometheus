/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Proleptic Gregorian calendar arithmetic in whole numbers (Transform D-011),
 * as Gaia's `Calendar`: the conversions between epoch milliseconds and
 * calendar fields that the date functions build on. No timezone and no
 * `Date` getters are involved, so the browser's zone never leaks in.
 *
 * Fields are `{ year, month, day, hour, minute, second, millisecond }`, all
 * integers; `weekday` (1 Monday to 7 Sunday) is added when reading. Epoch
 * milliseconds for the years 0001 to 9999 stay well inside the safe integers.
 *
 * @class Calendar
 */

/**
 * Milliseconds in a day.
 */
export const DAY_MS = 86400000;

/**
 * The earliest and latest years a date value may have (four-digit ISO years).
 */
export const MIN_YEAR = 1;
export const MAX_YEAR = 9999;

/**
 * @param {Number} dividend
 * @param {Number} divisor A positive divisor
 * @return {Number} The quotient rounded towards negative infinity
 */
export function floorDiv(dividend, divisor) {
  return Math.floor(dividend / divisor);
}

/**
 * @param {Number} dividend
 * @param {Number} divisor A positive divisor
 * @return {Number} The remainder with the divisor's sign
 */
export function floorMod(dividend, divisor) {
  return dividend - floorDiv(dividend, divisor) * divisor;
}

/**
 * @param {Number} dividend
 * @param {Number} divisor
 * @return {Number} The quotient truncated towards zero, as PHP's `intdiv`
 */
export function truncDiv(dividend, divisor) {
  return Math.trunc(dividend / divisor);
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * @param {Number} year
 * @param {Number} month 1 to 12
 * @return {Number}
 */
export function daysInMonth(year, month) {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }

  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/**
 * @return {Boolean} Whether the date exists and its year is within MIN_YEAR and MAX_YEAR
 */
export function isValidDate(year, month, day) {
  return (
    year >= MIN_YEAR &&
    year <= MAX_YEAR &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

/**
 * Days since 1970-01-01 (Howard Hinnant's days_from_civil).
 *
 * @return {Number}
 */
export function daysFromCivil(year, month, day) {
  let shifted = month <= 2 ? year - 1 : year;
  let era = floorDiv(shifted, 400);
  let yearOfEra = shifted - era * 400;
  let dayOfYear =
    truncDiv(153 * (month + (month > 2 ? -3 : 9)) + 2, 5) + day - 1;
  let dayOfEra =
    yearOfEra * 365 +
    truncDiv(yearOfEra, 4) -
    truncDiv(yearOfEra, 100) +
    dayOfYear;

  return era * 146097 + dayOfEra - 719468;
}

/**
 * The date a count of days since 1970-01-01 falls on (civil_from_days).
 *
 * @param {Number} days
 * @return {Number[]} [year, month, day]
 */
export function civilFromDays(days) {
  let shifted = days + 719468;
  let era = floorDiv(shifted, 146097);
  let dayOfEra = shifted - era * 146097;
  let yearOfEra = truncDiv(
    dayOfEra -
      truncDiv(dayOfEra, 1460) +
      truncDiv(dayOfEra, 36524) -
      truncDiv(dayOfEra, 146096),
    365,
  );
  let dayOfYear =
    dayOfEra -
    (365 * yearOfEra + truncDiv(yearOfEra, 4) - truncDiv(yearOfEra, 100));
  let monthIndex = truncDiv(5 * dayOfYear + 2, 153);
  let day = dayOfYear - truncDiv(153 * monthIndex + 2, 5) + 1;
  let month = monthIndex < 10 ? monthIndex + 3 : monthIndex - 9;

  return [yearOfEra + era * 400 + (month <= 2 ? 1 : 0), month, day];
}

/**
 * @param {Number} days Days since 1970-01-01
 * @return {Number} 1 Monday to 7 Sunday (1970-01-01 was a Thursday)
 */
export function weekday(days) {
  return floorMod(days + 3, 7) + 1;
}

/**
 * Fields read as UTC, to epoch milliseconds. Missing time fields are 0.
 *
 * @param {Object} fields
 * @return {Number}
 */
export function toEpochMs(fields) {
  let days = daysFromCivil(fields.year, fields.month, fields.day);
  let time =
    (((fields.hour ?? 0) * 60 + (fields.minute ?? 0)) * 60 +
      (fields.second ?? 0)) *
      1000 +
    (fields.millisecond ?? 0);

  return days * DAY_MS + time;
}

/**
 * Epoch milliseconds to UTC fields, with `weekday`.
 *
 * @param {Number} epochMs
 * @return {Object}
 */
export function fromEpochMs(epochMs) {
  let days = floorDiv(epochMs, DAY_MS);
  let time = epochMs - days * DAY_MS;
  let [year, month, day] = civilFromDays(days);

  return {
    year,
    month,
    day,
    hour: truncDiv(time, 3600000),
    minute: truncDiv(time, 60000) % 60,
    second: truncDiv(time, 1000) % 60,
    millisecond: time % 1000,
    weekday: weekday(days),
  };
}

/**
 * Add calendar months, keeping the day unless the month is shorter (31
 * January + 1 month is 28 or 29 February).
 *
 * @param {Object} fields
 * @param {Number} months May be negative
 * @return {Object} New fields
 */
export function addMonths(fields, months) {
  let index = fields.year * 12 + (fields.month - 1) + months;
  let year = floorDiv(index, 12);
  let month = index - year * 12 + 1;

  return {
    ...fields,
    year,
    month,
    day: Math.min(fields.day, daysInMonth(year, month)),
  };
}

/**
 * Add calendar days, keeping the time fields.
 *
 * @param {Object} fields
 * @param {Number} days May be negative
 * @return {Object} New fields
 */
export function addDays(fields, days) {
  let [year, month, day] = civilFromDays(
    daysFromCivil(fields.year, fields.month, fields.day) + days,
  );

  return { ...fields, year, month, day };
}
