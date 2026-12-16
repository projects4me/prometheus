/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { CATALOG_VERSION } from 'prometheus/utils/transform/catalog';
import evaluate from 'prometheus/utils/transform/evaluate';
import {
  DEFAULT_LIMITS,
  transformLimits,
} from 'prometheus/utils/transform/limits';
import { Decimal } from 'prometheus/utils/transform/types';

// JavaScript-only cases the shared fixtures cannot write (they are JSON, read by PHP too).
function errorOf(expression, context = {}) {
  try {
    evaluate(expression, context, CATALOG_VERSION);
  } catch (error) {
    return error.toJSON();
  }

  return null;
}

module('Unit | Utility | transform | evaluate', function () {
  test('a float in the context is the decimal of its shortest form', function (assert) {
    let value = evaluate({ field: 'a' }, { a: 1e-7 }, CATALOG_VERSION);
    assert.true(value instanceof Decimal);
    assert.strictEqual(value.digits, '0.0000001');
    assert.strictEqual(
      evaluate({ field: 'b' }, { b: 12.5 }, CATALOG_VERSION).digits,
      '12.5',
    );
  });

  test('a number result past 100 characters is number_too_large', function (assert) {
    let nines = new Decimal('9'.repeat(100));
    let context = { n: nines, d: new Decimal('1') };
    assert.strictEqual(
      errorOf({ add: [{ field: 'n' }, { field: 'd' }] }, context).code,
      'number_too_large',
      'a carry into a 101st digit',
    );
    assert.strictEqual(
      errorOf({ round: [{ field: 'n' }, 50, 'down'] }, context).code,
      'number_too_large',
      'padding zeros',
    );
  });

  test('an empty object matches a list parameter, as in Gaia', function (assert) {
    assert.false(
      evaluate({ in: [1, { field: 'o' }] }, { o: {} }, CATALOG_VERSION),
    );
    assert.true(
      evaluate({ isEmpty: [{ field: 'o' }] }, { o: {} }, CATALOG_VERSION),
    );
  });

  test('values outside the language are refused', function (assert) {
    assert.deepEqual(
      errorOf('\uD800'),
      { code: 'invalid_expression', path: '' },
      'a lone surrogate',
    );
    assert.deepEqual(
      errorOf([undefined]),
      { code: 'invalid_expression', path: '[0]' },
      'undefined',
    );
    assert.deepEqual(errorOf({ field: 'a' }, { a: 'x\uDC00' }), {
      code: 'type_mismatch',
      path: 'field',
    });
    assert.deepEqual(errorOf({ field: 'a' }, { a: new Date() }), {
      code: 'type_mismatch',
      path: 'field',
    });
  });

  test('a missing context and unknown keys are null, not inherited properties', function (assert) {
    assert.strictEqual(
      evaluate({ field: 'toString' }, undefined, CATALOG_VERSION),
      null,
    );
  });

  test('limits fall back to the defaults when not positive integers', function (assert) {
    assert.deepEqual(transformLimits(), DEFAULT_LIMITS);
    assert.deepEqual(
      transformLimits({
        maxNodes: 0,
        maxSteps: '12',
        maxListLength: 'x',
        maxOutputBytes: 1.5,
      }),
      {
        ...DEFAULT_LIMITS,
        maxSteps: 12,
      },
    );
  });

  test('strings compare in code point order, as UTF-8 bytes', function (assert) {
    assert.true(
      evaluate({ lt: ['\uFF61', '\u{1F600}'] }, {}, CATALOG_VERSION),
      'U+FF61 sorts before U+1F600',
    );
  });

  test('a __proto__ key stays a key, in the expression and in the context', function (assert) {
    let expression = JSON.parse('{"object": {"__proto__": 1, "a": 2}}');
    let value = evaluate(expression, {}, CATALOG_VERSION);
    assert.deepEqual(Object.keys(value), ['__proto__', 'a']);
    assert.strictEqual(Object.getPrototypeOf(value), Object.prototype);

    let context = JSON.parse('{"o": {"__proto__": {"x": 1}}}');
    let read = evaluate({ field: 'o' }, context, CATALOG_VERSION);
    assert.deepEqual(Object.keys(read), ['__proto__']);
    assert.deepEqual(Object.keys(read['__proto__']), ['x']);
  });

  test("a whole number past ±2^53 is a type mismatch, past PHP's int range a decimal", function (assert) {
    assert.deepEqual(errorOf({ field: 'a' }, { a: 2 ** 53 + 2 }), {
      code: 'type_mismatch',
      path: 'field',
    });
    assert.strictEqual(
      evaluate({ field: 'a' }, { a: 1e20 }, CATALOG_VERSION).digits,
      '100000000000000000000',
    );
  });

  test('an evaluation leaves the context unchanged and repeats the same', function (assert) {
    let context = { a: { b: 1.5, c: [1, 2] } };
    let first = evaluate({ field: 'a' }, context, CATALOG_VERSION);
    let second = evaluate({ field: 'a' }, context, CATALOG_VERSION);
    assert.deepEqual(context, { a: { b: 1.5, c: [1, 2] } });
    assert.deepEqual(JSON.stringify(first), JSON.stringify(second));
  });
});
