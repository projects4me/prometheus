/**
 * Builds a headless Tiptap editor on Deltos HTML for unit tests of the Docs editor's ProseMirror logic (suggestion
 * commands, implicit accept), without the Y.Doc.
 */

import { Editor } from '@tiptap/core';
import { editorExtensions } from 'deltos';

/**
 * The Deltos extensions, with the suggestion delete mark ahead of Strike so `<del data-suggestion-id>` parses as
 * the suggestion (as in buildDocYDoc).
 *
 * @method testExtensions
 * @returns {Array<Extension>}
 */
export function testExtensions() {
  return editorExtensions().map((extension) =>
    extension.name === 'suggestionDelete'
      ? extension.extend({ priority: 1000 })
      : extension,
  );
}

/**
 * A headless editor on the HTML. Destroy it after the test.
 *
 * @method buildEditor
 * @param {String} html Deltos HTML
 * @param {Array<Extension>} [extra] More extensions (e.g. the implicit accept)
 * @returns {Editor}
 */
export function buildEditor(html, extra = []) {
  return new Editor({
    extensions: [...testExtensions(), ...extra],
    content: html,
  });
}

/**
 * The position just inside the first text that contains the given text, plus an offset into it.
 *
 * @method textPos
 * @param {Node} doc
 * @param {String} text
 * @param {Number} [offset=0]
 * @returns {Number}
 */
export function textPos(doc, text, offset = 0) {
  let found = -1;
  doc.descendants((node, pos) => {
    if (found !== -1) {
      return false;
    }
    if (node.isText && node.text.includes(text)) {
      found = pos + node.text.indexOf(text) + offset;
    }
    return true;
  });
  if (found === -1) {
    throw new Error(`text not found: ${text}`);
  }
  return found;
}
