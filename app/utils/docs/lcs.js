/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Longest common subsequence of two lists, shared by the block and word diffs of the docs history. Pure.
 *
 * @module Utils.Docs
 */

/**
 * The index pairs of a longest common subsequence of `a` and `b`, in order. A common prefix and suffix are matched
 * first, so the quadratic table only covers the part that differs.
 *
 * @function longestCommonSubsequence
 * @param {Array} a the older list
 * @param {Array} b the newer list
 * @param {Function} [equals] `(x, y) => Boolean`; strict equality by default
 * @param {Object} [options]
 * @param {Number} [options.maxCells] the largest table to build; when the differing middle needs more cells, only
 *   the common prefix and suffix are returned
 * @returns {Array} `[[indexInA, indexInB]]`, both indexes increasing
 */
export function longestCommonSubsequence(
  a,
  b,
  equals = (x, y) => x === y,
  { maxCells = Infinity } = {},
) {
  let start = 0;
  let endA = a.length;
  let endB = b.length;
  let pairs = [];
  while (start < endA && start < endB && equals(a[start], b[start])) {
    pairs.push([start, start]);
    start++;
  }
  let suffix = [];
  while (endA > start && endB > start && equals(a[endA - 1], b[endB - 1])) {
    endA--;
    endB--;
    suffix.push([endA, endB]);
  }
  let rows = endA - start;
  let cols = endB - start;
  if (rows > 0 && cols > 0 && rows * cols <= maxCells) {
    let width = cols + 1;
    let Table = Math.min(rows, cols) < 65535 ? Uint16Array : Uint32Array;
    let table = new Table((rows + 1) * width);
    for (let i = rows - 1; i >= 0; i--) {
      for (let j = cols - 1; j >= 0; j--) {
        let cell = i * width + j;
        table[cell] = equals(a[start + i], b[start + j])
          ? table[cell + width + 1] + 1
          : Math.max(table[cell + width], table[cell + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < rows && j < cols) {
      if (equals(a[start + i], b[start + j])) {
        pairs.push([start + i, start + j]);
        i++;
        j++;
      } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
        i++;
      } else {
        j++;
      }
    }
  }
  return pairs.concat(suffix.reverse());
}
