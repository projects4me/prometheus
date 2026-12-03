/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { longestCommonSubsequence } from 'prometheus/utils/docs/lcs';

/**
 * The word-level diff of two doc blocks' text, for the docs history compare view. The result is data, never HTML,
 * so the view renders each segment with an escaped binding. Pure.
 *
 * @module Utils.Docs
 */

/**
 * Above this many words on either side the block is shown as fully replaced, to keep the diff fast.
 *
 * @property WORD_DIFF_LIMIT
 * @type {Number}
 */
export const WORD_DIFF_LIMIT = 2000;

const TOKEN = /\s+|[\p{L}\p{N}\p{M}_]+|[^\s\p{L}\p{N}\p{M}_]/gu;

/**
 * Splits text into whitespace runs, words and single punctuation marks; joined back they give the text.
 *
 * @function wordTokens
 * @param {String} text
 * @returns {Array} the tokens
 */
export function wordTokens(text) {
  return String(text ?? '').match(TOKEN) ?? [];
}

function countWords(tokens) {
  return tokens.reduce(
    (count, token) => (/\S/.test(token) ? count + 1 : count),
    0,
  );
}

function append(segments, op, text) {
  if (!text) {
    return;
  }
  let last = segments[segments.length - 1];
  if (last?.op === op) {
    last.text += text;
  } else {
    segments.push({ op, text });
  }
}

/**
 * The word diff of two texts: the tokens both share stay `same`; within a changed run the removed text (`delete`)
 * comes before the added text (`insert`). Adjacent segments of one kind are merged.
 *
 * @function wordDiff
 * @param {String} before the older text
 * @param {String} after the newer text
 * @returns {Array} `[{ op: 'same'|'insert'|'delete', text }]`
 */
export function wordDiff(before, after) {
  let a = wordTokens(before);
  let b = wordTokens(after);
  let segments = [];
  if (countWords(a) > WORD_DIFF_LIMIT || countWords(b) > WORD_DIFF_LIMIT) {
    let oldText = a.join('');
    let newText = b.join('');
    if (oldText === newText) {
      append(segments, 'same', oldText);
    } else {
      append(segments, 'delete', oldText);
      append(segments, 'insert', newText);
    }
    return segments;
  }
  let i = 0;
  let j = 0;
  let flushTo = (nextA, nextB) => {
    append(segments, 'delete', a.slice(i, nextA).join(''));
    append(segments, 'insert', b.slice(j, nextB).join(''));
  };
  longestCommonSubsequence(a, b).forEach(([indexA, indexB]) => {
    flushTo(indexA, indexB);
    append(segments, 'same', a[indexA]);
    i = indexA + 1;
    j = indexB + 1;
  });
  flushTo(a.length, b.length);
  return segments;
}
