/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { BLOCK_ID_ATTRIBUTE } from 'deltos';
import { NOTES_MAP, NOTE_STATES, readNotes } from 'prometheus/utils/docs/review-notes';

/**
 * How the Docs editor shows Clio's open review notes in the paper: the noted block gets a marker in the colour of
 * its note's severity (`warning` wins over `info` when a block has both), and the quoted range is underlined. A
 * click on the quoted text selects the note (the Review notes list shows it). Resolved, dismissed and orphaned
 * notes have no marker. Decorations are view only: nothing is written to the doc.
 */

/** The plugin key; a transaction with this meta carries the doc's notes anew */
export const reviewNotesKey = new PluginKey('reviewNoteDecorations');

/**
 * The positions in the doc of a quote: a plain-text range of the block, as the collab server counts it (its
 * textblocks separated by one character, a hard break one character, pending inserted text not counted).
 *
 * @method quoteRange
 * @param {Node} block The noted block
 * @param {Number} blockPos The block's position in the doc
 * @param {Object|null} quote `{from, to}`
 * @return {{from: Number, to: Number}|null} null when there is no quote or it is no longer in the block
 * @public
 */
export function quoteRange(block, blockPos, quote) {
  if (!quote || quote.to <= quote.from || quote.from < 0) {
    return null;
  }
  let offset = 0;
  let separated = true;
  let from = null;
  let to = null;
  let take = (length, start) => {
    if (from === null && quote.from >= offset && quote.from < offset + length) {
      from = start + (quote.from - offset);
    }
    if (from !== null && to === null && quote.to > offset && quote.to <= offset + length) {
      to = start + (quote.to - offset);
    }
    offset += length;
    separated = false;
  };
  block.descendants((node, pos) => {
    let start = blockPos + 1 + pos;
    if (node.isText) {
      if (!node.marks.some((mark) => mark.type.name === 'suggestionInsert')) {
        take(node.text.length, start);
      }
      return false;
    }
    if (node.type.name === 'hardBreak') {
      take(1, start);
      return false;
    }
    if (node.isBlock && !node.isLeaf && !separated) {
      offset += 1;
      separated = true;
    }
    return true;
  });
  return from !== null && to !== null && to > from ? { from, to } : null;
}

/**
 * The decorations of the open notes in a doc.
 *
 * @method noteDecorations
 * @param {Node} doc The ProseMirror doc
 * @param {Array<Object>} notes From `readNotes`
 * @return {DecorationSet}
 * @public
 */
export function noteDecorations(doc, notes) {
  let byBlock = new Map();
  notes
    .filter((note) => note.state === NOTE_STATES.open && note.blockId)
    .forEach((note) => {
      byBlock.set(note.blockId, [...(byBlock.get(note.blockId) ?? []), note]);
    });
  if (!byBlock.size) {
    return DecorationSet.empty;
  }
  let decorations = [];
  doc.descendants((node, pos) => {
    let blockNotes = byBlock.get(node.attrs?.[BLOCK_ID_ATTRIBUTE]);
    if (!blockNotes) {
      return true;
    }
    let severity = blockNotes.some((note) => note.severity === 'warning') ? 'warning' : 'info';
    decorations.push(
      Decoration.node(pos, pos + node.nodeSize, {
        class: `docs-note-block docs-note-block--${severity}`,
        'data-note-ids': blockNotes.map((note) => note.id).join(' '),
        'data-test-note-block': severity,
      }),
    );
    blockNotes.forEach((note) => {
      let range = quoteRange(node, pos, note.quote);
      if (range) {
        decorations.push(
          Decoration.inline(range.from, range.to, {
            class: `docs-note-quote docs-note-quote--${note.severity}`,
            'data-note-id': note.id,
            'data-test-note-quote': note.id,
          }),
        );
      }
    });
    return true;
  });
  return DecorationSet.create(doc, decorations);
}

/**
 * The Tiptap extension of the note decorations. Options: `ydoc` (the doc's Y.Doc, whose `notes` it watches) and
 * `onSelect(noteId)` (a click on a quote).
 *
 * @property ReviewNoteDecorations
 * @type Extension
 * @public
 */
export const ReviewNoteDecorations = Extension.create({
  name: 'reviewNoteDecorations',

  addOptions() {
    return { ydoc: null, onSelect: null };
  },

  addProseMirrorPlugins() {
    let { ydoc, onSelect } = this.options;
    return [
      new Plugin({
        key: reviewNotesKey,
        state: {
          init: (config, state) => {
            let notes = readNotes(ydoc);
            return { notes, decorations: noteDecorations(state.doc, notes) };
          },
          apply: (tr, value, oldState, newState) => {
            let notes = tr.getMeta(reviewNotesKey);
            if (notes) {
              return { notes, decorations: noteDecorations(newState.doc, notes) };
            }
            if (tr.docChanged) {
              return { notes: value.notes, decorations: noteDecorations(newState.doc, value.notes) };
            }
            return value;
          },
        },
        props: {
          decorations(state) {
            return reviewNotesKey.getState(state).decorations;
          },
          handleClick(view, pos, event) {
            let id = event.target?.closest?.('[data-note-id]')?.getAttribute('data-note-id');
            if (id) {
              onSelect?.(id);
            }
            return false;
          },
        },
        view(editorView) {
          if (!ydoc) {
            return {};
          }
          let map = ydoc.getMap(NOTES_MAP);
          let queued = false;
          // a note changes in a Yjs transaction of its own; the view is updated after it, never inside a dispatch
          let observer = () => {
            if (queued) {
              return;
            }
            queued = true;
            queueMicrotask(() => {
              queued = false;
              if (!editorView.isDestroyed) {
                editorView.dispatch(
                  editorView.state.tr.setMeta(reviewNotesKey, readNotes(ydoc)).setMeta('addToHistory', false),
                );
              }
            });
          };
          map.observeDeep(observer);
          return {
            destroy() {
              map.unobserveDeep(observer);
            },
          };
        },
      }),
    ];
  },
});
