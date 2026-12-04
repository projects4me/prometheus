import { module, test } from 'qunit';
import {
  DECISION_META,
  acceptSuggestion,
  editSuggestion,
  findSuggestion,
  isStreaming,
  rejectSuggestion,
} from 'prometheus/utils/docs/suggestion-commands';
import { buildEditor } from 'prometheus/tests/helpers/doc-editor-state';
import {
  DELETE_BLOCK_HTML,
  INSERT_BLOCK_HTML,
  MARKS_HTML,
  REPLACED_BLOCK_HTML,
  STREAMING_BLOCK_HTML,
  SUGGESTIONS_HTML,
} from 'prometheus/tests/helpers/doc-suggestions';

/** Runs the command on the editor, counting the transactions it dispatches. */
function run(editor, command) {
  let transactions = [];
  let result = command(editor.state, (tr) => {
    transactions.push(tr);
    editor.view.dispatch(tr);
  });
  return { result, transactions };
}

/** The top-level blocks: their type, op and text. */
function blocks(editor) {
  let list = [];
  editor.state.doc.forEach((node) => {
    list.push({
      type: node.type.name,
      op: node.type.name === 'proposedBlock' ? node.attrs.op : undefined,
      blockId: node.attrs.blockId,
      text: node.textContent,
    });
  });
  return list;
}

/** The ids of the suggestion marks left in the doc. */
function markIds(editor) {
  let ids = [];
  editor.state.doc.descendants((node) => {
    for (let mark of node.marks) {
      if (mark.attrs.id) {
        ids.push(`${mark.type.name}:${mark.attrs.id}`);
      }
    }
  });
  return ids;
}

