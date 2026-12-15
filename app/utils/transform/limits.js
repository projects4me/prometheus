/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The limits one expression is validated and evaluated under (Transform doc §5,
 * Transform D-008), with Gaia's defaults (`TransformLimits::DEFAULTS`).
 *
 * @property DEFAULT_LIMITS
 * @type {Object}
 */
export const DEFAULT_LIMITS = Object.freeze({
  maxNodes: 500,
  maxSteps: 10000,
  maxListLength: 1000,
  maxOutputBytes: 262144,
});

/**
 * The limits with some replaced; a missing or invalid value (anything but a
 * positive integer, or a string of one) falls back to the default, as in Gaia.
 *
 * @method transformLimits
 * @param {Object} [overrides] Any of the DEFAULT_LIMITS keys
 * @return {Object} Every limit, frozen
 */
export function transformLimits(overrides = {}) {
  let limits = {};
  for (let name of Object.keys(DEFAULT_LIMITS)) {
    limits[name] = positive(overrides?.[name]) ?? DEFAULT_LIMITS[name];
  }

  return Object.freeze(limits);
}

function positive(value) {
  let number =
    typeof value === 'string' && /^\s*[+-]?[0-9]+\s*$/.test(value)
      ? Number(value)
      : value;

  return Number.isSafeInteger(number) && number >= 1 ? number : null;
}
