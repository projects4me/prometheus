import { module, test } from 'qunit';
import * as Y from 'yjs';
import { Editor } from '@tiptap/core';
import Collaboration from '@tiptap/extension-collaboration';
import { Transform } from '@tiptap/pm/transform';
import {
  updateYFragment,
  yXmlFragmentToProseMirrorRootNode,
} from 'y-prosemirror';
import { EDITOR_FIELD } from 'deltos';
import { BlockIdNormalizer } from 'prometheus/utils/docs/editor-extensions';
import { ImplicitAccept } from 'prometheus/utils/docs/implicit-accept';
import {
  acceptSuggestion,
  editSuggestion,
  rejectSuggestion,
} from 'prometheus/utils/docs/suggestion-commands';
import { testExtensions } from 'prometheus/tests/helpers/doc-editor-state';
import { buildDocYDoc } from 'prometheus/tests/helpers/doc-ydoc';

/**
 * aprom-5405: a Clio Review's `replaceText` written by the collab server (hermes `agent-write`, y-prosemirror's
 * fragment update) must reach the editor intact, and deciding it must only touch the suggestion. The suggestion
 * marks overlap (`excludes: ''`), so y-prosemirror keys them by a hash (`suggestionDelete--<hash>`); an editor on a
 * y-prosemirror that cannot read those keys dropped the whole paragraph from the Y.Doc.
 */

const ID = 's_000000000009';
const FIRST =
  'There are multiple ways an actor can authenticate with the application.';
const SECOND = 'These are listed below.';
const REPLACEMENT = 'They are listed below:';
const HTML = `<p data-block-id="fflmr13j4n53">${FIRST} ${SECOND}</p><p data-block-id="bbbbbbbbbbbb"></p>`;

/** Syncs two Y.Docs both ways, as the collab provider does. */
function link(a, b) {
  a.on('update', (update, origin) => {
    if (origin !== b) {
      Y.applyUpdate(b, update, a);
    }
  });
  b.on('update', (update, origin) => {
    if (origin !== a) {
      Y.applyUpdate(a, update, b);
    }
  });
}

/** The editor content of a Y.Doc as a ProseMirror doc. */
function yDocContent(ydoc, schema) {
  return yXmlFragmentToProseMirrorRootNode(
    ydoc.getXmlFragment(EDITOR_FIELD),
    schema,
  );
}

/**
 * What the collab server does for a Review's `replaceText` of "These are listed below." (proposal-transform, then
 * agent-write): the old text gets a delete mark, the new text follows it with an insert mark, one suggestion id, and
 * the doc is written back with y-prosemirror's fragment update.
 * Mirrors hermes/collab/src/intents/proposal-transform.js and agent-write.js (`updateYFragment(document, fragment,
 * target, { mapping: new Map(), isOMark: new Map() })`); keep it in step if the server changes.
 */
function writeReplaceText(server, schema) {
  let doc = yDocContent(server, schema);
  let from = 1 + doc.firstChild.textContent.indexOf(SECOND);
  let to = from + SECOND.length;
  let attrs = {
    id: ID,
    source: 'agent',
    authorId: '9',
    actedFor: '7',
    requestId: '3',
    createdAt: '2026-12-04T10:00:00.000Z',
  };
  let marks = doc.resolve(from).marks();
  let tr = new Transform(doc);
  tr.addMark(from, to, schema.marks.suggestionDelete.create(attrs));
  tr.insert(
    to,
    schema.text(REPLACEMENT, [
      ...marks,
      schema.marks.suggestionInsert.create(attrs),
    ]),
  );
  server.transact(() => {
    updateYFragment(server, server.getXmlFragment(EDITOR_FIELD), tr.doc, {
      mapping: new Map(),
      isOMark: new Map(),
    });
  }, 'agent:1');
}

/** The ids of the suggestion marks in the doc. */
function suggestionIds(doc) {
  let ids = new Set();
  doc.descendants((node) => {
    for (let mark of node.marks) {
      if (mark.attrs.id) {
        ids.add(mark.attrs.id);
      }
    }
  });
  return [...ids];
}

module('Unit | Utility | docs/review replace text', function (hooks) {
  hooks.beforeEach(function () {
    this.client = buildDocYDoc(HTML);
    this.server = new Y.Doc();
    Y.applyUpdate(this.server, Y.encodeStateAsUpdate(this.client));
    link(this.client, this.server);
    this.editor = new Editor({
      extensions: [
        ...testExtensions(),
        Collaboration.configure({ document: this.client, field: EDITOR_FIELD }),
        BlockIdNormalizer,
        ImplicitAccept,
      ],
    });
    writeReplaceText(this.server, this.editor.schema);

    /** The first paragraph's text in the editor and on the server, which must agree. */
    this.paragraph = (assert) => {
      let server = yDocContent(this.server, this.editor.schema);
      let editor = this.editor.state.doc;
      assert.strictEqual(
        server.firstChild.attrs.blockId,
        'fflmr13j4n53',
        'the reviewed paragraph is still on the server',
      );
      assert.strictEqual(
        editor.firstChild.textContent,
        server.firstChild.textContent,
        'the editor and the server agree',
      );
      return server.firstChild.textContent;
    };
    this.decide = (command) =>
      this.editor.commands.command(({ state, dispatch }) =>
        command(ID)(state, dispatch),
      );
  });

  hooks.afterEach(function () {
    this.editor.destroy();
    this.client.destroy();
    this.server.destroy();
  });

  test('the suggestion reaches the editor and the paragraph stays', function (assert) {
    assert.strictEqual(
      this.paragraph(assert),
      `${FIRST} ${SECOND}${REPLACEMENT}`,
    );
    assert.deepEqual(suggestionIds(this.editor.state.doc), [ID]);
    assert.deepEqual(
      suggestionIds(yDocContent(this.server, this.editor.schema)),
      [ID],
      'the suggestion marks are still on the server',
    );
  });

  test('accept replaces only the suggested text', function (assert) {
    this.decide(acceptSuggestion);

    assert.strictEqual(this.paragraph(assert), `${FIRST} ${REPLACEMENT}`);
    assert.deepEqual(suggestionIds(this.editor.state.doc), []);
  });

  test('reject keeps the original text', function (assert) {
    this.decide(rejectSuggestion);

    assert.strictEqual(this.paragraph(assert), `${FIRST} ${SECOND}`);
    assert.deepEqual(suggestionIds(this.editor.state.doc), []);
  });

  test('edit accepts only the suggested text', function (assert) {
    this.decide(editSuggestion);

    assert.strictEqual(this.paragraph(assert), `${FIRST} ${REPLACEMENT}`);
  });

  test('typing inside the replacement accepts it with the edit', function (assert) {
    let pos = 1 + this.editor.state.doc.firstChild.textContent.indexOf('They');
    this.editor.view.dispatch(this.editor.state.tr.insertText('X', pos + 2));

    assert.strictEqual(
      this.paragraph(assert),
      `${FIRST} ThXey are listed below:`,
    );
  });

  test('typing in the paragraph below leaves the suggestion alone', function (assert) {
    let pos = this.editor.state.doc.firstChild.nodeSize + 1;
    this.editor.view.dispatch(this.editor.state.tr.insertText('New', pos));

    assert.strictEqual(
      this.paragraph(assert),
      `${FIRST} ${SECOND}${REPLACEMENT}`,
    );
    assert.deepEqual(suggestionIds(this.editor.state.doc), [ID]);
  });
});
