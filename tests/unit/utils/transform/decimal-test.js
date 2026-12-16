/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import * as decimal from 'prometheus/utils/transform/decimal';

module('Unit | Utility | transform | decimal', function () {
  test('add and subtract keep the larger scale', function (assert) {
    assert.strictEqual(decimal.add('0.1', '0.2'), '0.3');
    assert.strictEqual(decimal.add('1.10', '1.9'), '3.00');
    assert.strictEqual(decimal.subtract('1.5', '1.5'), '0.0');
    assert.strictEqual(decimal.subtract('1.0', '1.25'), '-0.25');
  });

  test('multiply adds the scales and refuses an overlong product', function (assert) {
    assert.strictEqual(decimal.multiply('1.5', '2.50'), '3.750');
    assert.strictEqual(decimal.multiply('-1.5', '0'), '0.0');
    assert.throws(
      () => decimal.multiply('1'.repeat(60), '1'.repeat(60)),
      RangeError,
    );
  });

  test('exact beyond the Number range', function (assert) {
    assert.strictEqual(
      decimal.add('9007199254740993.5', '0.5'),
      '9007199254740994.0',
    );
  });

  test('divide rounds half up away from zero', function (assert) {
    assert.strictEqual(decimal.divide('1', '3', 2), '0.33');
    assert.strictEqual(decimal.divide('2', '3', 2), '0.67');
    assert.strictEqual(decimal.divide('-7', '2', 0), '-4');
    assert.strictEqual(decimal.divide('7', '-2', 0), '-4');
    assert.strictEqual(decimal.divide('1', '4', 4), '0.2500');
    assert.strictEqual(decimal.divide('-0.1', '3', 0), '0');
    assert.throws(() => decimal.divide('1', '0.00', 2), RangeError);
  });

  test('round by every mode', function (assert) {
    let cases = [
      ['2.5', 'halfUp', '3'],
      ['2.5', 'halfEven', '2'],
      ['3.5', 'halfEven', '4'],
      ['-2.5', 'halfUp', '-3'],
      ['-2.5', 'halfEven', '-2'],
      ['2.9', 'down', '2'],
      ['-2.9', 'down', '-2'],
      ['2.1', 'up', '3'],
      ['-2.1', 'up', '-3'],
      ['2.0', 'up', '2'],
      ['-0.4', 'halfUp', '0'],
    ];
    for (let [value, mode, expected] of cases) {
      assert.strictEqual(
        decimal.round(value, 0, mode),
        expected,
        `${value} ${mode}`,
      );
    }
    assert.strictEqual(decimal.round('1.0051', 2, 'halfEven'), '1.01');
    assert.strictEqual(decimal.round('9.99', 1, 'halfUp'), '10.0');
    assert.strictEqual(decimal.round('1.5', 3, 'down'), '1.500');
    assert.throws(() => decimal.round('1', 0, 'nearest'), RangeError);
  });

  test('compare by value whatever the scale; whole and zero checks', function (assert) {
    assert.strictEqual(decimal.compare('1', '1.00'), 0);
    assert.strictEqual(decimal.compare('-1.5', '1'), -1);
    assert.strictEqual(decimal.compare('2', '1.999'), 1);
    assert.true(decimal.isWhole('12.00'));
    assert.false(decimal.isWhole('1.5'));
    assert.true(decimal.isZero('0.00'));
    assert.strictEqual(decimal.abs('-1.50'), '1.50');
  });
});
