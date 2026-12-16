/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { compare as compareDecimals } from 'prometheus/utils/transform/decimal';
import { ERROR_CODES } from 'prometheus/utils/transform/errors';
import FunctionDefinition, {
  NULL_HANDLE,
  NULL_PROPAGATE,
} from 'prometheus/utils/transform/function-definition';
import { Decimal, typeOf } from 'prometheus/utils/transform/types';

/**
 * The Compare group (Transform doc §4), as Gaia's `CompareFunctions`: eq, ne,
 * lt, le, gt, ge, in, between.
 * Values compare within one type: string, number (an integer or a decimal,
 * compared by value: `1` equals `1.00`), boolean, date
 * (`YYYY-MM-DD`) and datetime (`YYYY-MM-DDTHH:MM[:SS[.fraction]]` with `Z` or
 * an offset, compared as an instant in UTC). A string of one of those shapes
 * is that type; any other string is a plain string, compared by code point
 * (the order of its UTF-8 bytes, as PHP's strcmp). Comparing two different
 * types, or a list or an object, is a type_mismatch. Null equals
 * only null: `eq`, `ne` and `in` handle it, the others give null.
 *
 * @class CompareFunctions
 */
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const DATETIME =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/;

function sign(left, right) {
  if (left < right) {
    return -1;
  }

  return left > right ? 1 : 0;
}

/**
 * Compare two strings by code point, which is the order of their UTF-8 bytes.
 */
export function compareCodePoints(left, right) {
  let leftPoints = Array.from(left, (character) => character.codePointAt(0));
  let rightPoints = Array.from(right, (character) => character.codePointAt(0));
  let length = Math.min(leftPoints.length, rightPoints.length);
  for (let index = 0; index < length; index++) {
    if (leftPoints[index] !== rightPoints[index]) {
      return sign(leftPoints[index], rightPoints[index]);
    }
  }

  return sign(leftPoints.length, rightPoints.length);
}

/**
 * PHP's checkdate: a month 1-12, a day within it and a year 1-32767.
 */
function isCalendarDate(year, month, day) {
  if (year < 1 || year > 32767 || month < 1 || month > 12 || day < 1) {
    return false;
  }
  let date = new Date(0);
  date.setUTCFullYear(year, month, 0);

  return day <= date.getUTCDate();
}

/**
 * Seconds since the epoch and nanoseconds, as Gaia computes them with gmmktime
 * (which reads a year 0-69 as 2000-2069 and 70-100 as 1970-2000).
 */
function instant(call, value, parts) {
  let [year, month, day, hour, minute, second] = parts
    .slice(1, 7)
    .map((part) => Number(part ?? 0));
  let zone = parts[8];
  let zoneHours = zone === 'Z' ? 0 : Number(zone.slice(1, 3));
  let zoneMinutes = zone === 'Z' ? 0 : Number(zone.slice(4, 6));
  let valid =
    isCalendarDate(year, month, day) &&
    hour <= 23 &&
    minute <= 59 &&
    second <= 59;
  if (!valid || zoneHours > 23 || zoneMinutes > 59) {
    throw call.error(
      ERROR_CODES.TYPE_MISMATCH,
      `"${value}" is not a valid datetime`,
    );
  }
  if (year <= 69) {
    year += 2000;
  } else if (year <= 100) {
    year += 1900;
  }
  let date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  let offset = zoneHours * 3600 + zoneMinutes * 60;
  let seconds = date.getTime() / 1000 - (zone[0] === '-' ? -1 : 1) * offset;

  return [seconds, Number((parts[7] ?? '').padEnd(9, '0'))];
}

/**
 * The comparison type of a value and a key that orders values of it.
 */
function classify(call, value) {
  if (typeof value === 'boolean') {
    return ['boolean', value ? 1 : 0];
  }
  if (Number.isInteger(value)) {
    return ['number', String(value)];
  }
  if (value instanceof Decimal) {
    return ['number', value.digits];
  }
  if (typeof value !== 'string') {
    throw call.error(
      ERROR_CODES.TYPE_MISMATCH,
      `A ${typeOf(value)} cannot be compared here`,
    );
  }
  let parts = DATE.exec(value);
  if (parts) {
    if (!isCalendarDate(Number(parts[1]), Number(parts[2]), Number(parts[3]))) {
      throw call.error(
        ERROR_CODES.TYPE_MISMATCH,
        `"${value}" is not a calendar date`,
      );
    }

    return ['date', value];
  }
  parts = DATETIME.exec(value);
  if (parts) {
    return ['datetime', instant(call, value, parts)];
  }

  return ['string', value];
}

function order(call, left, right) {
  let [leftType, leftKey] = classify(call, left);
  let [rightType, rightKey] = classify(call, right);
  if (leftType !== rightType) {
    throw call.error(
      ERROR_CODES.TYPE_MISMATCH,
      `Cannot compare ${leftType} with ${rightType}`,
    );
  }
  if (leftType === 'string') {
    return compareCodePoints(leftKey, rightKey);
  }
  if (leftType === 'number') {
    return compareDecimals(leftKey, rightKey);
  }
  if (leftType === 'datetime') {
    return sign(leftKey[0], rightKey[0]) || sign(leftKey[1], rightKey[1]);
  }

  return sign(leftKey, rightKey);
}

function equals(call, left, right) {
  if (left === null || right === null) {
    return left === right;
  }

  return order(call, left, right) === 0;
}

function contains(call) {
  let list = call.value(1);
  if (list === null) {
    return null;
  }
  let value = call.value(0);
  let found = false;
  for (let item of Array.isArray(list) ? list : Object.values(list)) {
    // Every item is checked, so the result does not depend on the item order
    if (equals(call, value, item)) {
      found = true;
    }
  }

  return found;
}

const ORDERINGS = {
  lt: (result) => result < 0,
  le: (result) => result <= 0,
  gt: (result) => result > 0,
  ge: (result) => result >= 0,
};

export default Object.freeze({
  name: 'compare',
  definitions: Object.freeze([
    new FunctionDefinition({
      name: 'eq',
      params: ['any', 'any'],
      returns: 'boolean',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: (call) => equals(call, call.value(0), call.value(1)),
    }),
    new FunctionDefinition({
      name: 'ne',
      params: ['any', 'any'],
      returns: 'boolean',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: (call) => !equals(call, call.value(0), call.value(1)),
    }),
    ...Object.entries(ORDERINGS).map(
      ([name, test]) =>
        new FunctionDefinition({
          name,
          params: ['any', 'any'],
          returns: 'boolean',
          nullBehaviour: NULL_PROPAGATE,
          weight: 1,
          implementation: (call) =>
            test(order(call, call.value(0), call.value(1))),
        }),
    ),
    new FunctionDefinition({
      name: 'in',
      params: ['any', 'list'],
      returns: 'boolean',
      nullBehaviour: NULL_HANDLE,
      weight: 2,
      implementation: contains,
    }),
    new FunctionDefinition({
      name: 'between',
      params: ['any', 'any', 'any'],
      returns: 'boolean',
      nullBehaviour: NULL_PROPAGATE,
      weight: 1,
      implementation: (call) =>
        order(call, call.value(0), call.value(1)) >= 0 &&
        order(call, call.value(0), call.value(2)) <= 0,
    }),
  ]),
});
