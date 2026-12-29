import { module, test } from 'qunit';
import preview, { parseSample, sampleFor, typeOf } from 'prometheus/utils/transform/preview';

module('Unit | Utility | transform/preview', function () {
  test('sampleFor nests the field paths with empty values', function (assert) {
    assert.deepEqual(sampleFor(['issue.name', 'issue.id', 'vars.x']), {
      issue: { name: '', id: '' },
      vars: { x: '' },
    });
  });

  test('parseSample takes a JSON object only', function (assert) {
    assert.true(parseSample('{"a": 1}').ok);
    assert.false(parseSample('[1]').ok);
    assert.false(parseSample('{"a": ').ok);
  });

  test('preview gives the typed value or the error and its path', function (assert) {
    let result = preview({ upper: [{ field: 'a.b' }] }, { a: { b: 'x' } });
    assert.deepEqual([result.ok, result.value, result.type], [true, 'X', 'string']);
    result = preview({ toDecimal: [{ field: 'a' }] }, { a: 'abc' });
    assert.false(result.ok);
    assert.strictEqual(result.path, 'toDecimal[0].field');
    assert.strictEqual(typeOf([]), 'list');
  });
});
