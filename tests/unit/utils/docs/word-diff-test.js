import { module, test } from 'qunit';
import {
  WORD_DIFF_LIMIT,
  wordDiff,
  wordTokens,
} from 'prometheus/utils/docs/word-diff';

module('Unit | Utility | docs/word-diff', function () {
  test('tokens are words, whitespace runs and single punctuation marks', function (assert) {
    assert.deepEqual(wordTokens('Hello,  wörld!'), [
      'Hello',
      ',',
      '  ',
      'wörld',
      '!',
    ]);
    assert.deepEqual(wordTokens(''), []);
    assert.deepEqual(wordTokens(null), []);
  });

  test('identical text is one same segment', function (assert) {
    assert.deepEqual(wordDiff('a b c', 'a b c'), [
      { op: 'same', text: 'a b c' },
    ]);
  });

  test('a replaced word: delete before insert, the rest same', function (assert) {
    assert.deepEqual(wordDiff('the quick fox', 'the slow fox'), [
      { op: 'same', text: 'the ' },
      { op: 'delete', text: 'quick' },
      { op: 'insert', text: 'slow' },
      { op: 'same', text: ' fox' },
    ]);
  });

  test('punctuation changes on their own, not the word next to them', function (assert) {
    assert.deepEqual(wordDiff('Done.', 'Done!'), [
      { op: 'same', text: 'Done' },
      { op: 'delete', text: '.' },
      { op: 'insert', text: '!' },
    ]);
  });

  test('repeated words: only the extra one is inserted', function (assert) {
    let diff = wordDiff('very good', 'very very good');
    assert.deepEqual(
      diff
        .filter((segment) => segment.op !== 'same')
        .map((segment) => segment.op),
      ['insert'],
    );
    assert.strictEqual(
      diff
        .filter((segment) => segment.op !== 'delete')
        .map((segment) => segment.text)
        .join(''),
      'very very good',
    );
    assert.strictEqual(
      diff
        .filter((segment) => segment.op !== 'insert')
        .map((segment) => segment.text)
        .join(''),
      'very good',
    );
  });

  test('a whitespace-only change keeps the words same', function (assert) {
    assert.deepEqual(wordDiff('a b', 'a  b'), [
      { op: 'same', text: 'a' },
      { op: 'delete', text: ' ' },
      { op: 'insert', text: '  ' },
      { op: 'same', text: 'b' },
    ]);
  });

  test('one side empty', function (assert) {
    assert.deepEqual(wordDiff('', 'new text'), [
      { op: 'insert', text: 'new text' },
    ]);
    assert.deepEqual(wordDiff('old text', ''), [
      { op: 'delete', text: 'old text' },
    ]);
    assert.deepEqual(wordDiff('', ''), []);
  });

  test('a block above the word limit is fully replaced', function (assert) {
    let long = Array.from(
      { length: WORD_DIFF_LIMIT + 1 },
      (_, index) => `w${index}`,
    ).join(' ');
    let edited = `${long} more`;
    assert.deepEqual(wordDiff(long, edited), [
      { op: 'delete', text: long },
      { op: 'insert', text: edited },
    ]);
    assert.deepEqual(wordDiff(long, long), [{ op: 'same', text: long }]);
  });

  test('a block at the word limit is still diffed by word', function (assert) {
    let words = Array.from(
      { length: WORD_DIFF_LIMIT },
      (_, index) => `w${index}`,
    );
    let edited = [...words];
    edited[1000] = 'changed';
    let diff = wordDiff(words.join(' '), edited.join(' '));
    assert.deepEqual(
      diff.filter((segment) => segment.op !== 'same'),
      [
        { op: 'delete', text: 'w1000' },
        { op: 'insert', text: 'changed' },
      ],
    );
  });
});
