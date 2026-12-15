/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { ERROR_CODES, TransformError } from 'prometheus/utils/transform/errors';
import {
  Decimal,
  MAX_INTEGER,
  isPlainObject,
  isWellFormed,
  setOwn,
} from 'prometheus/utils/transform/types';

const INDEX = /^(0|[1-9][0-9]*)$/;

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

function isDecimalObject(value) {
  return (
    isPlainObject(value) &&
    Object.keys(value).length === 1 &&
    Decimal.isValid(value.decimal)
  );
}

/**
 * The digits of a float without an exponent (1e-7 becomes 0.0000001), from
 * its shortest round-trip form, as Gaia's `ContextValue::plainDigits`.
 */
function plainDigits(value) {
  let parts = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/.exec(String(value));
  if (!parts) {
    return String(value);
  }
  let [, sign, whole, fraction = '', exponent = '0'] = parts;
  let digits = whole + fraction;
  let point = whole.length + Number(exponent);
  let plain;
  if (point <= 0) {
    plain = `0.${'0'.repeat(-point)}${digits}`;
  } else if (point >= digits.length) {
    plain = digits + '0'.repeat(point - digits.length);
  } else {
    plain = `${digits.slice(0, point)}.${digits.slice(point)}`;
  }
  plain = plain.replace(/^0+/, '');
  plain = plain === '' || plain[0] === '.' ? `0${plain}` : plain;
  if (plain.includes('.')) {
    plain = plain.replace(/0+$/, '').replace(/\.$/, '');
  }

  return sign + plain;
}

// 2^63: json_decode gives an int below it and a float from it
const PHP_INT_LIMIT = 2 ** 63;

function number(value, path) {
  // Past PHP's int range json_decode gives a float, which Gaia reads as a decimal
  if (Number.isInteger(value) && Math.abs(value) < PHP_INT_LIMIT) {
    if (Math.abs(value) > MAX_INTEGER) {
      throw new TransformError(
        ERROR_CODES.TYPE_MISMATCH,
        path,
        'An integer must be within ±2^53',
      );
    }

    return value === 0 ? 0 : value;
  }
  if (!Number.isFinite(value)) {
    throw new TransformError(
      ERROR_CODES.TYPE_MISMATCH,
      path,
      'The number is not finite',
    );
  }
  let digits = plainDigits(value);
  if (!Decimal.isValid(digits)) {
    throw new TransformError(
      ERROR_CODES.TYPE_MISMATCH,
      path,
      'The number cannot be held exactly',
    );
  }

  return new Decimal(digits);
}

/**
 * A context value as a language value (Transform doc §3; Transform D-006), as
 * Gaia's `ContextValue::normalise`: `{"decimal": "12.50"}` is a decimal, a
 * whole number an integer, any other number the decimal of its shortest form,
 * and no list in it may pass the list length limit. The context is not changed.
 *
 * @method normaliseValue
 * @param {*} value
 * @param {String} path The field node's path, for errors
 * @param {Object} limits
 * @return {*}
 * @throws {TransformError}
 */
export function normaliseValue(value, path, limits) {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'number') {
    return number(value, path);
  }
  if (typeof value === 'string') {
    if (!isWellFormed(value)) {
      throw new TransformError(
        ERROR_CODES.TYPE_MISMATCH,
        path,
        'The field is not valid UTF-8',
      );
    }

    return value;
  }
  if (typeof value === 'boolean' || value instanceof Decimal) {
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length > limits.maxListLength) {
      throw new TransformError(
        ERROR_CODES.LIMIT_EXCEEDED,
        path,
        `The list has more than ${limits.maxListLength} items`,
      );
    }

    return value.map((item) => normaliseValue(item, path, limits));
  }
  if (!isPlainObject(value)) {
    throw new TransformError(
      ERROR_CODES.TYPE_MISMATCH,
      path,
      'The field is not a JSON value',
    );
  }
  if (isDecimalObject(value)) {
    return new Decimal(value.decimal);
  }
  let normalised = {};
  for (let key of Object.keys(value)) {
    setOwn(normalised, key, normaliseValue(value[key], path, limits));
  }

  return normalised;
}

/**
 * Read a field from the input context (Transform doc §2.1), as Gaia's
 * `ContextValue::read`: a missing field is null, and a list item is reached by
 * its index (`items.0`).
 *
 * @method readField
 * @param {Object} context
 * @param {String[]} segments The field path's names
 * @param {String} path The field node's path, for errors
 * @param {Object} limits
 * @return {*}
 * @throws {TransformError}
 */
export function readField(context, segments, path, limits) {
  let value = context;
  for (let segment of segments) {
    if (Array.isArray(value)) {
      value = INDEX.test(segment) ? value[Number(segment)] : null;
    } else if (isPlainObject(value) && !isDecimalObject(value)) {
      value = hasOwn(value, segment) ? value[segment] : null;
    } else {
      return null;
    }
  }

  return normaliseValue(value, path, limits);
}
