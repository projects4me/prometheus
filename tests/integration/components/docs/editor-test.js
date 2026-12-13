import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import {
  clearRender,
  click,
  fillIn,
  find,
  render,
  settled,
} from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import * as Y from 'yjs';
import { BLOCK_ID_ATTRIBUTE, editorJson, renderContent } from 'deltos';
import { buildDocYDoc } from 'prometheus/tests/helpers/doc-ydoc';

const CONTENT = '[data-test-docs-editor] [contenteditable]';

/** The Tiptap editor Docs::Editor rendered (Tiptap keeps it on its view's element) */
function renderedEditor() {
  return find(CONTENT).editor;
}

/** The block ids of the Y.Doc's editor fragment, in document order */
function blockIds(ydoc) {
  return editorJson(ydoc).content.map(
    (node) => node.attrs?.[BLOCK_ID_ATTRIBUTE] ?? null,
  );
}

module('Integration | Component | docs/editor', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(function () {
    this.ydoc = buildDocYDoc('<p data-block-id="aaaaaaaaaaaa">Hello</p>');
  });

  hooks.afterEach(function () {
    this.ydoc.destroy();
  });

  test('shows the Y.Doc content and writes edits into it', async function (assert) {
    this.editable = true;
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{this.editable}} />`,
    );

    assert.dom(CONTENT).hasText('Hello');
    assert.dom(CONTENT).hasAttribute('contenteditable', 'true');
    assert.dom(CONTENT).hasAttribute('aria-label', 'Doc content');

    renderedEditor().chain().focus('end').insertContent(' world').run();
    await settled();

    assert.strictEqual(
      renderContent(this.ydoc).plainText.trim(),
      'Hello world',
      'the edit is in the Y.Doc',
    );
  });

  test('undo reverts the last edit through Collaboration', async function (assert) {
    this.editable = true;
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{this.editable}} />`,
    );
    let editor = renderedEditor();

    editor.chain().focus('end').insertContent('!').run();
    assert.strictEqual(renderContent(this.ydoc).plainText.trim(), 'Hello!');

    editor.commands.undo();
    await settled();

    assert.strictEqual(
      renderContent(this.ydoc).plainText.trim(),
      'Hello',
      'the edit is undone in the Y.Doc',
    );
    assert.dom(CONTENT).hasText('Hello');
  });

  test('a new block gets its own block id and existing ids are kept', async function (assert) {
    this.editable = true;
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{this.editable}} />`,
    );
    let editor = renderedEditor();

    editor.chain().focus('end').splitBlock().insertContent('Second').run();
    await settled();

    let ids = blockIds(this.ydoc);
    assert.strictEqual(ids.length, 2);
    assert.strictEqual(ids[0], 'aaaaaaaaaaaa', 'the first block keeps its id');
    assert.ok(/^[0-9a-z]{12}$/.test(ids[1]), 'the new block has a Deltos id');
    assert.notStrictEqual(ids[1], ids[0]);
  });

  test('read-only: not editable and never writes to the Y.Doc', async function (assert) {
    let unnormalized = buildDocYDoc('<p>No id yet</p>');
    let updates = 0;
    unnormalized.on('update', () => (updates += 1));
    this.set('ydoc2', unnormalized);
    this.set('editable', false);
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc2}} @editable={{this.editable}} />`,
    );

    assert.dom(CONTENT).hasAttribute('contenteditable', 'false');
    assert.dom(CONTENT).hasText('No id yet');
    assert.strictEqual(updates, 0, 'a read-only viewer does not normalize ids');

    this.set('editable', true);
    await settled();
    assert
      .dom(CONTENT)
      .hasAttribute('contenteditable', 'true', 'follows @editable');

    this.set('editable', false);
    await settled();
    assert.dom(CONTENT).hasAttribute('contenteditable', 'false');
    unnormalized.destroy();
  });

  test('remote changes show without being normalized by this editor', async function (assert) {
    this.editable = true;
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{this.editable}} />`,
    );
    let remote = buildDocYDoc('<p>From someone else</p>');
    let fragment = this.ydoc.getXmlFragment('default');

    // another client replaces the content: its blocks have no ids yet
    this.ydoc.transact(() => fragment.delete(0, fragment.length), 'remote');
    Y.applyUpdate(this.ydoc, Y.encodeStateAsUpdate(remote), 'remote');
    await settled();

    assert.dom(CONTENT).hasText('From someone else');
    assert.deepEqual(
      blockIds(this.ydoc),
      [null],
      'left to its author and the server',
    );
    remote.destroy();
  });

  test('another Y.Doc builds the editor anew on it', async function (assert) {
    this.editable = true;
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{this.editable}} />`,
    );
    let first = renderedEditor();
    let old = this.ydoc;
    let other = buildDocYDoc('<p data-block-id="bbbbbbbbbbbb">Other</p>');

    this.set('ydoc', other);
    await settled();

    assert.true(first.isDestroyed, 'the editor of the old Y.Doc is destroyed');
    assert.dom(CONTENT).hasText('Other');
    renderedEditor().chain().focus('end').insertContent('!').run();
    assert.strictEqual(
      renderContent(other).plainText.trim(),
      'Other!',
      'edits go into the new Y.Doc',
    );
    assert.strictEqual(
      renderContent(old).plainText.trim(),
      'Hello',
      'the old Y.Doc is left as it was',
    );
    old.destroy();
  });

  test('destroys the editor on teardown', async function (assert) {
    this.editable = true;
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{this.editable}} />`,
    );
    let editor = renderedEditor();

    await clearRender();

    assert.true(editor.isDestroyed);
  });

  test('shows the format toolbar only when editable, and formats the selection', async function (assert) {
    this.editable = true;
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{this.editable}} />`,
    );
    assert.dom('[data-test-docs-editor-toolbar]').exists();

    renderedEditor().chain().focus().selectAll().run();
    await click('[data-test-docs-format="bold"]');

    assert
      .dom('[data-test-docs-format="bold"]')
      .hasAttribute('aria-pressed', 'true');
    assert.dom(`${CONTENT} strong`).hasText('Hello');

    await click('[data-test-docs-format="table"]');
    assert.dom(`${CONTENT} table tr`).exists({ count: 3 });

    this.set('editable', false);
    await settled();
    assert.dom('[data-test-docs-editor-toolbar]').doesNotExist();
  });

  test('the link modal sets and removes a link', async function (assert) {
    this.editable = true;
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{this.editable}} />`,
    );
    renderedEditor().chain().focus().selectAll().run();

    await click('[data-test-docs-format="link"]');
    await fillIn('[data-field="docs-link-url"] input', 'https://example.com');
    await click('[data-test-docs-link-modal] [data-btn="save"]');
    // AppUi::Modal holds a test waiter until its dialog's close event: the first modal is gone before it reopens
    assert.dom('[data-test-docs-link-modal]').doesNotExist();
    assert.dom(`${CONTENT} a`).hasAttribute('href', 'https://example.com');

    renderedEditor().chain().focus().selectAll().run();
    await click('[data-test-docs-format="link"]');
    assert.dom('[data-test-docs-link-modal] [data-btn="left"]').exists('Remove shows for a link');
    await click('[data-test-docs-link-modal] [data-btn="left"]');
    assert.dom('[data-test-docs-link-modal]').doesNotExist();
    assert.dom(`${CONTENT} a`).doesNotExist();
  });
});
