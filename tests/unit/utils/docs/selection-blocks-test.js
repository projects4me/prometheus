import { module, test } from 'qunit';
import { selectionBlockIds, MAX_BLOCK_IDS } from 'prometheus/utils/docs/selection-blocks';

/** A document of top-level blocks of 3 characters each: a block takes 5 positions (open, 3 chars, close) */
function docOf(ids) {
  return {
    forEach(callback) {
      ids.forEach((id, index) => callback({ nodeSize: 5, attrs: { blockId: id } }, index * 5));
    },
  };
}

module('Unit | Utility | docs/selection-blocks', function () {
  test('a collapsed selection touches no block, which means the whole doc', function (assert) {
    assert.deepEqual(selectionBlockIds(docOf(['a', 'b']), 3, 3), []);
  });

  test('a selection inside one block gives that block', function (assert) {
    assert.deepEqual(selectionBlockIds(docOf(['a', 'b', 'c']), 6, 8), ['b']);
  });

  test('a selection across blocks gives each block it touches, in order', function (assert) {
    assert.deepEqual(selectionBlockIds(docOf(['a', 'b', 'c']), 3, 12), ['a', 'b', 'c']);
  });

  test('a selection ending at the start of a block does not touch it', function (assert) {
    assert.deepEqual(selectionBlockIds(docOf(['a', 'b']), 1, 5), ['a']);
  });

  test('a block without an id is left out', function (assert) {
    assert.deepEqual(selectionBlockIds(docOf(['a', undefined, 'c']), 0, 15), ['a', 'c']);
  });

  test('more than the allowed number of blocks is cut to the first ones', function (assert) {
    let ids = Array.from({ length: MAX_BLOCK_IDS + 10 }, (_, index) => `b${index}`);
    let result = selectionBlockIds(docOf(ids), 0, ids.length * 5);
    assert.strictEqual(result.length, MAX_BLOCK_IDS);
    assert.strictEqual(result[0], 'b0');
  });
});