module('Unit | Utility | docs/suggestion-commands', function (hooks) {
  hooks.afterEach(function () {
    this.editor?.destroy();
  });

  test('findSuggestion finds the marks and blocks with an id', function (assert) {
    this.editor = buildEditor(SUGGESTIONS_HTML);
    let doc = this.editor.state.doc;

    assert.strictEqual(findSuggestion(doc, 's_000000000001').marks.length, 1);
    assert.strictEqual(findSuggestion(doc, 's_000000000003').blocks.length, 1);
    assert.strictEqual(findSuggestion(doc, 's_000000000006').blocks.length, 2);
    assert.true(isStreaming(doc, 's_000000000005'));
    assert.false(isStreaming(doc, 's_000000000003'));
  });

  test('accept an insert mark removes the mark and keeps the text', function (assert) {
    this.editor = buildEditor(MARKS_HTML);
    let { result, transactions } = run(this.editor, acceptSuggestion('s_000000000001'));

    assert.true(result);
    assert.strictEqual(transactions.length, 1, 'one transaction');
    assert.deepEqual(transactions[0].getMeta(DECISION_META), {
      id: 's_000000000001',
      decision: 'accept',
    });
    assert.strictEqual(this.editor.state.doc.textContent, 'Ship quickly slowly on Friday.');
    assert.deepEqual(markIds(this.editor), ['suggestionDelete:s_000000000002']);
  });

  test('reject an insert mark deletes the text', function (assert) {
    this.editor = buildEditor(MARKS_HTML);
    run(this.editor, rejectSuggestion('s_000000000001'));

    assert.strictEqual(this.editor.state.doc.textContent, 'Ship slowly on Friday.');
    assert.deepEqual(markIds(this.editor), ['suggestionDelete:s_000000000002']);
  });

  test('accept a delete mark deletes the text', function (assert) {
    this.editor = buildEditor(MARKS_HTML);
    run(this.editor, acceptSuggestion('s_000000000002'));

    assert.strictEqual(this.editor.state.doc.textContent, 'Ship quickly on Friday.');
    assert.deepEqual(markIds(this.editor), ['suggestionInsert:s_000000000001']);
  });

  test('reject a delete mark removes the mark and keeps the text', function (assert) {
    this.editor = buildEditor(MARKS_HTML);
    run(this.editor, rejectSuggestion('s_000000000002'));

    assert.strictEqual(this.editor.state.doc.textContent, 'Ship quickly slowly on Friday.');
    assert.deepEqual(markIds(this.editor), ['suggestionInsert:s_000000000001']);
  });

  test('accept an insert block unwraps it and its children keep their ids', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${INSERT_BLOCK_HTML}`);
    run(this.editor, acceptSuggestion('s_000000000003'));

    assert.deepEqual(blocks(this.editor), [
      { type: 'paragraph', op: undefined, blockId: 'aaaaaaaaaaaa', text: 'Intro' },
      { type: 'paragraph', op: undefined, blockId: 'bbbbbbbbbbb1', text: 'Add a rollback step.' },
    ]);
  });

  test('reject an insert block deletes it', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${INSERT_BLOCK_HTML}`);
    run(this.editor, rejectSuggestion('s_000000000003'));

    assert.deepEqual(blocks(this.editor), [
      { type: 'paragraph', op: undefined, blockId: 'aaaaaaaaaaaa', text: 'Intro' },
    ]);
  });

  test('accept a delete block deletes it', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${DELETE_BLOCK_HTML}`);
    run(this.editor, acceptSuggestion('s_000000000004'));

    assert.deepEqual(blocks(this.editor), [
      { type: 'paragraph', op: undefined, blockId: 'aaaaaaaaaaaa', text: 'Intro' },
    ]);
  });

  test('reject a delete block unwraps it', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${DELETE_BLOCK_HTML}`);
    run(this.editor, rejectSuggestion('s_000000000004'));

    assert.deepEqual(blocks(this.editor), [
      { type: 'paragraph', op: undefined, blockId: 'aaaaaaaaaaaa', text: 'Intro' },
      { type: 'paragraph', op: undefined, blockId: 'ccccccccccc1', text: 'Remove the old checklist.' },
    ]);
  });

  test('a replaced block is accepted in one transaction: the old one goes, the new one stays', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${REPLACED_BLOCK_HTML}`);
    let { transactions } = run(this.editor, acceptSuggestion('s_000000000006'));

    assert.strictEqual(transactions.length, 1);
    assert.deepEqual(blocks(this.editor), [
      { type: 'paragraph', op: undefined, blockId: 'aaaaaaaaaaaa', text: 'Intro' },
      { type: 'paragraph', op: undefined, blockId: 'eeeeeeeeeee2', text: 'New wording.' },
    ]);
  });

  test('a replaced block is rejected in one transaction: the old one stays, the new one goes', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${REPLACED_BLOCK_HTML}`);
    let { transactions } = run(this.editor, rejectSuggestion('s_000000000006'));

    assert.strictEqual(transactions.length, 1);
    assert.deepEqual(blocks(this.editor), [
      { type: 'paragraph', op: undefined, blockId: 'aaaaaaaaaaaa', text: 'Intro' },
      { type: 'paragraph', op: undefined, blockId: 'eeeeeeeeeee1', text: 'Old wording.' },
    ]);
  });

  test('a streaming block cannot be accepted but can be rejected', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${STREAMING_BLOCK_HTML}`);
    let accepted = run(this.editor, acceptSuggestion('s_000000000005'));

    assert.false(accepted.result);
    assert.strictEqual(accepted.transactions.length, 0);
    assert.strictEqual(blocks(this.editor).length, 2, 'nothing changed');

    let rejected = run(this.editor, rejectSuggestion('s_000000000005'));
    assert.true(rejected.result);
    assert.deepEqual(blocks(this.editor), [
      { type: 'paragraph', op: undefined, blockId: 'aaaaaaaaaaaa', text: 'Intro' },
    ]);
  });

  test('an unknown id changes nothing', function (assert) {
    this.editor = buildEditor(SUGGESTIONS_HTML);
    let { result, transactions } = run(this.editor, acceptSuggestion('s_999999999999'));

    assert.false(result);
    assert.strictEqual(transactions.length, 0);
  });

  test('edit accepts an insert block and puts the cursor at the start of its content', function (assert) {
    this.editor = buildEditor(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${INSERT_BLOCK_HTML}`);
    run(this.editor, editSuggestion('s_000000000003'));

    let { $from, empty } = this.editor.state.selection;
    assert.true(empty);
    assert.strictEqual($from.parent.attrs.blockId, 'bbbbbbbbbbb1');
    assert.strictEqual($from.parentOffset, 0);
  });
});
