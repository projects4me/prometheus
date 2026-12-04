/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { TextSelection } from '@tiptap/pm/state';

/**
 * How a person decides one of Clio's suggestions in the Docs editor (contract §2.3, "One decision per suggestion
 * id"): accept or reject applies to every mark and node with that id, in one transaction. The collab server reads
 * the decision from the doc, so nothing else is sent.
 *
 * | Suggestion                  | Accept                     | Reject                     |
 * |-----------------------------|----------------------------|----------------------------|
 * | `suggestionInsert` mark     | remove the mark            | delete the marked text     |
 * | `suggestionDelete` mark     | delete the marked text     | remove the mark            |
 * | `proposedBlock` op `insert` | unwrap (children keep ids) | delete the node            |
 * | `proposedBlock` op `delete` | delete the node            | unwrap                     |
 *
 * A streaming proposed block can be rejected but not accepted.
 */

/**
 * The transaction meta key that marks a decision transaction, so the implicit accept and the edit guard leave it
 * alone.
 *
 * @property DECISION_META
 * @type String
 * @public
 */
export const DECISION_META = 'docsSuggestionDecision';

const MARK_NAMES = ['suggestionInsert', 'suggestionDelete'];

/**
 * Everything in the doc that carries the suggestion id: the marked text ranges and the proposed blocks.
 *
 * @method findSuggestion
 * @param {Node} doc The ProseMirror doc
 * @param {String} id The suggestion id
 * @return {{marks: Array<{from: Number, to: Number, mark: Mark}>, blocks: Array<{pos: Number, node: Node}>}}
 * @public
 */
export function findSuggestion(doc, id) {
  let marks = [];
  let blocks = [];
  if (!id) {
    return { marks, blocks };
  }
  doc.descendants((node, pos) => {
    if (node.type.name === 'proposedBlock' && node.attrs.id === id) {
      blocks.push({ pos, node });
    }
    if (node.isText) {
      for (let mark of node.marks) {
        if (MARK_NAMES.includes(mark.type.name) && mark.attrs.id === id) {
          marks.push({ from: pos, to: pos + node.nodeSize, mark });
        }
      }
    }
    return true;
  });
  return { marks, blocks };
}

/**
 * Whether the suggestion is still being written (a streaming proposed block carries its id).
 *
 * @method isStreaming
 * @param {Node} doc
 * @param {String} id
 * @return {Boolean}
 * @public
 */
export function isStreaming(doc, id) {
  return findSuggestion(doc, id).blocks.some(
    ({ node }) => node.attrs.streaming === true,
  );
}

/**
 * Whether the piece is kept (its mark or wrapper removed) or removed (deleted with its content) by the decision.
 *
 * @method keeps
 * @param {String} kind `insert` or `delete`
 * @param {String} decision `accept` or `reject`
 * @return {Boolean}
 * @private
 */
function keeps(kind, decision) {
  return (kind === 'insert') === (decision === 'accept');
}

/**
 * Adds the steps of a decision on the suggestion id to the transaction, from the end of the doc to the start, so
 * the positions found stay valid.
 *
 * @method applyDecision
 * @param {Transaction} tr A transaction on the state the positions were found in
 * @param {String} id The suggestion id
 * @param {String} decision `accept` or `reject`
 * @return {Boolean} false when there is nothing with that id, or an accept of a streaming block
 * @public
 */
export function applyDecision(tr, id, decision) {
  let { marks, blocks } = findSuggestion(tr.doc, id);
  if (!marks.length && !blocks.length) {
    return false;
  }
  if (
    decision === 'accept' &&
    blocks.some(({ node }) => node.attrs.streaming === true)
  ) {
    return false;
  }
  let pieces = [
    ...marks.map((piece) => ({
      ...piece,
      kind: piece.mark.type.name === 'suggestionInsert' ? 'insert' : 'delete',
      block: false,
    })),
    ...blocks.map(({ pos, node }) => ({
      from: pos,
      to: pos + node.nodeSize,
      node,
      kind: node.attrs.op === 'delete' ? 'delete' : 'insert',
      block: true,
    })),
  ].sort((a, b) => b.from - a.from);

  for (let piece of pieces) {
    let kept = keeps(piece.kind, decision);
    if (!piece.block) {
      if (kept) {
        tr.removeMark(piece.from, piece.to, piece.mark);
      } else {
        tr.delete(piece.from, piece.to);
      }
    } else if (kept) {
      tr.replaceWith(piece.from, piece.to, piece.node.content);
    } else {
      tr.delete(piece.from, piece.to);
    }
  }
  tr.setMeta(DECISION_META, { id, decision });
  return true;
}

/**
 * Builds the transaction that decides the suggestion.
 *
 * @method decisionTransaction
 * @param {EditorState} state
 * @param {String} id
 * @param {String} decision `accept` or `reject`
 * @return {Transaction|null} null when nothing has the id or a streaming block would be accepted
 * @private
 */
function decisionTransaction(state, id, decision) {
  let tr = state.tr;
  return applyDecision(tr, id, decision) ? tr.scrollIntoView() : null;
}

/**
 * Accepts the suggestion: every mark and node with the id, in one transaction.
 *
 * @method acceptSuggestion
 * @param {String} id The suggestion id
 * @return {Function} A ProseMirror command `(state, dispatch) => Boolean`
 * @public
 */
export function acceptSuggestion(id) {
  return (state, dispatch) => {
    let tr = decisionTransaction(state, id, 'accept');
    if (tr && dispatch) {
      dispatch(tr);
    }
    return Boolean(tr);
  };
}

/**
 * Rejects the suggestion: every mark and node with the id, in one transaction. A streaming block may be rejected
 * (Stop).
 *
 * @method rejectSuggestion
 * @param {String} id The suggestion id
 * @return {Function} A ProseMirror command `(state, dispatch) => Boolean`
 * @public
 */
export function rejectSuggestion(id) {
  return (state, dispatch) => {
    let tr = decisionTransaction(state, id, 'reject');
    if (tr && dispatch) {
      dispatch(tr);
    }
    return Boolean(tr);
  };
}

/**
 * Accepts the suggestion and puts the cursor at the start of the accepted content (the proposed block's Edit).
 *
 * @method editSuggestion
 * @param {String} id The suggestion id
 * @return {Function} A ProseMirror command `(state, dispatch) => Boolean`
 * @public
 */
export function editSuggestion(id) {
  return (state, dispatch) => {
    let { marks, blocks } = findSuggestion(state.doc, id);
    // where the accepted content starts: a block's first child starts one past the unwrapped block's position
    let starts = [
      ...blocks
        .filter(({ node }) => node.attrs.op !== 'delete')
        .map(({ pos }) => ({ pos, inside: 1 })),
      ...marks
        .filter(({ mark }) => mark.type.name === 'suggestionInsert')
        .map(({ from }) => ({ pos: from, inside: 0 })),
    ].sort((a, b) => a.pos - b.pos);
    let tr = decisionTransaction(state, id, 'accept');
    if (!tr) {
      return false;
    }
    if (dispatch) {
      if (starts.length) {
        let start = tr.mapping.map(starts[0].pos, -1) + starts[0].inside;
        let inside = Math.min(start, tr.doc.content.size);
        tr.setSelection(TextSelection.near(tr.doc.resolve(inside)));
      }
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}
