/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { Extension } from '@tiptap/core';
import Collaboration from '@tiptap/extension-collaboration';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { ySyncPluginKey } from 'y-prosemirror';
import { EDITOR_FIELD, editorExtensions, normalizeTransaction } from 'deltos';
import { suggestionExtensions } from 'prometheus/utils/docs/suggestion-extensions';
import { diagramExtensions } from 'prometheus/utils/docs/diagram-view';
import { ImplicitAccept } from 'prometheus/utils/docs/implicit-accept';
import { ReviewNoteDecorations } from 'prometheus/utils/docs/note-decorations';
import { withAppLinks } from 'prometheus/utils/docs/editor-links';

/**
 * Whether a transaction came from the Y.Doc (a remote change, or the content
 * the sync plugin renders) rather than from the person editing.
 *
 * @method isFromYjs
 * @param {Transaction} tr
 * @return {Boolean}
 * @private
 */
function isFromYjs(tr) {
  return tr.getMeta(ySyncPluginKey)?.isChangeOrigin === true;
}

/**
 * The Deltos block id normalize step (contract §2.1) as an `appendTransaction`
 * plugin: a block the person adds, splits or pastes gets an id, and a
 * repeated id is replaced. It only runs on local edits in an editable editor,
 * so a read-only viewer never writes to the Y.Doc and remote changes are left
 * to their author and the server.
 *
 * @property BlockIdNormalizer
 * @type Extension
 * @public
 */
export const BlockIdNormalizer = Extension.create({
  name: 'deltosBlockIdNormalizer',

  addProseMirrorPlugins() {
    let editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey('deltosBlockIdNormalizer'),
        appendTransaction(transactions, oldState, newState) {
          if (!editor.isEditable) {
            return null;
          }
          if (!transactions.some((tr) => tr.docChanged && !isFromYjs(tr))) {
            return null;
          }
          let tr = newState.tr;
          return normalizeTransaction(tr) ? tr : null;
        },
      }),
    ];
  },
});

/**
 * The Tiptap extensions of the Docs editor: the Deltos schema, Collaboration
 * on the doc's Y.Doc (editor fragment `EDITOR_FIELD`; Collaboration owns undo,
 * the schema has history off), the block id normalize step, how edits meet Clio's suggestions (implicit
 * accept, locked delete and streaming suggestions), the markers of Clio's open review notes and the diagram block's
 * view (drawn from its Mermaid source, with the source to edit). Links are drawn for the app (`withAppLinks`): internal ones
 * without a new-tab target, so `{{modify-links}}` routes them.
 *
 * @method docEditorExtensions
 * @param {Y.Doc} ydoc The doc's Y.Doc, synced by the collab provider
 * @param {Object} suggestions `{ intl, resolveName, decide, currentUserId }`, how Clio's suggestions are labelled and decided
 * @param {Object} [notes] `{ onSelect }`, called with a note id when its quoted text is clicked
 * @param {Object} [diagrams] `{ render, renderDelay }` to replace how diagrams are drawn (tests); see diagramExtensions
 * @return {Array<Extension>}
 * @public
 */
export function docEditorExtensions(ydoc, suggestions, notes = {}, diagrams = {}) {
  return [
    ...diagramExtensions(suggestionExtensions(withAppLinks(editorExtensions()), suggestions), {
      intl: suggestions.intl,
      ...diagrams,
    }),
    Collaboration.configure({ document: ydoc, field: EDITOR_FIELD }),
    BlockIdNormalizer,
    ImplicitAccept.configure({ currentUserId: suggestions.currentUserId }),
    ReviewNoteDecorations.configure({ ydoc, onSelect: notes.onSelect ?? null }),
  ];
}
