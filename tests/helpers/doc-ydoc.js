/**
 * Builds a doc's Y.Doc from Deltos HTML for Prometheus tests, as the collab
 * server would hold it: the content in the editor fragment (`EDITOR_FIELD`)
 * and the schema version in `meta`. The fake collab connection syncs it into
 * the service's Y.Doc.
 */

import * as Y from 'yjs';
import { getSchema } from '@tiptap/core';
import { generateJSON } from '@tiptap/html';
import { prosemirrorJSONToYXmlFragment } from 'y-prosemirror';
import {
  EDITOR_FIELD,
  SCHEMA_VERSION,
  editorExtensions,
  writeSchemaVersion,
} from 'deltos';

/**
 * Builds a Y.Doc whose editor fragment holds the HTML.
 *
 * @method buildDocYDoc
 * @param {String} html Deltos HTML (block ids as `data-block-id`)
 * @param {Object} [options]
 * @param {Number} [options.schemaVersion] The stored schema version, default Deltos `SCHEMA_VERSION`
 * @returns {Y.Doc}
 */
export function buildDocYDoc(html, { schemaVersion = SCHEMA_VERSION } = {}) {
  // StarterKit's Strike also parses <del>; the suggestion delete mark must win so fixtures can hold both marks.
  let extensions = editorExtensions().map((extension) =>
    extension.name === 'suggestionDelete'
      ? extension.extend({ priority: 1000 })
      : extension,
  );
  let json = generateJSON(html || '<p></p>', extensions);
  let ydoc = new Y.Doc();
  prosemirrorJSONToYXmlFragment(
    getSchema(extensions),
    json,
    ydoc.getXmlFragment(EDITOR_FIELD),
  );
  writeSchemaVersion(ydoc, schemaVersion);
  return ydoc;
}

/**
 * The state update of a Y.Doc built from HTML (see buildDocYDoc).
 *
 * @method docYDocUpdate
 * @param {String} html
 * @param {Object} [options] See buildDocYDoc
 * @returns {Uint8Array}
 */
export function docYDocUpdate(html, options) {
  let ydoc = buildDocYDoc(html, options);
  let update = Y.encodeStateAsUpdate(ydoc);
  ydoc.destroy();
  return update;
}
