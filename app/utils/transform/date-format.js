/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import {
  daysFromCivil,
  isValidDate,
  weekday,
} from 'prometheus/utils/transform/calendar';
import { writeOffset } from 'prometheus/utils/transform/iso-date-time';

/**
 * A date pattern from a fixed subset of LDML tokens (Transform D-012), as
 * Gaia's `DateFormat`, used by formatDate and parseDate. Locale-free (no
 * `Intl` and no `toLocale*`), so PHP and JavaScript write and read the same
 * text:
 *
 * | Token | Field                | Written as            |
 * |-------|----------------------|-----------------------|
 * | yyyy  | year                 | 4 digits              |
 * | MM    | month                | 2 digits              |
 * | MMM   | month                | Jan ... Dec           |
 * | dd    | day                  | 2 digits              |
 * | EEE   | weekday              | Mon ... Sun           |
 * | HH    | hour (00-23)         | 2 digits              |
 * | mm    | minute               | 2 digits              |
 * | ss    | second               | 2 digits              |
 * | SSS   | millisecond          | 3 digits              |
 * | XXX   | offset               | `Z` or `±HH:MM`       |
 *
 * Any other run of ASCII letters (`yy`, `M`, `hh`, `a`, `T`) is refused; text
 * in single quotes is literal (`''` is one quote, inside quotes or out), and
 * every other character is literal. Parsing is strict: each token reads
 * exactly its width, names match case-sensitively, the whole text must be
 * read, the date must exist and a weekday must be the date's.
 *
 * `compile()` and `forParsing()` throw a `DateFormatError` for a bad pattern;
 * `parse()` throws a `DateTextError` for text that does not match it.
 *
 * @class DateFormat
 */

/**
 * Month abbreviations, January first.
 */
export const MONTHS = Object.freeze([
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]);

/**
 * Weekday abbreviations, Monday first (ISO weekday 1).
 */
export const WEEKDAYS = Object.freeze([
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
]);

// Each token's field
const TOKENS = Object.freeze({
  yyyy: 'year',
  MM: 'month',
  MMM: 'month',
  dd: 'day',
  EEE: 'weekday',
  HH: 'hour',
  mm: 'minute',
  ss: 'second',
  SSS: 'millisecond',
  XXX: 'offset',
});

// Each numeric token's width and largest value
const NUMBERS = Object.freeze({
  yyyy: [4, 9999],
  MM: [2, 12],
  dd: [2, 31],
  HH: [2, 23],
  mm: [2, 59],
  ss: [2, 59],
  SSS: [3, 999],
});

const LETTER = /^[A-Za-z]$/;
const DIGITS = /^[0-9]+$/;
const OFFSET = /^([+-])(\d{2}):(\d{2})/;

/**
 * A pattern that is not a date format: an unknown token, an unclosed quote,
 * or (for parsing) a missing or repeated field.
 *
 * @class DateFormatError
 */
export class DateFormatError extends Error {
  name = 'DateFormatError';
}

/**
 * Text that does not match its date format, or names a date that does not exist.
 *
 * @class DateTextError
 */
export class DateTextError extends Error {
  name = 'DateTextError';
}

