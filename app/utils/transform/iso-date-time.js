/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import {
  MAX_YEAR,
  MIN_YEAR,
  fromEpochMs,
  isValidDate,
  toEpochMs,
  truncDiv,
} from 'prometheus/utils/transform/calendar';

/**
 * The ISO 8601 text of the language's date values (Transform doc §3,
 * Transform D-011), as Gaia's `IsoDateTime`: read strictly, written in one
 * canonical form.
 *
 * - a date is `YYYY-MM-DD`;
 * - a datetime is `YYYY-MM-DDTHH:mm:ss`, an optional fraction of 1 to 9
 *   digits (kept to the millisecond, the rest dropped) and `Z` or `±HH:MM`;
 *   it is written in UTC as `YYYY-MM-DDTHH:mm:ss.SSSZ`;
 * - a duration is `P[nY][nM][nW][nD][T[nH][nM][nS]]` with whole numbers, at
 *   least one part, and an optional leading `-` that negates every part.
 *
 * Years are 0001 to 9999. Never `Date.parse`: it reads local time for text
 * without an offset.
 *
 * @class IsoDateTime
 */

/**
 * The duration part names, in the order the text writes them.
 */
export const DURATION_PARTS = Object.freeze([
  'years',
  'months',
  'weeks',
  'days',
  'hours',
  'minutes',
  'seconds',
]);

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(?:Z|([+-])(\d{2}):(\d{2}))$/;
const DURATION =
  /^(-)?P(?:(\d{1,6})Y)?(?:(\d{1,6})M)?(?:(\d{1,6})W)?(?:(\d{1,7})D)?(?:T(?:(\d{1,8})H)?(?:(\d{1,10})M)?(?:(\d{1,12})S)?)?$/;

function pad(value, width) {
  return String(value).padStart(width, '0');
}

/**
 * @param {String} text
 * @return {Object|null} The date's fields (year, month, day), or null when the text is not an ISO date
 */
export function readDate(text) {
  let match = DATE.exec(text);
  if (match === null) {
    return null;
  }
  let [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ];

  return isValidDate(year, month, day) ? { year, month, day } : null;
}

/**
 * @param {String} text
 * @return {Number|null} The datetime's epoch milliseconds, or null when the text is not an ISO datetime with an offset
 */
export function readDateTime(text) {
  let match = DATE_TIME.exec(text);
  if (match === null) {
    return null;
  }
  let date = readDate(text.slice(0, 10));
  let [hour, minute, second] = [
    Number(match[4]),
    Number(match[5]),
    Number(match[6]),
  ];
  let offsetHours = Number(match[9] ?? 0);
  let offsetMinutes = Number(match[10] ?? 0);
  if (
    date === null ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    offsetHours > 23 ||
    offsetMinutes > 59
  ) {
    return null;
  }
  let millisecond = Number((match[7] ?? '').padEnd(3, '0').slice(0, 3));
  let offset =
    (offsetHours * 60 + offsetMinutes) * 60000 * (match[8] === '-' ? -1 : 1);

  return toEpochMs({ ...date, hour, minute, second, millisecond }) - offset;
}

/**
 * @param {Object} fields year, month, day
 * @return {String|null} `YYYY-MM-DD`, or null when the year is outside 0001 to 9999
 */
export function writeDate(fields) {
  if (fields.year < MIN_YEAR || fields.year > MAX_YEAR) {
    return null;
  }

  return `${pad(fields.year, 4)}-${pad(fields.month, 2)}-${pad(fields.day, 2)}`;
}

/**
 * @param {Number} offset Seconds from UTC
 * @return {String} `Z` for zero, otherwise `±HH:MM` (the offset is whole minutes)
 */
export function writeOffset(offset) {
  if (truncDiv(offset, 60) === 0) {
    return 'Z';
  }
  let minutes = truncDiv(Math.abs(offset), 60);

  return `${offset < 0 ? '-' : '+'}${pad(truncDiv(minutes, 60), 2)}:${pad(minutes % 60, 2)}`;
}

/**
 * @param {Object} fields Local fields
 * @param {Number} offset Their offset from UTC in seconds
 * @return {String|null} `YYYY-MM-DDTHH:mm:ss.SSS` and `Z` or `±HH:MM`, or null when the year is out of range
 */
export function writeLocal(fields, offset) {
  let date = writeDate(fields);
  if (date === null) {
    return null;
  }

  return `${date}T${pad(fields.hour, 2)}:${pad(fields.minute, 2)}:${pad(fields.second, 2)}.${pad(fields.millisecond, 3)}${writeOffset(offset)}`;
}

/**
 * @param {Number} epochMs
 * @return {String|null} `YYYY-MM-DDTHH:mm:ss.SSSZ`, or null when the year is outside 0001 to 9999
 */
export function writeDateTime(epochMs) {
  return writeLocal(fromEpochMs(epochMs), 0);
}

/**
 * @param {String} text
 * @return {Object|null} Every DURATION_PARTS name to its signed value, or null when the text is not an ISO duration
 */
export function readDuration(text) {
  let match = DURATION.exec(text);
  if (match === null || text.endsWith('T') || !/\d/.test(text)) {
    return null;
  }
  let sign = match[1] === '-' ? -1 : 1;
  let parts = {};
  DURATION_PARTS.forEach((name, index) => {
    // `0 * -1` is -0; `|| 0` keeps a zero part a plain zero
    parts[name] = sign * Number(match[index + 2] ?? 0) || 0;
  });

  return parts;
}
