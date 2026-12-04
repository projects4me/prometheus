import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { find, render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { buildDocYDoc } from 'prometheus/tests/helpers/doc-ydoc';
import {
  DELETE_BLOCK_HTML,
  INSERT_BLOCK_HTML,
  MARKS_HTML,
  REPLACED_BLOCK_HTML,
  STREAMING_BLOCK_HTML,
  SUGGESTIONS_HTML,
} from 'prometheus/tests/helpers/doc-suggestions';

const CONTENT = '[data-test-docs-editor] [contenteditable]';
const BLOCK = '[data-test-suggestion-block]';

module('Integration | Component | docs/editor suggestions', function (hooks) {
  setupRenderingTest(hooks);

  async function show(context, html, editable = false) {
    context.ydoc = buildDocYDoc(html);
    context.editable = editable;
    await render(
      hbs`<Docs::Editor @ydoc={{this.ydoc}} @editable={{this.editable}} />`,
    );
  }

  hooks.afterEach(function () {
    this.ydoc?.destroy();
  });

  test('the suggestion marks show as inserted and deleted text with who suggested it', async function (assert) {
    await show(this, MARKS_HTML);

    assert.dom(`${CONTENT} ins[data-suggestion-id]`).hasText('quickly');
    assert
      .dom(`${CONTENT} ins[data-suggestion-id]`)
      .hasAttribute('title', 'Clio suggests adding this.');
    assert.dom(`${CONTENT} del[data-suggestion-id]`).hasText('slowly');
    assert
      .dom(`${CONTENT} del[data-suggestion-id]`)
      .hasAttribute('title', 'Clio suggests removing this.')
      .hasAttribute('tabindex', '0');
  });

  test('the marks name the asker when the user is known', async function (assert) {
    let store = this.owner.lookup('service:store');
    store.push({
      data: { id: '7', type: 'user', attributes: { name: 'Sam Lee' } },
    });
    await show(this, MARKS_HTML);

    assert
      .dom(`${CONTENT} ins[data-suggestion-id]`)
      .hasAttribute('title', 'Clio suggests adding this. Asked by Sam Lee.');
  });

  test('an insert block is a card with its header, asker and reason', async function (assert) {
    await show(this, INSERT_BLOCK_HTML);

    assert.dom(BLOCK).hasAttribute('data-op', 'insert');
    assert.dom('[data-test-suggestion-title]').hasText('Clio suggests adding');
    assert.dom(`${BLOCK} p`).hasText('Add a rollback step.');
    assert
      .dom('[data-test-suggestion-reason]')
      .hasText('The plan lacks a rollback step.');
    assert.dom('[data-test-suggestion-actions]').exists('the actions slot');
    assert.dom(BLOCK).doesNotHaveAttribute('data-streaming');
  });

  test('a delete block says it suggests removing', async function (assert) {
    await show(this, DELETE_BLOCK_HTML);

    assert.dom(BLOCK).hasAttribute('data-op', 'delete');
    assert
      .dom('[data-test-suggestion-title]')
      .hasText('Clio suggests removing');
  });

  test('a streaming block says Clio is writing, and goes back to its header when streaming stops', async function (assert) {
    await show(this, STREAMING_BLOCK_HTML);

    assert.dom('[data-test-suggestion-title]').hasText('Clio is writing…');
    assert.dom(BLOCK).hasAttribute('data-streaming');
    assert.dom(BLOCK).hasAttribute('aria-busy', 'true');

    let editor = find(CONTENT).editor;
    editor.view.dispatch(
      editor.state.tr.setNodeMarkup(0, undefined, {
        ...editor.state.doc.firstChild.attrs,
        streaming: false,
      }),
    );
    await settled();
    assert.dom('[data-test-suggestion-title]').hasText('Clio suggests adding');
    assert.dom(BLOCK).doesNotHaveAttribute('data-streaming');
  });

  test('a replaced block shows its delete and insert blocks together', async function (assert) {
    await show(this, REPLACED_BLOCK_HTML);

    assert.dom(BLOCK).exists({ count: 2 });
    assert.dom(`${BLOCK}[data-op="delete"]`).includesText('Old wording.');
    assert.dom(`${BLOCK}[data-op="insert"]`).includesText('New wording.');
  });

  test('a doc with every kind renders them all, editable too', async function (assert) {
    await show(this, SUGGESTIONS_HTML, true);

    assert.dom(`${CONTENT} ins`).exists({ count: 1 });
    assert.dom(`${CONTENT} del`).exists({ count: 1 });
    assert.dom(BLOCK).exists({ count: 5 });
  });
});
