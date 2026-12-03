/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { longestCommonSubsequence } from 'prometheus/utils/docs/lcs';

/**
 * The block-level diff of two doc HTML documents, for the docs history compare view. Doc HTML from the Deltos schema
 * carries `data-block-id` on every top-level block; blocks are matched by that id, and blocks without one (versions
 * saved before the schema migration) are aligned in order by their text. The HTML is parsed with `DOMParser` and is
 * never inserted into the page.
 *
 * @module Utils.Docs
 */

/**
 * The top-level blocks of a doc HTML document.
 *
 * @function docBlocks
 * @param {String} html the doc HTML
 * @returns {Array} `[{ id, tag, html, markup, text }]`; `id` is the `data-block-id` or `null`, `markup` the HTML
 *   without the block id (what decides whether two paired blocks differ). `html` and `markup` are the stored, untrusted
 *   HTML: sanitize them before rendering. Top-level text outside an element is ignored (the Deltos schema wraps every
 *   block in an element).
 */
export function docBlocks(html) {
  if (!html || typeof html !== 'string') {
    return [];
  }
  let doc = new DOMParser().parseFromString(html, 'text/html');
  return Array.from(doc.body.children).map((element) => {
    let id = element.getAttribute('data-block-id') || null;
    let outerHtml = element.outerHTML;
    element.removeAttribute('data-block-id');
    return {
      id,
      tag: element.tagName.toLowerCase(),
      html: outerHtml,
      markup: element.outerHTML,
      text: element.textContent ?? '',
    };
  });
}

// The largest LCS table for the blocks left after the id pass (about 8 MB as Uint16); above it they pair in order.
const BLOCK_LCS_MAX_CELLS = 4000000;

// Two blocks with different ids are different blocks; only blocks of the same kind without an id can be aligned.
function canAlign(a, b) {
  return !(a.id && b.id) && a.tag === b.tag;
}

/**
 * Pairs each block of the older list with its block in the newer one: first by id, then the rest in order by a
 * longest common subsequence on their text, and the unmatched blocks left between two aligned ones pairwise (in order
 * within each tag), so an edited block without an id still shows as changed. Above `BLOCK_LCS_MAX_CELLS` the text
 * alignment is skipped and the pairing is only approximate.
 *
 * @function pairBlocks
 * @param {Array} before the older blocks
 * @param {Array} after the newer blocks
 * @returns {Array} for each newer block, the index of its older block or `-1`
 */
function pairBlocks(before, after) {
  let pairOf = after.map(() => -1);
  let beforeIndexById = new Map();
  before.forEach((block, index) => {
    if (block.id && !beforeIndexById.has(block.id)) {
      beforeIndexById.set(block.id, index);
    }
  });
  let usedBefore = new Set();
  after.forEach((block, index) => {
    let match = block.id ? beforeIndexById.get(block.id) : undefined;
    if (match !== undefined && !usedBefore.has(match)) {
      pairOf[index] = match;
      usedBefore.add(match);
    }
  });

  let restBefore = before
    .map((block, index) => index)
    .filter((index) => !usedBefore.has(index));
  let restAfter = after
    .map((block, index) => index)
    .filter((index) => pairOf[index] === -1);
  let matches = longestCommonSubsequence(
    restBefore,
    restAfter,
    (i, j) => canAlign(before[i], after[j]) && before[i].text === after[j].text,
    { maxCells: BLOCK_LCS_MAX_CELLS },
  );

  let lastA = 0;
  let lastB = 0;
  let pairGap = (endA, endB) => {
    let gapBefore = restBefore.slice(lastA, endA);
    let gapAfter = restAfter.slice(lastB, endB);
    // In order within each tag, so a block of another tag in between doesn't stop the pairing.
    let queues = new Map();
    gapBefore.forEach((i) => {
      let tag = before[i].tag;
      if (!queues.has(tag)) {
        queues.set(tag, { items: [], next: 0 });
      }
      queues.get(tag).items.push(i);
    });
    gapAfter.forEach((j) => {
      let queue = queues.get(after[j].tag);
      if (!queue) {
        return;
      }
      while (
        queue.next < queue.items.length &&
        !canAlign(before[queue.items[queue.next]], after[j])
      ) {
        queue.next++;
      }
      if (queue.next < queue.items.length) {
        pairOf[j] = queue.items[queue.next];
        queue.next++;
      }
    });
  };
  matches.forEach(([a, b]) => {
    pairGap(a, b);
    pairOf[restAfter[b]] = restBefore[a];
    lastA = a + 1;
    lastB = b + 1;
  });
  pairGap(restBefore.length, restAfter.length);
  return pairOf;
}

/**
 * The block diff of two doc HTML documents, in the order of the newer document. A removed block appears right after
 * the nearest block before it that is still in the newer document (at the start when there is none). A block is
 * `changed` when it is paired with an older block whose HTML differs (the block id aside, so a version saved before
 * the schema migration doesn't show every block as changed). A moved block has no kind of its own: it shows as `same`
 * or `changed` at its new position.
 *
 * @function blockDiff
 * @param {String} beforeHtml the older doc HTML
 * @param {String} afterHtml the newer doc HTML
 * @returns {Array} `[{ kind: 'same'|'added'|'removed'|'changed', before, after }]`; `before` and `after` are blocks of
 *   `docBlocks` or `null`
 */
export function blockDiff(beforeHtml, afterHtml) {
  let before = docBlocks(beforeHtml);
  let after = docBlocks(afterHtml);
  let pairOf = pairBlocks(before, after);

  let afterIndexOfBefore = new Map();
  pairOf.forEach((beforeIndex, afterIndex) => {
    if (beforeIndex !== -1) {
      afterIndexOfBefore.set(beforeIndex, afterIndex);
    }
  });
  // Removed blocks keyed by the newer block they follow; -1 for those before any kept block.
  let removedAfter = new Map();
  let anchor = -1;
  before.forEach((block, index) => {
    if (afterIndexOfBefore.has(index)) {
      anchor = afterIndexOfBefore.get(index);
      return;
    }
    if (!removedAfter.has(anchor)) {
      removedAfter.set(anchor, []);
    }
    removedAfter
      .get(anchor)
      .push({ kind: 'removed', before: block, after: null });
  });

  let result = [...(removedAfter.get(-1) ?? [])];
  after.forEach((block, index) => {
    let match = pairOf[index];
    if (match === -1) {
      result.push({ kind: 'added', before: null, after: block });
    } else {
      let older = before[match];
      result.push({
        kind: older.markup === block.markup ? 'same' : 'changed',
        before: older,
        after: block,
      });
    }
    result.push(...(removedAfter.get(index) ?? []));
  });
  return result;
}
