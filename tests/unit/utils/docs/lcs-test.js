import { module, test } from 'qunit';
import { longestCommonSubsequence } from 'prometheus/utils/docs/lcs';

module('Unit | Utility | docs/lcs', function () {
  test('longestCommonSubsequence pairs the shared items in order', function (assert) {
    assert.deepEqual(
      longestCommonSubsequence(['a', 'b', 'c', 'd'], ['b', 'x', 'd']),
      [
        [1, 0],
        [3, 2],
      ],
    );
    assert.deepEqual(longestCommonSubsequence([], ['a']), []);
  });

  test('a custom equality decides what matches', function (assert) {
    let pairs = longestCommonSubsequence(
      ['A', 'b'],
      ['a', 'B'],
      (x, y) => x.toLowerCase() === y.toLowerCase(),
    );
    assert.deepEqual(pairs, [
      [0, 0],
      [1, 1],
    ]);
  });

  test('a shared prefix and suffix are matched around a differing middle', function (assert) {
    assert.deepEqual(
      longestCommonSubsequence(['a', 'x', 'y', 'z'], ['a', 'y', 'q', 'z']),
      [
        [0, 0],
        [2, 1],
        [3, 3],
      ],
    );
  });

  test('above maxCells only the common prefix and suffix are matched', function (assert) {
    let a = ['a', 'x', 'y', 'z'];
    let b = ['a', 'y', 'x', 'z'];
    assert.deepEqual(
      longestCommonSubsequence(a, b, undefined, { maxCells: 3 }),
      [
        [0, 0],
        [3, 3],
      ],
    );
    assert.strictEqual(
      longestCommonSubsequence(a, b, undefined, { maxCells: 4 }).length,
      3,
    );
  });

  test('a long shared suffix comes back in order', function (assert) {
    let a = ['x', ...'abcdef'];
    let b = ['y', ...'abcdef'];
    assert.deepEqual(
      longestCommonSubsequence(a, b),
      [1, 2, 3, 4, 5, 6].map((i) => [i, i]),
    );
  });
});
