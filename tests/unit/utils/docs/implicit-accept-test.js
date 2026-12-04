import { module, test } from 'qunit';
import { ImplicitAccept } from 'prometheus/utils/docs/implicit-accept';
import {
  DECISION_META,
  rejectSuggestion,
} from 'prometheus/utils/docs/suggestion-commands';
import { buildEditor, textPos } from 'prometheus/tests/helpers/doc-editor-state';
import {
  DELETE_BLOCK_HTML,
  INSERT_BLOCK_HTML,
  MARKS_HTML,
  STREAMING_BLOCK_HTML,
} from 'prometheus/tests/helpers/doc-suggestions';

/** The ids of the suggestion marks and blocks left in the doc. */
function suggestionIds(editor) {
  let ids = new Set();
  editor.state.doc.descendants((node) => {
    if (node.type.name === 'proposedBlock') {
      ids.add(node.attrs.id);
    }
    for (let mark of node.marks) {
      if (mark.attrs.id) {
        ids.add(mark.attrs.id);
      }
    }
  });
  return [...ids].sort();
}

/** Types the text at the position, as one local transaction. */
function type(editor, pos, text) {
  editor.view.dispatch(editor.state.tr.insertText(text, pos));
}

module('Unit | Utility | docs/implicit-accept', function (hooks) {
  hooks.afterEach(function () {
    this.editor?.destroy();
  });

  test('typing into inserted text accepts that suggestion with the edit', function (assert) {
    this.editor = buildEditor(MARKS_HTML, [ImplicitAccept]);
    let dispatched = 0;
    this.editor.on('transaction', () => dispatched++);

    type(this.editor, textPos(this.editor.state.doc, 'quickly', 3), 'X');

    assert.strictEqual(dispatched, 1, 'the edit and the accept are one state update');
    assert.strictEqual(this.editor.state.doc.textContent, 'Ship quiXckly slowly on Friday.');
    assert.deepEqual(suggestionIds(this.editor), ['s_000000000002'], 'the insert mark is gone');
  });

  test('typing into an insert block accepts it: unwrapped, with the typed text', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${INSERT_BLOCK_HTML}`, [ImplicitAccept]);

    type(this.editor, textPos(this.editor.state.doc, 'rollback', 0), 'quick ');

    let first = [];
    this.editor.state.doc.forEach((node) => first.push(node.type.name));
    assert.deepEqual(first, ['paragraph', 'paragraph']);
    assert.strictEqual(this.editor.state.doc.lastChild.textContent, 'Add a quick rollback step.');
    assert.strictEqual(this.editor.state.doc.lastChild.attrs.blockId, 'bbbbbbbbbbb1');
    assert.deepEqual(suggestionIds(this.editor), []);
  });

  test('typing next to inserted text does not accept it', function (assert) {
    this.editor = buildEditor(MARKS_HTML, [ImplicitAccept]);

    type(this.editor, textPos(this.editor.state.doc, 'Ship', 4), '!');

    assert.deepEqual(suggestionIds(this.editor), ['s_000000000001', 's_000000000002']);
  });

  test('typing into deleted text is refused and accepts nothing', function (assert) {
    this.editor = buildEditor(MARKS_HTML, [ImplicitAccept]);

    type(this.editor, textPos(this.editor.state.doc, 'slowly', 2), 'X');

    assert.strictEqual(this.editor.state.doc.textContent, 'Ship quickly slowly on Friday.');
    assert.deepEqual(suggestionIds(this.editor), ['s_000000000001', 's_000000000002']);
  });

  test('typing into a delete block is refused', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${DELETE_BLOCK_HTML}`, [ImplicitAccept]);

    type(this.editor, textPos(this.editor.state.doc, 'old', 0), 'X');

    assert.strictEqual(this.editor.state.doc.lastChild.textContent, 'Remove the old checklist.');
    assert.deepEqual(suggestionIds(this.editor), ['s_000000000004']);
  });

  test('typing into a streaming block is refused and does not accept it', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${STREAMING_BLOCK_HTML}`, [ImplicitAccept]);

    type(this.editor, textPos(this.editor.state.doc, 'Draft', 0), 'X');

    assert.strictEqual(this.editor.state.doc.lastChild.textContent, 'Draft in progress');
    assert.true(this.editor.state.doc.lastChild.attrs.streaming);
  });

  test('a decision transaction passes the guard', function (assert) {
    this.editor = buildEditor(MARKS_HTML, [ImplicitAccept]);
    let tr = null;
    rejectSuggestion('s_000000000002')(this.editor.state, (decision) => {
      tr = decision;
      this.editor.view.dispatch(decision);
    });

    assert.ok(tr.getMeta(DECISION_META));
    assert.deepEqual(suggestionIds(this.editor), ['s_000000000001']);
  });

  test('a read-only editor accepts nothing', function (assert) {
    this.editor = buildEditor(MARKS_HTML, [ImplicitAccept]);
    this.editor.setEditable(false);

    type(this.editor, textPos(this.editor.state.doc, 'quickly', 3), 'X');

    assert.deepEqual(suggestionIds(this.editor), ['s_000000000001', 's_000000000002']);
  });
});
