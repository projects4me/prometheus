/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { ySyncPluginKey } from 'y-prosemirror';
import {
  DECISION_META,
  applyDecision,
} from 'prometheus/utils/docs/suggestion-commands';
import { isForeignSuggestion } from 'prometheus/utils/docs/owner-only';

/**
 * How a person's own edits meet Clio's suggestions (contract §2.3):
 *
 * - **Implicit accept.** An edit that touches a finished insert suggestion (text marked `suggestionInsert`, or the
 *   content of a non-streaming `proposedBlock` op `insert`) accepts that whole suggestion id in the same
 *   transaction as the edit, so it is one undo step: you only edit a suggestion you partly agree with.
 * - **Locked suggestions.** An edit never touches `suggestionDelete` text, a `proposedBlock` op `delete` or a
 *   streaming block: those are decided with the buttons only, so such an edit is refused.
 *
 * Only local edits count: changes from the Y.Doc (remote people, Clio, undo), appended transactions and the
 * decision commands pass.
 */

/**
 * Whether the transaction is a person's own edit (not from the Y.Doc and not a decision).
 *
 * @method isLocalEdit
 * @param {Transaction} tr
 * @return {Boolean}
 * @private
 */
function isLocalEdit(tr) {
  // appended transactions (the block id normalize step, this plugin's own accept) are not the person's edit
  return (
    tr.docChanged &&
    tr.getMeta(ySyncPluginKey)?.isChangeOrigin !== true &&
    !tr.getMeta(DECISION_META) &&
    !tr.getMeta('appendedTransaction')
  );
}

/**
 * The ranges each step of the transaction touches, in the doc before that step and in the doc after it.
 *
 * @method touchedRanges
 * @param {Transaction} tr
 * @return {Array<{doc: Node, from: Number, to: Number}>}
 * @private
 */
function touchedRanges(tr) {
  let ranges = [];
  tr.steps.forEach((step, index) => {
    let before = tr.docs[index];
    let after = index + 1 < tr.docs.length ? tr.docs[index + 1] : tr.doc;
    if (typeof step.from !== 'number' || typeof step.to !== 'number') {
      return;
    }
    ranges.push({ doc: before, from: step.from, to: step.to });
    let map = step.getMap();
    ranges.push({
      doc: after,
      from: map.map(step.from, -1),
      to: map.map(step.to, 1),
    });
  });
  return ranges;
}

/**
 * Whether the range reaches inside the span: a point inside it (edges included for a block's content), or a range
 * that overlaps it.
 *
 * @method reaches
 * @param {Number} from
 * @param {Number} to
 * @param {Number} start
 * @param {Number} end
 * @param {Boolean} edges Whether a point on an edge counts
 * @return {Boolean}
 * @private
 */
function reaches(from, to, start, end, edges) {
  if (from === to) {
    return edges ? from >= start && from <= end : from > start && from < end;
  }
  return from < end && to > start;
}

/**
 * The suggestions a range reaches, split into the insert suggestion ids it would accept and whether it reaches a
 * locked one.
 *
 * @method suggestionsIn
 * @param {Node} doc
 * @param {Number} from
 * @param {Number} to
 * @param {*} [userId] The current user's id; an `ownerOnly` suggestion made for someone else is locked
 * @return {{accept: Set<String>, locked: Boolean}}
 * @public
 */
export function suggestionsIn(doc, from, to, userId) {
  let accept = new Set();
  let locked = false;
  let size = doc.content.size;
  let start = Math.max(0, Math.min(from, size));
  let end = Math.max(start, Math.min(to, size));
  // a point between two nodes reaches the nodes on both sides of it in nodesBetween only with a widened range
  doc.nodesBetween(
    Math.max(0, start - 1),
    Math.min(size, end + 1),
    (node, pos) => {
      if (node.type.name === 'proposedBlock') {
        let inner = reaches(start, end, pos + 1, pos + node.nodeSize - 1, true);
        if (inner) {
          if (
            node.attrs.op === 'delete' ||
            node.attrs.streaming === true ||
            isForeignSuggestion(node.attrs, userId)
          ) {
            locked = true;
          } else if (node.attrs.id) {
            accept.add(node.attrs.id);
          }
        }
        return inner;
      }
      if (node.isText) {
        let hit = reaches(start, end, pos, pos + node.nodeSize, false);
        if (hit) {
          for (let mark of node.marks) {
            if (
              (mark.type.name === 'suggestionDelete' ||
                mark.type.name === 'suggestionInsert') &&
              isForeignSuggestion(mark.attrs, userId)
            ) {
              locked = true;
            } else if (mark.type.name === 'suggestionDelete') {
              locked = true;
            } else if (
              mark.type.name === 'suggestionInsert' &&
              mark.attrs.id
            ) {
              accept.add(mark.attrs.id);
            }
          }
        }
      }
      return true;
    },
  );
  return { accept, locked };
}

/**
 * What the person's edits in these transactions reach.
 *
 * @method editReach
 * @param {Array<Transaction>} transactions
 * @param {*} [userId] The current user's id
 * @return {{accept: Set<String>, locked: Boolean}}
 * @public
 */
export function editReach(transactions, userId) {
  let accept = new Set();
  let locked = false;
  for (let tr of transactions) {
    if (!isLocalEdit(tr)) {
      continue;
    }
    for (let { doc, from, to } of touchedRanges(tr)) {
      let found = suggestionsIn(doc, from, to, userId);
      found.accept.forEach((id) => accept.add(id));
      locked ||= found.locked;
    }
  }
  return { accept, locked };
}

/**
 * The implicit accept and the lock on delete and streaming suggestions, for an editable editor.
 *
 * @property ImplicitAccept
 * @type Extension
 * @public
 */
export const ImplicitAccept = Extension.create({
  name: 'docsImplicitAccept',

  addOptions() {
    // returns the current user's id; an ownerOnly suggestion made for someone else is locked like a delete
    return { currentUserId: () => null };
  },

  addProseMirrorPlugins() {
    let editor = this.editor;
    let userId = () => this.options.currentUserId?.();
    return [
      new Plugin({
        key: new PluginKey('docsImplicitAccept'),

        filterTransaction(tr) {
          // a read-only editor takes no edits from the person; what reaches it comes from the Y.Doc
          if (!editor.isEditable || !isLocalEdit(tr)) {
            return true;
          }
          return !editReach([tr], userId()).locked;
        },

        appendTransaction(transactions, oldState, newState) {
          if (!editor.isEditable) {
            return null;
          }
          let { accept } = editReach(transactions, userId());
          if (!accept.size) {
            return null;
          }
          let tr = newState.tr;
          let changed = false;
          for (let id of accept) {
            changed = applyDecision(tr, id, 'accept') || changed;
          }
          return changed ? tr : null;
        },
      }),
    ];
  },
});
