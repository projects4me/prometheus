/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Exact decimal arithmetic for the Transform language (Transform doc §3), as
 * Gaia's `Decimal` does with bcmath. A decimal is its canonical string
 * (`-12.50`: an optional minus, an integer part without leading zeros, an
 * optional fraction) and every operation reads it as a BigInt of units at an
 * explicit scale, so no value ever passes through a Number. Results are
 * canonical strings again; `-0.00` is written `0.00`.
 *
 * @class DecimalMath
 */

export const DOWN = 'down';
export const UP = 'up';
export const HALF_UP = 'halfUp';
export const HALF_EVEN = 'halfEven';

/**
 * The rounding modes: `down` is toward zero and `up` away from it; halves go
 * away from zero (`halfUp`) or to the even neighbour (`halfEven`).
 *
 * @property MODES
 * @type {String[]}
 */
export const MODES = Object.freeze([HALF_UP, HALF_EVEN, DOWN, UP]);

/**
 * The longest decimal string accepted; bounds the work per call.
 *
 * @property MAX_LENGTH
 * @type {Number}
 */
export const MAX_LENGTH = 100;

/**
 * The format of a canonical decimal string.
 *
 * @property PATTERN
 * @type {RegExp}
 */
export const PATTERN = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/;

const TEN = 10n;

function power(scale) {
  return TEN ** BigInt(scale);
}

/**
 * @method scaleOf
 * @param {String} digits A canonical decimal string
 * @return {Number} The digits after the point, as written
 */
export function scaleOf(digits) {
  let point = digits.indexOf('.');

  return point === -1 ? 0 : digits.length - point - 1;
}

/**
 * @method units
 * @param {String} digits A canonical decimal string
 * @return {BigInt} The value times 10^scale
 */
function units(digits) {
  return BigInt(digits.replace('.', ''));
}

/**
 * @method format
 * @param {BigInt} value Units at the scale
 * @param {Number} scale
 * @return {String} The canonical string, without a sign on zero
 */
function format(value, scale) {
  let negative = value < 0n;
  let text = (negative ? -value : value).toString().padStart(scale + 1, '0');
  if (scale > 0) {
    text = `${text.slice(0, -scale)}.${text.slice(-scale)}`;
  }

  return negative ? `-${text}` : text;
}

/**
 * @method align
 * @param {String} left
 * @param {String} right
 * @return {Array} Both as units at the larger scale: `[left, right, scale]`
 */
function align(left, right) {
  let scale = Math.max(scaleOf(left), scaleOf(right));

  return [
    units(left) * power(scale - scaleOf(left)),
    units(right) * power(scale - scaleOf(right)),
    scale,
  ];
}

/**
 * @method compare
 * @param {String} left
 * @param {String} right
 * @return {Number} -1, 0 or 1 by value, whatever the scales
 */
export function compare(left, right) {
  let [a, b] = align(left, right);
  if (a === b) {
    return 0;
  }

  return a < b ? -1 : 1;
}

/**
 * @method isZero
 * @param {String} digits
 * @return {Boolean}
 */
export function isZero(digits) {
  return units(digits) === 0n;
}

/**
 * @method isWhole
 * @param {String} digits
 * @return {Boolean} Whether the value has no fraction (`12.00` is whole)
 */
export function isWhole(digits) {
  return units(digits) % power(scaleOf(digits)) === 0n;
}

/**
 * @method abs
 * @param {String} digits
 * @return {String} The absolute value, same scale
 */
export function abs(digits) {
  return digits.startsWith('-') ? digits.slice(1) : digits;
}

/**
 * @method add
 * @param {String} left
 * @param {String} right
 * @return {String} The exact sum, at the larger scale
 */
export function add(left, right) {
  let [a, b, scale] = align(left, right);

  return format(a + b, scale);
}

/**
 * @method subtract
 * @param {String} left
 * @param {String} right
 * @return {String} The exact difference, at the larger scale
 */
export function subtract(left, right) {
  let [a, b, scale] = align(left, right);

  return format(a - b, scale);
}

/**
 * @method multiply
 * @param {String} left
 * @param {String} right
 * @return {String} The exact product, at the sum of the scales
 * @throws {RangeError} When the product would pass MAX_LENGTH characters
 */
export function multiply(left, right) {
  if (left.length + right.length > MAX_LENGTH) {
    throw new RangeError('The product is too long');
  }

  return format(units(left) * units(right), scaleOf(left) + scaleOf(right));
}

/**
 * Divide the magnitudes `numerator / denominator` to a whole number, adding one
 * when `step(remainder, denominator, quotient)` says the cut-off part rounds away.
 */
function quotient(numerator, denominator, away) {
  let whole = numerator / denominator;
  let rest = numerator % denominator;

  return away(rest, denominator, whole) ? whole + 1n : whole;
}

/**
 * @method divide
 * @param {String} left
 * @param {String} right Not zero
 * @param {Number} scale The scale of the quotient
 * @return {String} The quotient rounded half up (ties away from zero) to the scale
 * @throws {RangeError} When the divisor is zero
 */
export function divide(left, right, scale) {
  let divisor = units(right);
  if (divisor === 0n) {
    throw new RangeError('Division by zero');
  }
  let dividend = units(left);
  let negative = dividend < 0n !== divisor < 0n;
  let magnitude = quotient(
    (dividend < 0n ? -dividend : dividend) * power(scaleOf(right) + scale),
    (divisor < 0n ? -divisor : divisor) * power(scaleOf(left)),
    (rest, denominator) => rest * 2n >= denominator,
  );

  return format(negative ? -magnitude : magnitude, scale);
}

const AWAY = {
  [DOWN]: () => false,
  [UP]: (rest) => rest > 0n,
  [HALF_UP]: (rest, divisor) => rest * 2n >= divisor,
  [HALF_EVEN]: (rest, divisor, whole) =>
    rest * 2n > divisor || (rest * 2n === divisor && whole % 2n === 1n),
};

/**
 * Round to a scale. A scale at or above the value's own only pads zeros.
 *
 * @method round
 * @param {String} digits
 * @param {Number} scale
 * @param {String} mode One of MODES
 * @return {String}
 * @throws {RangeError} For an unknown mode
 */
export function round(digits, scale, mode) {
  if (!MODES.includes(mode)) {
    throw new RangeError(`Unknown rounding mode: ${mode}`);
  }
  let own = scaleOf(digits);
  let value = units(digits);
  if (scale >= own) {
    return format(value * power(scale - own), scale);
  }
  let negative = value < 0n;
  let magnitude = quotient(
    negative ? -value : value,
    power(own - scale),
    AWAY[mode],
  );

  return format(negative ? -magnitude : magnitude, scale);
}
