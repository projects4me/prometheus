/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { toEpochMs } from 'prometheus/utils/transform/calendar';
import DateFormat, {
  DateFormatError,
  DateTextError,
} from 'prometheus/utils/transform/date-format';
import * as dateMath from 'prometheus/utils/transform/date-math';
import FunctionDefinition, {
  NULL_PROPAGATE,
} from 'prometheus/utils/transform/function-definition';
import {
  readDate,
  readDateTime,
  readDuration,
  writeDate as writeIsoDate,
  writeDateTime as writeIsoDateTime,
  writeLocal,
} from 'prometheus/utils/transform/iso-date-time';
import TimeZoneRules from 'prometheus/utils/transform/time-zone-rules';

/**
 * The Date and time group (Transform doc §3, §4; Transform D-011, D-012), as
 * Gaia's `DateFunctions`: parseDate, formatDate, addDuration, diff, startOf,
 * endOf and toTimezone. It reads the arguments, hands the arithmetic to
 * `date-math.js` and turns failures into errors at the argument at fault.
 *
 * Every function takes the IANA timezone as an argument; nothing reads the
 * browser's zone or clock, and all arithmetic is on UTC epoch milliseconds.
 * A datetime is read with its offset and written in UTC
 * (`YYYY-MM-DDTHH:mm:ss.SSSZ`), except by toTimezone. A date stands for the
 * first instant of that day in the given timezone wherever an instant is
 * needed; addDuration, startOf and endOf return a date for a date. Every
 * function gives null for a null argument.
 *
 * Error codes: `invalid_date` (not an ISO date or datetime, text that does
 * not match its format, a local time in a DST gap, a result outside the
 * years 0001 to 9999), `invalid_format`, `invalid_timezone`,
 * `invalid_duration` and `invalid_unit`.
 *
 * @class DateFunctions
 */

const INVALID_DATE = 'invalid_date';
const INVALID_FORMAT = 'invalid_format';
const INVALID_TIMEZONE = 'invalid_timezone';
const INVALID_DURATION = 'invalid_duration';
const INVALID_UNIT = 'invalid_unit';

function outOfRange(call) {
  return call.error(
    INVALID_DATE,
    'The result is outside the years 0001 to 9999',
  );
}

function writeDate(call, fields) {
  let text = writeIsoDate(fields);
  if (text === null) {
    throw outOfRange(call);
  }

  return text;
}

function writeDateTime(call, instant) {
  let text = writeIsoDateTime(instant);
  if (text === null) {
    throw outOfRange(call);
  }

  return text;
}

/**
 * Local fields to be written, refused when their year is outside 0001 to 9999.
 */
function localInRange(call, fields) {
  if (writeIsoDate(fields) === null) {
    throw outOfRange(call);
  }

  return fields;
}

function zoneOf(call, index) {
  let name = call.value(index);
  let zone = TimeZoneRules.named(name);
  if (zone === null) {
    throw call.error(
      INVALID_TIMEZONE,
      `"${name}" is not an IANA timezone`,
      index,
    );
  }

  return zone;
}

function formatOf(call, index, forParsing) {
  let pattern = call.value(index);
  try {
    return forParsing
      ? DateFormat.forParsing(pattern)
      : DateFormat.compile(pattern);
  } catch (error) {
    if (!(error instanceof DateFormatError)) {
      throw error;
    }
    throw call.error(INVALID_FORMAT, error.message, index);
  }
}

function unitOf(call, index, units) {
  let unit = call.value(index);
  if (!units.includes(unit)) {
    throw call.error(
      INVALID_UNIT,
      `"${unit}" is not one of ${units.join(', ')}`,
      index,
    );
  }

  return unit;
}

/**
 * The instant of a date or datetime argument; a date is its first instant in the timezone.
 */
function instantOf(call, index, zone) {
  let text = call.value(index);
  let date = readDate(text);
  let instant = date === null ? readDateTime(text) : zone.instant(date);
  if (instant === null) {
    throw call.error(
      INVALID_DATE,
      `"${text}" is not an ISO date or a datetime with an offset`,
      index,
    );
  }

  return instant;
}

/**
 * parseDate(text, format, timezone): the datetime the text names. Local text
 * is read in the timezone unless the format has XXX; a local time in a DST
 * gap is an error, one in an overlap is the earlier instant.
 */
