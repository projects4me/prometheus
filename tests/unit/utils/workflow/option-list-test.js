import { module, test } from 'qunit';
import { cacheKey, choicesOf, contextOf, dependencyNames, fixedValueOf } from 'prometheus/utils/workflow/option-list';

module('Unit | Utility | workflow/option-list', function () {
  test('dependencyNames reads a name or a list', function (assert) {
    assert.deepEqual(dependencyNames('site'), ['site']);
    assert.deepEqual(dependencyNames(['a', 'b']), ['a', 'b']);
    assert.deepEqual(dependencyNames(null), []);
  });

  test('only a fixed text is a value', function (assert) {
    assert.strictEqual(fixedValueOf('TEAM'), 'TEAM');
    assert.strictEqual(fixedValueOf(''), null);
    assert.strictEqual(fixedValueOf('{issue.projectId}'), null);
    assert.strictEqual(fixedValueOf({ expr: { valueMap: [] } }), null);
  });

  test('contextOf collects fixed values and names the missing ones', function (assert) {
    assert.deepEqual(contextOf(['project', 'site'], { project: 'TEAM', site: '{issue.site}' }), { context: { project: 'TEAM' }, missing: ['site'] });
  });

  test('the cache key ignores the order of the context', function (assert) {
    assert.strictEqual(cacheKey('1', 'op', 'f', { a: '1', b: '2' }), cacheKey('1', 'op', 'f', { b: '2', a: '1' }));
    assert.notStrictEqual(cacheKey('1', 'op', 'f', { a: '1' }), cacheKey('1', 'op', 'f', { a: '2' }));
  });

  test('choicesOf labels an entry without a label by its value', function (assert) {
    assert.deepEqual(choicesOf([{ value: 1 }, { value: 'x', label: 'X' }, null]), [{ value: '1', label: '1' }, { value: 'x', label: 'X' }]);
    assert.deepEqual(choicesOf(null), []);
  });
});