function own(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

/**
 * @return {Array} [literal text, index after the closing quote]
 * @throws {DateFormatError} When the quote is not closed
 */
function quoted(pattern, start) {
  if (pattern.startsWith("''", start)) {
    return ["'", start + 2];
  }
  let literal = '';
  let index = start + 1;
  while (index < pattern.length) {
    if (pattern[index] === "'") {
      if (!pattern.startsWith("''", index)) {
        return [literal, index + 1];
      }
      literal += "'";
      index += 2;
      continue;
    }
    literal += pattern[index];
    index++;
  }
  throw new DateFormatError('A quote in the date format is not closed');
}

function readOffset(text, position) {
  if (text[position] === 'Z') {
    return ['offset', 0, position + 1];
  }
  let match = OFFSET.exec(text.slice(position, position + 6));
  if (match === null || Number(match[2]) > 23 || Number(match[3]) > 59) {
    throw new DateTextError(
      `Expected an offset (Z or ±HH:MM) at character ${position + 1}`,
    );
  }
  let seconds = (Number(match[2]) * 60 + Number(match[3])) * 60;

  return ['offset', match[1] === '-' ? -seconds : seconds, position + 6];
}

/**
 * @return {Array} [field, value, next position]
 * @throws {DateTextError}
 */
function readToken(token, text, position) {
  let field = TOKENS[token];
  if (token === 'MMM' || token === 'EEE') {
    let names = token === 'MMM' ? MONTHS : WEEKDAYS;
    let index = names.indexOf(text.slice(position, position + 3));
    if (index === -1) {
      throw new DateTextError(
        `Expected a ${field} name at character ${position + 1}`,
      );
    }

    return [field, index + 1, position + 3];
  }
  if (token === 'XXX') {
    return readOffset(text, position);
  }
  let [width, max] = NUMBERS[token];
  let digits = text.slice(position, position + width);
  if (digits.length !== width || !DIGITS.test(digits) || Number(digits) > max) {
    throw new DateTextError(
      `Expected the ${field} (${token}) at character ${position + 1}`,
    );
  }

  return [field, Number(digits), position + width];
}

export default class DateFormat {
  /**
   * @property parts
   * @type {Array[]} `[kind, text]`, kind `token` or `literal`
   */
  parts;

  constructor(parts) {
    this.parts = Object.freeze(parts);
  }

  /**
   * @method compile
   * @static
   * @param {String} pattern
   * @return {DateFormat}
   * @throws {DateFormatError} When the pattern has an unknown token or an unclosed quote
   */
  static compile(pattern) {
    let parts = [];
    let index = 0;
    while (index < pattern.length) {
      let char = pattern[index];
      if (LETTER.test(char)) {
        let end = index;
        while (pattern[end] === char) {
          end++;
        }
        let token = pattern.slice(index, end);
        if (!own(TOKENS, token)) {
          throw new DateFormatError(`"${token}" is not a date format token`);
        }
        parts.push(['token', token]);
        index = end;
      } else if (char === "'") {
        let literal;
        [literal, index] = quoted(pattern, index);
        parts.push(['literal', literal]);
      } else {
        parts.push(['literal', char]);
        index++;
      }
    }

    return new DateFormat(parts);
  }

  /**
   * A pattern parseDate can read: it names the year, the month and the day,
   * and no field twice.
   *
   * @method forParsing
   * @static
   * @param {String} pattern
   * @return {DateFormat}
   * @throws {DateFormatError}
   */
  static forParsing(pattern) {
    let format = DateFormat.compile(pattern);
    let fields = new Set();
    for (let [kind, text] of format.parts) {
      if (kind !== 'token') {
        continue;
      }
      let field = TOKENS[text];
      if (fields.has(field)) {
        throw new DateFormatError(`A parse format names the ${field} twice`);
      }
      fields.add(field);
    }
    if (!fields.has('year') || !fields.has('month') || !fields.has('day')) {
      throw new DateFormatError(
        'A parse format needs the year (yyyy), month (MM or MMM) and day (dd)',
      );
    }

    return format;
  }

  /**
   * @method format
   * @param {Object} fields Local fields with `weekday`
   * @param {Number} offset Their offset from UTC in seconds
   * @return {String}
   */
  format(fields, offset) {
    let out = '';
    for (let [kind, text] of this.parts) {
      if (kind === 'literal') {
        out += text;
      } else if (text === 'MMM') {
        out += MONTHS[fields.month - 1];
      } else if (text === 'EEE') {
        out += WEEKDAYS[fields.weekday - 1];
      } else if (text === 'XXX') {
        out += writeOffset(offset);
      } else {
        out += String(fields[TOKENS[text]]).padStart(NUMBERS[text][0], '0');
      }
    }

    return out;
  }

  /**
   * Read text written in this pattern.
   *
   * @method parse
   * @param {String} text
   * @return {Object} Fields year, month, day, hour, minute, second, millisecond
   *   (time fields default to 0) and `offset`: seconds from UTC, or null when
   *   the pattern has no XXX
   * @throws {DateTextError} When the text does not match the pattern or names a date that does not exist
   */
  parse(text) {
    let fields = {
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
      offset: null,
    };
    let position = 0;
    for (let [kind, part] of this.parts) {
      if (kind === 'literal') {
        if (!text.startsWith(part, position)) {
          throw new DateTextError(
            `Expected "${part}" at character ${position + 1}`,
          );
        }
        position += part.length;
      } else {
        let field, value;
        [field, value, position] = readToken(part, text, position);
        fields[field] = value;
      }
    }
    if (position !== text.length) {
      throw new DateTextError(`Unexpected text at character ${position + 1}`);
    }
    if (!isValidDate(fields.year, fields.month, fields.day)) {
      throw new DateTextError('The date does not exist');
    }
    let day = weekday(daysFromCivil(fields.year, fields.month, fields.day));
    if (fields.weekday !== undefined && fields.weekday !== day) {
      throw new DateTextError("The weekday is not the date's");
    }
    delete fields.weekday;

    return fields;
  }
}
