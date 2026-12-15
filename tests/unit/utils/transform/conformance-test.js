/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { CATALOG_VERSION, catalog } from 'prometheus/utils/transform/catalog';
import { TransformError } from 'prometheus/utils/transform/errors';
import evaluate from 'prometheus/utils/transform/evaluate';
import { catalogs, fixtures } from 'prometheus/tests/fixtures/transform/index';

/**
 * The value as JSON with object keys sorted, as Gaia's conformance test writes
 * it: PHP cannot tell an empty object from an empty list, so both are `[]`.
 */
function canonical(value) {
  return JSON.stringify(sorted(JSON.parse(JSON.stringify(value))));
}

function sorted(value) {
  if (Array.isArray(value)) {
    return value.map(sorted);
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  let keys = Object.keys(value).sort();
  if (keys.length === 0) {
    return [];
  }

  return Object.fromEntries(keys.map((key) => [key, sorted(value[key])]));
}

/**
 * A case's result as the fixtures write it: `{ expect }` with the canonical
 * value, or `{ error: { code, path } }`.
 */
function run(testCase) {
  try {
    let value = evaluate(
      testCase.expression,
      testCase.context,
      testCase.catalogVersion,
      {
        limits: testCase.limits,
      },
    );

    return {
      actual: { expect: canonical(value) },
      message: JSON.stringify(value),
    };
  } catch (error) {
    if (!(error instanceof TransformError)) {
      throw error;
    }

    return { actual: { error: error.toJSON() }, message: error.message };
  }
}

// The JS catalog's groups plus core (literals, fields, validation, limits)
const described = catalog.describe();
const groups = ['core', ...Object.keys(described)];
// Gaia's groups the JavaScript catalog does not have yet, each with the issue that ports it
const NOT_PORTED = Object.freeze({ strings: 'aprom-5805', text: 'aprom-5805' });

module('Unit | Utility | transform | conformance', function () {
  test('the copied catalog version is the JavaScript catalog version', function (assert) {
    assert.strictEqual(catalogs.version.version, CATALOG_VERSION);
  });

  test('every Gaia group is ported or listed as not ported yet', function (assert) {
    let expected = Object.keys(fixtures)
      .filter((name) => name !== 'core' && !(name in NOT_PORTED))
      .sort();
    assert.deepEqual(Object.keys(described).sort(), expected);
    for (let name of Object.keys(NOT_PORTED)) {
      assert.notOk(
        name in described,
        `${name} is ported: remove it from NOT_PORTED`,
      );
    }
  });

  test("every JavaScript group has Gaia's catalog and fixtures", function (assert) {
    for (let name of Object.keys(described)) {
      assert.deepEqual(
        described[name],
        catalogs[name],
        `the ${name} catalog matches Gaia's`,
      );
      assert.ok(fixtures[name], `Gaia has fixtures for ${name}`);
    }
  });

  for (let group of groups) {
    let fixture = fixtures[group];
    module(group, function () {
      test('the fixture file is named after its group', function (assert) {
        assert.strictEqual(fixture.group, group);
      });

      for (let testCase of fixture.cases) {
        test(testCase.name, function (assert) {
          let outcome = run(testCase);
          let expected =
            'expect' in testCase
              ? { expect: canonical(testCase.expect) }
              : { error: testCase.error };
          assert.deepEqual(outcome.actual, expected, outcome.message);
        });
      }
    });
  }
});
