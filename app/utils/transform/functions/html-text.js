/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * HTML to plain text for `stripHtml`, as Gaia's `HtmlText` (same rules, same
 * order, cases in `strings`/`text` fixtures):
 * 1. Comments are removed; one left open runs to the end.
 * 2. `script` and `style` elements are removed with their contents (any case);
 *    one left open runs to the end.
 * 3. Tags are removed: `<` followed by an ASCII letter, `/`, `!` or `?`, up to
 *    the next `>`. A `<` that starts no tag, or a tag with no `>`, stays.
 * 4. Entities are decoded once: amp, lt, gt, quot, nbsp, and numeric
 *    `&#NNN;` / `&#xHH;` of a Unicode scalar value; others stay as written.
 *
 * Patterns use explicit ASCII classes, as PCRE's `\s` and case-insensitive
 * ASCII tag names, so JavaScript's Unicode `\s` and case folding never apply.
 *
 * @class HtmlText
 */
const NAMED = Object.freeze({
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  nbsp: '\u00A0',
});

const COMMENT = /<!--[\s\S]*?(?:-->|$)/gu;
function caseless(name) {
  return [...name]
    // PCRE's /iu also folds U+017F (long s) to s, so Gaia strips <ſcript> too
    .map(
      (letter) =>
        `[${letter}${letter.toUpperCase()}${letter === 's' ? '\u017F' : ''}]`,
    )
    .join('');
}

// One pass over both, so the first element to open is the one removed
const RAW_ELEMENT = new RegExp(
  ['script', 'style']
    .map(
      (name) =>
        `<${caseless(name)}(?![A-Za-z0-9])[^>]*>[\\s\\S]*?(?:</${caseless(name)}[ \\t\\n\\v\\f\\r]*>|$)`,
    )
    .join('|'),
  'gu',
);
const TAG = /<[A-Za-z/!?][^>]*>/gu;
const ENTITY =
  /&(?:(amp|lt|gt|quot|nbsp)|#([0-9]{1,7})|#[xX]([0-9A-Fa-f]{1,6}));/gu;

function decode(match, name, decimal, hex) {
  if (name !== undefined) {
    return NAMED[name];
  }
  let codePoint = decimal !== undefined ? Number(decimal) : parseInt(hex, 16);
  if (
    codePoint === 0 ||
    codePoint > 0x10ffff ||
    (codePoint >= 0xd800 && codePoint <= 0xdfff)
  ) {
    return match;
  }

  return String.fromCodePoint(codePoint);
}

/**
 * @method htmlToText
 * @param {String} html
 * @return {String}
 */
export default function htmlToText(html) {
  return html
    .replace(COMMENT, '')
    .replace(RAW_ELEMENT, '')
    .replace(TAG, '')
    .replace(ENTITY, decode);
}
