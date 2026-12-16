/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import * as decimal from 'prometheus/utils/transform/decimal';
import { ERROR_CODES } from 'prometheus/utils/transform/errors';
import FunctionDefinition, {
  NULL_PROPAGATE,
} from 'prometheus/utils/transform/function-definition';
import { Decimal, MAX_INTEGER } from 'prometheus/utils/transform/types';

/**
 * The Number group (Transform doc §3, §4), as Gaia's `NumberFunctions`:
 * toInteger, toDecimal, add, subtract, multiply, divide, round, min, max, abs.
 *
 * Decimals are exact (`decimal.js`, BigInt), never Numbers:
 * - integers stay within ±2^53; a result outside is an `integer_overflow`;
 * - integer with integer gives an integer, anything with a decimal a decimal;
 * - add and subtract keep the larger scale, multiply adds the scales, divide
 *   takes an explicit scale and rounds half up, dividing by zero is a
 *   `division_by_zero` error;
 * - `round(value, scale, mode)` gives a decimal of that scale;
 * - min and max give the argument itself, so its type is kept;
 * - a null argument gives null.
 *
 * @class NumberFunctions
 */

/**
 * The most digits after the point a scale argument may ask for.
 */
const MAX_SCALE = 50;

const WHOLE_NUMBER = /^-?(0|[1-9][0-9]*)$/;

/**
 * A number argument as its canonical digits.
 */
function digitsOf(value) {
  return value instanceof Decimal ? value.digits : String(value);
}

/**
 * A whole number's digits as an integer.
 *
 * @throws {TransformError} `integer_overflow` beyond ±2^53
 */
function integer(call, digits) {
  if (decimal.compare(decimal.abs(digits), String(MAX_INTEGER)) > 0) {
    throw call.error(
      'integer_overflow',
      `An integer must be within ±${MAX_INTEGER}`,
    );
  }

  return Number(digits);
}

/**
 * A result as a Decimal.
 *
 * @throws {TransformError} `number_too_large` beyond the decimal length limit
 */
function decimalOf(call, digits) {
  if (!Decimal.isValid(digits)) {
    throw call.error('number_too_large', 'The result is too large');
  }

  return new Decimal(digits);
}

function define(name, params, returns, implementation, extra = {}) {
  return new FunctionDefinition({
    name,
    params,
    returns,
    nullBehaviour: NULL_PROPAGATE,
    weight: 1,
    implementation,
    ...extra,
  });
}

function toInteger(call) {
  let value = call.value(0);
  let digits = digitsOf(value);
  if (
    typeof value === 'string' &&
    (value.length > decimal.MAX_LENGTH || !WHOLE_NUMBER.test(value))
  ) {
    throw call.error(
      ERROR_CODES.INVALID_ARGUMENT,
      `Not a whole number: "${value}"`,
      0,
    );
  }
  if (!decimal.isWhole(digits)) {
    throw call.error(
      ERROR_CODES.INVALID_ARGUMENT,
      'A decimal with a fraction is not an integer; round it first',
      0,
    );
  }

  return integer(call, decimal.round(digits, 0, decimal.DOWN));
}

function toDecimal(call) {
  let value = call.value(0);
  if (typeof value === 'string') {
    if (!Decimal.isValid(value)) {
      throw call.error(
        ERROR_CODES.INVALID_ARGUMENT,
        `Not a decimal: "${value}"`,
        0,
      );
    }

    return new Decimal(value);
  }

  return value instanceof Decimal ? value : new Decimal(String(value));
}

function arithmetic(operation) {
  return (call) => {
    let left = call.value(0);
    let right = call.value(1);
    let result;
    try {
      result = operation(digitsOf(left), digitsOf(right));
    } catch (error) {
      if (error instanceof RangeError) {
        throw call.error('number_too_large', error.message);
      }
      throw error;
    }
    if (Number.isInteger(left) && Number.isInteger(right)) {
      return integer(call, result);
    }

    return decimalOf(call, result);
  };
}

function scale(call, index) {
  let value = call.value(index);
  if (value < 0 || value > MAX_SCALE) {
    throw call.error(
      ERROR_CODES.INVALID_ARGUMENT,
      `The scale must be between 0 and ${MAX_SCALE}`,
      index,
    );
  }

  return value;
}

function divide(call) {
  let places = scale(call, 2);
  let divisor = digitsOf(call.value(1));
  if (decimal.isZero(divisor)) {
    throw call.error('division_by_zero', 'Division by zero', 1);
  }

  return decimalOf(
    call,
    decimal.divide(digitsOf(call.value(0)), divisor, places),
  );
}

function round(call) {
  let places = scale(call, 1);
  let mode = call.value(2);
  if (!decimal.MODES.includes(mode)) {
    throw call.error(
      ERROR_CODES.INVALID_ARGUMENT,
      `The rounding mode must be one of ${decimal.MODES.join(', ')}`,
      2,
    );
  }

  return decimalOf(call, decimal.round(digitsOf(call.value(0)), places, mode));
}

function extreme(direction) {
  return (call) => {
    let values = call.values();
    let best = values[0];
    for (let value of values) {
      if (decimal.compare(digitsOf(value), digitsOf(best)) === direction) {
        best = value;
      }
    }

    return best;
  };
}

function abs(call) {
  let value = call.value(0);
  let digits = decimal.abs(digitsOf(value));

  return Number.isInteger(value) ? integer(call, digits) : new Decimal(digits);
}

export default Object.freeze({
  name: 'numbers',
  definitions: Object.freeze([
    define('toInteger', ['string|number'], 'integer', toInteger),
    define('toDecimal', ['string|number'], 'decimal', toDecimal),
    define('add', ['number', 'number'], 'number', arithmetic(decimal.add)),
    define(
      'subtract',
      ['number', 'number'],
      'number',
      arithmetic(decimal.subtract),
    ),
    define(
      'multiply',
      ['number', 'number'],
      'number',
      arithmetic(decimal.multiply),
    ),
    define('divide', ['number', 'number', 'integer'], 'decimal', divide),
    define('round', ['number', 'integer', 'string'], 'decimal', round),
    define('min', ['number'], 'number', extreme(-1), {
      variadic: true,
      minArgs: 1,
    }),
    define('max', ['number'], 'number', extreme(1), {
      variadic: true,
      minArgs: 1,
    }),
    define('abs', ['number'], 'number', abs),
  ]),
});
