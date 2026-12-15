/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Markdown to plain text for `markdownToText`, as Gaia's `MarkdownText`: a
 * defined subset, not CommonMark. Each line (split on \n) is handled alone:
 * 1. A heading marker (up to 3 spaces, 1 to 6 `#`, then spaces/tabs or the end)
 *    is removed; otherwise a list marker (`-`, `*`, `+`, or 1 to 9 digits and
 *    `.` or `)`, then spaces/tabs) is removed and its indentation kept.
 * 2. Inline code spans give their text as written; nothing inside changes.
 * 3. Outside code spans, in order: images give their alt text, links their
 *    text, then strong and emphasis their text (see INLINE).
 *
 * @class MarkdownText
 */
const HEADING = /^ {0,3}#{1,6}(?:[ \t]+|$)/u;
const LIST_MARKER = /^([ \t]*)(?:[-*+]|[0-9]{1,9}[.)])[ \t]+/u;
const CODE_SPAN = /`([^`]+)`/u;

// The inline rules outside code spans, in order: [pattern, replacement]
const INLINE = Object.freeze([
  [/!\[([^\]]*)\]\([^)]*\)/gu, '$1'],
  [/\[([^\]]*)\]\([^)]*\)/gu, '$1'],
  [/(?<!\\)\*\*(?=[^ \t])([^\n]+?)(?<=[^ \t\\])\*\*/gu, '$1'],
  [
    /(?<![A-Za-z0-9\\])__(?=[^ \t])([^\n]+?)(?<=[^ \t\\])__(?![A-Za-z0-9])/gu,
    '$1',
  ],
  [/(?<!\\)\*(?=[^ \t*])([^*]+?)(?<=[^ \t*\\])\*/gu, '$1'],
  [
    /(?<![A-Za-z0-9_\\])_(?=[^ \t_])([^_]+?)(?<=[^ \t_\\])_(?![A-Za-z0-9_])/gu,
    '$1',
  ],
]);

function inline(part) {
  return INLINE.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    part,
  );
}

function line(text) {
  let stripped = HEADING.test(text)
    ? text.replace(HEADING, '')
    : text.replace(LIST_MARKER, '$1');

  // Odd parts are the code spans' text
  return stripped
    .split(CODE_SPAN)
    .map((part, index) => (index % 2 === 0 ? inline(part) : part))
    .join('');
}

/**
 * @method markdownToText
 * @param {String} markdown
 * @return {String}
 */
export default function markdownToText(markdown) {
  return markdown.split('\n').map(line).join('\n');
}