function parseDate(call) {
  let format = formatOf(call, 1, true);
  let zone = zoneOf(call, 2);
  let text = call.value(0);
  let fields;
  try {
    fields = format.parse(text);
  } catch (error) {
    if (!(error instanceof DateTextError)) {
      throw error;
    }
    throw call.error(
      INVALID_DATE,
      `"${text}" does not match the format: ${error.message}`,
      0,
    );
  }
  let { offset, ...local } = fields;
  let instant =
    offset === null
      ? zone.instant(local, true)
      : toEpochMs(local) - offset * 1000;
  if (instant === null) {
    throw call.error(
      INVALID_DATE,
      `"${text}" does not exist in ${zone.name} (a DST gap)`,
      0,
    );
  }

  return writeDateTime(call, instant);
}

/**
 * formatDate(value, format, timezone): the value's local time in the timezone, written in the format.
 */
function formatDate(call) {
  let format = formatOf(call, 1, false);
  let zone = zoneOf(call, 2);
  let instant = instantOf(call, 0, zone);
  let local = localInRange(call, zone.local(instant));

  return format.format(local, zone.offsetAt(instant));
}

/**
 * addDuration(value, duration, timezone): see date-math `add`. A date takes
 * only years, months, weeks and days, and gives a date.
 */
function addDuration(call) {
  let parts = readDuration(call.value(1));
  if (parts === null) {
    throw call.error(
      INVALID_DURATION,
      `"${call.value(1)}" is not an ISO 8601 duration`,
      1,
    );
  }
  let zone = zoneOf(call, 2);
  let date = readDate(call.value(0));
  if (date !== null) {
    if (parts.hours !== 0 || parts.minutes !== 0 || parts.seconds !== 0) {
      throw call.error(
        INVALID_DURATION,
        'A date has no time of day to add hours, minutes or seconds to',
        1,
      );
    }

    return writeDate(call, dateMath.addCalendar(date, parts));
  }

  return writeDateTime(
    call,
    dateMath.add(instantOf(call, 0, zone), parts, zone),
  );
}

/**
 * diff(start, end, unit, timezone): the whole units from start to end (see date-math `diff`).
 */
function diff(call) {
  let unit = unitOf(call, 2, dateMath.DIFF_UNITS);
  let zone = zoneOf(call, 3);

  return dateMath.diff(
    instantOf(call, 0, zone),
    instantOf(call, 1, zone),
    unit,
    zone,
  );
}

/**
 * startOf or endOf: the first instant (or last millisecond) of the value's
 * year, month, ISO week (from Monday), day, hour, minute or second in the
 * timezone; for a date, the first (or last) day of its year, month or week.
 */
function round(end) {
  return function (call) {
    let unit = unitOf(call, 1, dateMath.ROUND_UNITS);
    let zone = zoneOf(call, 2);
    let date = readDate(call.value(0));
    if (date === null) {
      return writeDateTime(
        call,
        dateMath.roundInstant(instantOf(call, 0, zone), unit, zone, end),
      );
    }
    if (!dateMath.DATE_UNITS.includes(unit)) {
      throw call.error(INVALID_UNIT, `A date has no ${unit} to round to`, 1);
    }

    return writeDate(call, dateMath.roundDate(date, unit, end));
  };
}

/**
 * toTimezone(datetime, timezone): the same instant written with the
 * timezone's local time and offset, e.g. `2026-07-01T14:00:00.000+02:00`.
 */
function toTimezone(call) {
  let zone = zoneOf(call, 1);
  let instant = readDateTime(call.value(0));
  if (instant === null) {
    throw call.error(
      INVALID_DATE,
      `"${call.value(0)}" is not an ISO datetime with an offset`,
      0,
    );
  }
  let local = localInRange(call, zone.local(instant));

  return writeLocal(local, zone.offsetAt(instant));
}

function define(name, params, returns, weight, implementation) {
  return new FunctionDefinition({
    name,
    params,
    returns,
    nullBehaviour: NULL_PROPAGATE,
    weight,
    implementation,
  });
}

const DATE = 'date|datetime';

export default Object.freeze({
  name: 'dates',
  definitions: Object.freeze([
    define(
      'parseDate',
      ['string', 'string', 'string'],
      'datetime',
      2,
      parseDate,
    ),
    define('formatDate', [DATE, 'string', 'string'], 'string', 2, formatDate),
    define('addDuration', [DATE, 'string', 'string'], DATE, 2, addDuration),
    define('diff', [DATE, DATE, 'string', 'string'], 'integer', 3, diff),
    define('startOf', [DATE, 'string', 'string'], DATE, 2, round(false)),
    define('endOf', [DATE, 'string', 'string'], DATE, 2, round(true)),
    define('toTimezone', ['datetime', 'string'], 'datetime', 1, toTimezone),
  ]),
});
