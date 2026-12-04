/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/** Gaia accepts at most this many blockIds on a Docassist (agaia-5325) */
export const MAX_BLOCK_IDS = 50;

/**
 * The blockIds of the top-level blocks a selection touches, in document order. A collapsed selection (a cursor)
 * touches none, which a Docassist reads as the whole doc. More than MAX_BLOCK_IDS blocks are cut to the first ones.
 *
 * @method selectionBlockIds
 * @param {Node} doc The ProseMirror document
 * @param {Number} from Start of the selection
 * @param {Number} to End of the selection
 * @return {String[]}
 */
export function selectionBlockIds(doc, from, to) {
  if (!doc || from === to) {
    return [];
  }
  let ids = [];
  doc.forEach((node, offset) => {
    let end = offset + node.nodeSize;
    // a block is touched when the selection overlaps its range (a selection ending at its very start does not)
    if (end > from && offset < to && node.attrs?.blockId) {
      ids.push(node.attrs.blockId);
    }
  });
  return ids.slice(0, MAX_BLOCK_IDS);
}
