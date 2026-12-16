/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import {
  DAY_MS,
  floorDiv,
  fromEpochMs,
  toEpochMs,
  truncDiv,
} from 'prometheus/utils/transform/calendar';
import TIME_ZONE_NAMES from 'prometheus/utils/transform/time-zone-names';

/**
 * One IANA timezone's offsets (Transform D-011), as Gaia's `TimeZoneRules`:
 * the local wall-clock fields of an instant, and the instant of local
 * fields. Only the zone's UTC offset at an instant comes from the browser's
 * tz database, through `Intl.DateTimeFormat` with the zone named; the rest
 * is the same integer arithmetic as Gaia's. The browser's own timezone is
 * never read.
 *
 * Local fields that do not exist (a DST gap) or exist twice (a DST overlap)
 * resolve like Temporal's `compatible`: a gap moves forward by its length, an
 * overlap takes the earlier instant. `instant(fields, true)` refuses a gap
 * instead.
 *
 * @class TimeZoneRules
 */

// The instants a Date can hold; offsets beyond are read at the edge
const DATE_LIMIT_MS = 8.64e15;

// Gregorian calendar, Latin digits, 24-hour clock, era for the years before 0001
const FORMAT_OPTIONS = Object.freeze({
  calendar: 'gregory',
  numberingSystem: 'latn',
  hourCycle: 'h23',
  era: 'short',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

const formatters = new Map();

/**
 * The cached formatter for a zone, or null when Intl does not know it.
 */
function formatterFor(name) {
  if (!formatters.has(name)) {
    let formatter = null;
    try {
      formatter = new Intl.DateTimeFormat('en-US', {
        ...FORMAT_OPTIONS,
        timeZone: name,
      });
    } catch (error) {
      if (!(error instanceof RangeError)) {
        throw error;
      }
    }
    formatters.set(name, formatter);
  }

  return formatters.get(name);
}

/**
 * The wall-clock fields a formatter writes for a Date.
 */
function wallClock(formatter, date) {
  let parts = {};
  for (let { type, value } of formatter.formatToParts(date)) {
    parts[type] = value;
  }
  let year = Number(parts.year);

  return {
    year: parts.era === 'BC' || parts.era === 'B' ? 1 - year : year,
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

export default class TimeZoneRules {
  /**
   * @property name
   * @type {String}
   */
  name;

  /**
   * @property formatter
   * @type {Intl.DateTimeFormat} Writes an instant's wall clock in the zone
   */
  formatter;

  constructor(name, formatter) {
    this.name = name;
    this.formatter = formatter;
  }

  /**
   * The name must be spelled exactly as in the tz database, as in Gaia:
   * Intl ignores case and canonicalises aliases, so `etc/utc` or
   * `us/Pacific` are refused by the name list before Intl is asked. The
   * list holds only `UTC` and Area/Location names, so offsets and
   * abbreviations are refused too, and the formatter cache stays bounded.
   *
   * @method named
   * @static
   * @param {String} name An IANA name such as `Europe/Berlin`, or `UTC`
   * @return {TimeZoneRules|null} Null when the name is not an IANA zone
   */
  static named(name) {
    if (!TIME_ZONE_NAMES.has(name)) {
      return null;
    }
    let formatter = formatterFor(name);
    if (formatter === null) {
      return null;
    }

    return new TimeZoneRules(name, formatter);
  }

  /**
   * The zone's offset from UTC in seconds at the instant, truncated to whole
   * minutes (historical local mean times such as Berlin's +00:53:28 have
   * seconds an ISO offset cannot write; dropping them everywhere keeps the
   * written offset and the local time naming the same instant).
   *
   * Read as the zone's wall clock minus UTC's wall clock, both written by
   * Intl in the same calendar, so the difference holds even where an
   * engine's calendar strays from the proleptic Gregorian one.
   *
   * @method offsetAt
   * @param {Number} epochMs
   * @return {Number}
   */
  offsetAt(epochMs) {
    let seconds = floorDiv(epochMs, 1000) * 1000;
    let date = new Date(
      Math.min(Math.max(seconds, -DATE_LIMIT_MS), DATE_LIMIT_MS),
    );
    let local = toEpochMs(wallClock(this.formatter, date));
    let utc = toEpochMs(wallClock(formatterFor('UTC'), date));

    return truncDiv(truncDiv(local - utc, 1000), 60) * 60;
  }

  /**
   * @method local
   * @param {Number} epochMs
   * @return {Object} The local fields of the instant, with `weekday`
   */
  local(epochMs) {
    return fromEpochMs(epochMs + this.offsetAt(epochMs) * 1000);
  }

  /**
   * The instant of local fields.
   *
   * @method instant
   * @param {Object} fields Local fields; missing time fields are 0
   * @param {Boolean} [refuseGaps] Return null for local fields in a DST gap instead of moving forward
   * @return {Number|null} Epoch milliseconds
   */
  instant(fields, refuseGaps = false) {
    let wall = toEpochMs(fields);
    let before = wall - this.offsetAt(wall - DAY_MS) * 1000;
    let after = wall - this.offsetAt(wall + DAY_MS) * 1000;
    let valid = [before, after].filter(
      (candidate) => this.offsetAt(candidate) * 1000 === wall - candidate,
    );
    if (valid.length > 0) {
      return Math.min(...valid);
    }

    return refuseGaps ? null : before;
  }
}
