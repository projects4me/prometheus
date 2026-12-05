import { module, test } from 'qunit';
import { getSchema } from '@tiptap/core';
import { generateJSON } from '@tiptap/html';
import { editorExtensions } from 'deltos';
import { noteDecorations, quoteRange } from 'prometheus/utils/docs/note-decorations';

function docFrom(html) {
  let extensions = editorExtensions();
  return getSchema(extensions).nodeFromJSON(generateJSON(html, extensions));
}

/** The first block of the doc whose block id is the id, with its position */
function blockOf(doc, blockId) {
  let found = null;
  doc.descendants((node, pos) => {
    if (!found && node.attrs?.blockId === blockId) {
      found = { node, pos };
    }
    return !found;
  });
  return found;
}

const note = (fields) => ({ id: 'n_1', blockId: 'aaaaaaaaaaaa', text: 'x', quote: null, severity: 'info', state: 'open', ...fields });

module('Unit | Utility | docs/note-decorations', function () {
  test('maps a quote of a paragraph to its positions', function (assert) {
    let doc = docFrom("<p data-block-id='aaaaaaaaaaaa'>The roles are listed.</p>");
    let { node, pos } = blockOf(doc, 'aaaaaaaaaaaa');
    let range = quoteRange(node, pos, { from: 4, to: 9 });
    assert.strictEqual(doc.textBetween(range.from, range.to), 'roles');
  });

  test('a quote past the end of the block, empty or missing has no range', function (assert) {
    let doc = docFrom("<p data-block-id='aaaaaaaaaaaa'>Short.</p>");
    let { node, pos } = blockOf(doc, 'aaaaaaaaaaaa');
    assert.strictEqual(quoteRange(node, pos, { from: 2, to: 40 }), null);
    assert.strictEqual(quoteRange(node, pos, { from: 3, to: 3 }), null);
    assert.strictEqual(quoteRange(node, pos, null), null);
  });

  test('marks the blocks of open notes only, warning winning over info', function (assert) {
    let doc = docFrom("<p data-block-id='aaaaaaaaaaaa'>One two.</p><p data-block-id='bbbbbbbbbbbb'>Three.</p><p data-block-id='cccccccccccc'>Four.</p>");
    let set = noteDecorations(doc, [
      note({ id: 'n_1', severity: 'info', quote: { from: 4, to: 7 } }),
      note({ id: 'n_2', severity: 'warning' }),
      note({ id: 'n_3', blockId: 'bbbbbbbbbbbb', state: 'resolved' }),
      note({ id: 'n_4', blockId: 'cccccccccccc', state: 'orphaned' }),
    ]);
    let decorations = set.find();
    let blocks = decorations.filter((decoration) => decoration.type.attrs['data-note-ids']);
    let quotes = decorations.filter((decoration) => decoration.type.attrs['data-note-id']);
    assert.strictEqual(blocks.length, 1);
    assert.strictEqual(blocks[0].type.attrs['data-test-note-block'], 'warning');
    assert.strictEqual(blocks[0].type.attrs['data-note-ids'], 'n_1 n_2');
    assert.strictEqual(quotes.length, 1);
    assert.strictEqual(doc.textBetween(quotes[0].from, quotes[0].to), 'two');
  });

  test('no open notes, no decorations', function (assert) {
    let doc = docFrom("<p data-block-id='aaaaaaaaaaaa'>One.</p>");
    assert.strictEqual(noteDecorations(doc, []).find().length, 0);
  });
});
