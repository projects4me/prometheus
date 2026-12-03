import { module, test } from 'qunit';
import { blockDiff, docBlocks } from 'prometheus/utils/docs/block-diff';

function summary(diff) {
  return diff.map(
    ({ kind, before, after }) =>
      `${kind}:${(after ?? before).id ?? (after ?? before).text}`,
  );
}

module('Unit | Utility | docs/block-diff', function () {
  test('docBlocks reads the top-level blocks with their id, tag, HTML and text', function (assert) {
    let blocks = docBlocks(
      '<h1 data-block-id="a">Title</h1><p>Plain <b>bold</b></p>',
    );
    assert.deepEqual(
      blocks.map(({ id, tag, text }) => ({ id, tag, text })),
      [
        { id: 'a', tag: 'h1', text: 'Title' },
        { id: null, tag: 'p', text: 'Plain bold' },
      ],
    );
    assert.strictEqual(blocks[0].html, '<h1 data-block-id="a">Title</h1>');
    assert.strictEqual(blocks[0].markup, '<h1>Title</h1>');
  });

  test('docBlocks does not run the HTML it parses', function (assert) {
    window.__blockDiffRan = false;
    let blocks = docBlocks(
      '<p data-block-id="a">x<img src="x" onerror="window.__blockDiffRan = true"></p>',
    );
    assert.strictEqual(blocks.length, 1);
    assert.false(window.__blockDiffRan);
    delete window.__blockDiffRan;
  });

  test('unchanged blocks are same', function (assert) {
    let html = '<p data-block-id="a">One</p><p data-block-id="b">Two</p>';
    assert.deepEqual(summary(blockDiff(html, html)), ['same:a', 'same:b']);
  });

  test('added, removed and changed blocks matched by id', function (assert) {
    let before =
      '<p data-block-id="a">One</p><p data-block-id="b">Two</p><p data-block-id="c">Three</p>';
    let after =
      '<p data-block-id="a">One</p><p data-block-id="c">Three, edited</p><p data-block-id="d">Four</p>';
    let diff = blockDiff(before, after);
    assert.deepEqual(summary(diff), [
      'same:a',
      'removed:b',
      'changed:c',
      'added:d',
    ]);
    assert.strictEqual(diff[2].before.text, 'Three');
    assert.strictEqual(diff[2].after.text, 'Three, edited');
    assert.strictEqual(diff[1].after, null);
    assert.strictEqual(diff[3].before, null);
  });

  test('a block whose HTML changes but not its text is changed', function (assert) {
    let diff = blockDiff(
      '<p data-block-id="a">One</p>',
      '<p data-block-id="a"><b>One</b></p>',
    );
    assert.deepEqual(summary(diff), ['changed:a']);
  });

  test('moved blocks keep the order of the newer document; removed blocks follow the block before them', function (assert) {
    let before =
      '<p data-block-id="a">A</p><p data-block-id="b">B</p><p data-block-id="c">C</p>';
    let after = '<p data-block-id="c">C</p><p data-block-id="a">A</p>';
    assert.deepEqual(summary(blockDiff(before, after)), [
      'same:c',
      'same:a',
      'removed:b',
    ]);
  });

  test('a removed first block goes first', function (assert) {
    let before = '<p data-block-id="a">A</p><p data-block-id="b">B</p>';
    let after = '<p data-block-id="b">B</p>';
    assert.deepEqual(summary(blockDiff(before, after)), [
      'removed:a',
      'same:b',
    ]);
  });

  test('blocks without ids are aligned by their text, and an edited one between two aligned blocks is changed', function (assert) {
    let before = '<p>Intro</p><p>Old middle</p><p>Gone</p><p>End</p>';
    let after = '<p>Intro</p><p>New middle</p><p>End</p><p>Extra</p>';
    let diff = blockDiff(before, after);
    assert.deepEqual(summary(diff), [
      'same:Intro',
      'changed:New middle',
      'removed:Gone',
      'same:End',
      'added:Extra',
    ]);
    assert.strictEqual(diff[1].before.text, 'Old middle');
  });

  test('a version without ids against one with ids: blocks align by text and the id alone is no change', function (assert) {
    let before = '<p>One</p><p>Two</p>';
    let after =
      '<p data-block-id="a">One</p><p data-block-id="b">Two, edited</p>';
    assert.deepEqual(summary(blockDiff(before, after)), [
      'same:a',
      'changed:b',
    ]);
  });

  test('blocks with different ids are never paired, even with the same text', function (assert) {
    let diff = blockDiff(
      '<p data-block-id="a">Same</p>',
      '<p data-block-id="b">Same</p>',
    );
    assert.deepEqual(summary(diff), ['removed:a', 'added:b']);
  });

  test('one side empty', function (assert) {
    let html = '<p data-block-id="a">A</p><p>B</p>';
    assert.deepEqual(summary(blockDiff('', html)), ['added:a', 'added:B']);
    assert.deepEqual(summary(blockDiff(html, null)), [
      'removed:a',
      'removed:B',
    ]);
    assert.deepEqual(blockDiff('', ''), []);
  });

  test('blocks of different tags without ids are not paired: removed and added, not changed', function (assert) {
    assert.deepEqual(
      summary(
        blockDiff('<p>A</p><p>Old</p><p>C</p>', '<p>A</p><h2>New</h2><p>C</p>'),
      ),
      ['same:A', 'removed:Old', 'added:New', 'same:C'],
    );
  });

  test('duplicate ids: the first copy pairs, the extra newer one is added and the extra older one removed', function (assert) {
    assert.deepEqual(
      summary(
        blockDiff(
          '<p data-block-id="a">A</p>',
          '<p data-block-id="a">A</p><p data-block-id="a">A</p>',
        ),
      ),
      ['same:a', 'added:a'],
    );
    assert.deepEqual(
      summary(
        blockDiff(
          '<p data-block-id="a">A</p><p data-block-id="a">A</p>',
          '<p data-block-id="a">A</p>',
        ),
      ),
      ['same:a', 'removed:a'],
    );
  });

  test('non-string HTML is an empty document', function (assert) {
    assert.deepEqual(docBlocks(undefined), []);
    assert.deepEqual(docBlocks(42), []);
  });

  test('leftover blocks pair in order within each tag, across blocks of another tag', function (assert) {
    assert.deepEqual(
      summary(
        blockDiff(
          '<p>A</p><p>x</p><h2>y</h2><p>C</p>',
          '<p>A</p><h2>y2</h2><p>x2</p><p>C</p>',
        ),
      ),
      ['same:A', 'changed:y2', 'changed:x2', 'same:C'],
    );
  });
});
