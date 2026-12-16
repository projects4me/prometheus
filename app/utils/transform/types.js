/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { MAX_LENGTH, PATTERN } from 'prometheus/utils/transform/decimal';

/**
 * The language's values and types (Transform doc §3), as Gaia's `Decimal` and
 * `TransformTypes`. A value is null, a boolean, an integer within ±2^53, a
 * well-formed string, a Decimal, an array (list) or a plain object.
 * Gaia (PHP) cannot tell an empty list from an empty object, so either matches
 * both `list` and `object` here too.
 *
 * @class TransformTypes
 */

/**
 * The names a signature may use.
 *
 * @property TYPE_NAMES
 * @type {String[]}
 */
export const TYPE_NAMES = Object.freeze([
  'any',
  'string',
  'integer',
  'decimal',
  'number',
  'boolean',
  'null',
  'date',
  'datetime',
  'list',
  'object',
]);

/**
 * The largest integer both PHP and JavaScript hold exactly (2^53).
 *
 * @property MAX_INTEGER
 * @type {Number}
 */
export const MAX_INTEGER = 9007199254740992;

const VALUE_TYPES = {
  string: ['string'],
  integer: ['integer'],
  decimal: ['decimal'],
  number: ['integer', 'decimal'],
  boolean: ['boolean'],
  null: ['null'],
  date: ['string'],
  datetime: ['string'],
  list: ['list'],
  object: ['object'],
};

/**
 * An exact decimal value: its digits kept as a string with the scale they were
 * written in, never a binary float. It is written as JSON as `{"decimal": "12.50"}`.
 *
 * @class Decimal
 * @constructor
 * @param {String} digits A valid decimal string (see Decimal.isValid)
 */
export class Decimal {
  constructor(digits) {
    if (!Decimal.isValid(digits)) {
      throw new RangeError(`Not a decimal: ${digits}`);
    }

    /**
     * The digits as written, e.g. `12.50`.
     *
     * @property digits
     * @type {String}
     */
    this.digits = digits;
    Object.freeze(this);
  }

  /**
   * @method isValid
   * @static
   * @param {*} digits
   * @return {Boolean} Whether the value is a decimal string, e.g. `12.50` or `-3`
   */
  static isValid(digits) {
    return (
      typeof digits === 'string' &&
      digits.length <= MAX_LENGTH &&
      PATTERN.test(digits)
    );
  }

  /**
   * @method toJSON
   * @return {Object} `{ decimal: digits }`
   */
  toJSON() {
    return { decimal: this.digits };
  }
}

/**
 * @method isPlainObject
 * @param {*} value
 * @return {Boolean} Whether the value is a JSON object (not a list, a Decimal or a class instance)
 */
export function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  let proto = Object.getPrototypeOf(value);

  return proto === Object.prototype || proto === null;
}

/**
 * Sets an own, enumerable key, so a JSON key such as `__proto__` stays a key
 * instead of changing the object's prototype.
 *
 * @method setOwn
 * @param {Object} target
 * @param {String} key
 * @param {*} value
 * @return {Object} The target
 */
export function setOwn(target, key, value) {
  return Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

/**
 * @method isEmptyCollection
 * @param {*} value
 * @return {Boolean} Whether the value is an empty list or an empty object
 */
export function isEmptyCollection(value) {
  return (
    (Array.isArray(value) && value.length === 0) ||
    (isPlainObject(value) && Object.keys(value).length === 0)
  );
}

/**
 * @method isWellFormed
 * @param {String} value
 * @return {Boolean} Whether the string has no lone surrogate, so it is valid UTF-8 once encoded
 */
export function isWellFormed(value) {
  for (let index = 0; index < value.length; index++) {
    let unit = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      let next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        return false;
      }
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return false;
    }
  }

  return true;
}

/**
 * @method isValidType
 * @param {String} type
 * @return {Boolean} Whether the type is one name or a `|` union of names
 */
export function isValidType(type) {
  return (
    typeof type === 'string' &&
    type.split('|').every((name) => TYPE_NAMES.includes(name))
  );
}

/**
 * The value type of an evaluated value: null, boolean, integer, decimal,
 * string, list or object (`unknown` for anything else).
 *
 * @method typeOf
 * @param {*} value
 * @return {String}
 */
export function typeOf(value) {
  if (value === null) {
    return 'null';
  }
  if (typeof value === 'boolean') {
    return 'boolean';
  }
  if (Number.isInteger(value)) {
    return 'integer';
  }
  if (value instanceof Decimal) {
    return 'decimal';
  }
  if (typeof value === 'string') {
    return 'string';
  }
  if (Array.isArray(value)) {
    return 'list';
  }

  return isPlainObject(value) ? 'object' : 'unknown';
}

/**
 * Whether an evaluated value may be passed where a type is asked for. Null
 * passes every type check.
 *
 * @method matchesType
 * @param {*} value
 * @param {String} type
 * @return {Boolean}
 */
export function matchesType(value, type) {
  if (value === null) {
    return true;
  }
  let accepted = valueTypes(type);
  if (accepted === null) {
    return true;
  }
  if (isEmptyCollection(value)) {
    return accepted.includes('list') || accepted.includes('object');
  }

  return accepted.includes(typeOf(value));
}

/**
 * Whether a node whose type is known before evaluation could match a
 * parameter's type: some value type is in both.
 *
 * @method typesOverlap
 * @param {String} known
 * @param {String} type
 * @return {Boolean}
 */
export function typesOverlap(known, type) {
  let left = valueTypes(known);
  let right = valueTypes(type);
  if (left === null || right === null || left.includes('null')) {
    return true;
  }

  return left.some((name) => right.includes(name));
}

function valueTypes(type) {
  let accepted = [];
  for (let name of type.split('|')) {
    if (name === 'any') {
      return null;
    }
    for (let valueType of VALUE_TYPES[name] ?? []) {
      if (!accepted.includes(valueType)) {
        accepted.push(valueType);
      }
    }
  }

  return accepted;
}
