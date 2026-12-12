import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import * as Y from 'yjs';
import { Editor } from '@tiptap/core';
import Collaboration from '@tiptap/extension-collaboration';
import { EDITOR_FIELD, editorExtensions, renderContent } from 'deltos';
import { buildDocYDoc } from 'prometheus/tests/helpers/doc-ydoc';

const CONTENT = '[data-test-docs-editor] [contenteditable]';
const PREVIEW = `${CONTENT} [data-test-docs-diagram-preview]`;
const DIAGRAM = '<pre data-type="diagram" data-block-id="dddddddddddd">graph TD\n  Alpha --&gt; Beta</pre>';

/** The Tiptap editor Docs::Editor rendered */
function renderedEditor() {
  return document.querySelector(CONTENT).editor;
}

/** The position just inside the end of the first diagram's source. */
function sourceEnd(editor) {
  let end = null;
  editor.state.doc.descendants((node, pos) => {
    if (end === null && node.type.name === 'diagram') {
      end = pos + 1 + node.content.size;
    }
    return end === null;
  });
  return end;
}

/**
 * Keeps two Y.Docs in sync, as two clients of the collab server; returns the function that stops it.
 */
function connect(a, b) {
  let toB = (update, origin) => origin !== b && Y.applyUpdate(b, update, a);
  let toA = (update, origin) => origin !== a && Y.applyUpdate(a, update, b);
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a), a);
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b), b);
  a.on('update', toB);
  b.on('update', toA);
  return () => {
    a.off('update', toB);
    b.off('update', toA);
  };
}

module('Integration | Component | docs/editor diagrams', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(function () {
    this.ydoc = buildDocYDoc(`<p data-block-id="aaaaaaaaaaaa">Intro</p>${DIAGRAM}`);
  });

  hooks.afterEach(function () {
    this.other?.destroy();
    this.disconnect?.();
    this.otherDoc?.destroy();
    this.ydoc.destroy();
  });

  test('draws a diagram block with Mermaid, read-only too', async function (assert) {
    await render(hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{false}} />`);

    assert.dom(`${PREVIEW} svg`).exists('Mermaid drew the diagram');
    assert.dom(PREVIEW).includesText('Alpha');
    assert.dom(`${CONTENT} [data-test-docs-diagram-toggle]`).isNotVisible('no toggle in a read-only editor');
    assert.dom(`${CONTENT} [data-test-docs-diagram-source]`).isNotVisible();
  });

  test('editing the source draws it again and writes it into the Y.Doc; a broken source shows the error', async function (assert) {
    await render(hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{true}} />`);

    await click(`${CONTENT} [data-test-docs-diagram-toggle]`);
    assert.dom(`${CONTENT} [data-test-docs-diagram-source]`).isVisible();

    let editor = renderedEditor();
    editor.view.dispatch(editor.state.tr.insertText('\n  Beta --> Gamma', sourceEnd(editor)));
    await settled();
    assert.dom(PREVIEW).includesText('Gamma', 'drawn again');
    assert.true(renderContent(this.ydoc).plainText.includes('Beta --> Gamma'), 'the source is in the Y.Doc');

    editor.view.dispatch(editor.state.tr.insertText('\n  Gamma -->', sourceEnd(editor)));
    await settled();
    assert.dom(`${PREVIEW} [data-test-callout="danger"]`).exists('the error shows in place');
    assert.dom(`${CONTENT} [data-test-docs-diagram-source]`).isVisible().includesText('Gamma -->');
  });

  test('a collaborator editing the source redraws the diagram here', async function (assert) {
    await render(hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{true}} />`);
    this.otherDoc = new Y.Doc();
    this.disconnect = connect(this.ydoc, this.otherDoc);
    this.other = new Editor({
      extensions: [...editorExtensions(), Collaboration.configure({ document: this.otherDoc, field: EDITOR_FIELD })],
    });
    await settled();

    this.other.view.dispatch(this.other.state.tr.insertText('\n  Beta --> Delta', sourceEnd(this.other)));
    await settled();

    assert.dom(PREVIEW).includesText('Delta', 'the remote edit is drawn');
    assert.dom(`${CONTENT} [data-test-docs-diagram]`).hasAttribute('data-mode', 'view', 'the source stays closed here');
  });

  test('the toolbar Diagram button inserts a diagram block with its source open', async function (assert) {
    this.ydoc.destroy();
    this.ydoc = buildDocYDoc('<p data-block-id="aaaaaaaaaaaa">Intro</p>');
    await render(hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{true}} />`);
    renderedEditor().commands.focus('end');

    await click('[data-test-docs-format="diagram"]');

    assert.dom(`${CONTENT} [data-test-docs-diagram]`).hasAttribute('data-mode', 'edit');
    assert.dom('[data-test-docs-format="diagram"]').hasAttribute('aria-pressed', 'true');
    assert.dom(PREVIEW).hasText('Empty diagram. Write its Mermaid source.');
  });
});
