import { module, test } from 'qunit';
import { click, settled } from '@ember/test-helpers';
import { Editor } from '@tiptap/core';
import { diagramExtensions } from 'prometheus/utils/docs/diagram-view';
import { testExtensions } from 'prometheus/tests/helpers/doc-editor-state';

const DIAGRAM = '<pre data-type="diagram" data-block-id="dddddddddddd">graph TD; Alpha--&gt;Beta</pre>';
const INTL = { t: (key, values) => (values?.reason ? `${key}: ${values.reason}` : key) };

/** The first node of the type in the doc, with its position. */
function findNode(editor, name) {
  let found = null;
  editor.state.doc.descendants((node, pos) => {
    if (!found && node.type.name === name) {
      found = { node, pos };
    }
    return !found;
  });
  return found;
}

/** Types text the way the keyboard does, so input rules run. */
function typeText(editor, text) {
  for (let char of text) {
    let { from, to } = editor.state.selection;
    let handled = editor.view.someProp('handleTextInput', (handler) =>
      handler(editor.view, from, to, char),
    );
    if (!handled) {
      editor.view.dispatch(editor.state.tr.insertText(char, from, to));
    }
  }
}

module('Unit | Utility | docs/diagram-view', function (hooks) {
  hooks.beforeEach(function () {
    this.element = document.createElement('div');
    document.querySelector('#ember-testing').append(this.element);
    this.drawn = [];
    this.renderer = (source) => {
      this.drawn.push(source);
      return Promise.resolve(`<svg data-source="${source.length}"><text>${source}</text></svg>`);
    };
    this.build = (content, { editable = true } = {}) => {
      this.editor = new Editor({
        element: this.element,
        editable,
        content,
        extensions: diagramExtensions(testExtensions(), {
          intl: INTL,
          render: (source) => this.renderer(source),
          renderDelay: 0,
        }),
      });
      return this.editor;
    };
    this.diagram = () => this.element.querySelector('[data-test-docs-diagram]');
  });

  hooks.afterEach(function () {
    this.editor?.destroy();
    this.element.remove();
  });

  test('draws the diagram from its source, with the source hidden', async function (assert) {
    this.build(`<p>Intro</p>${DIAGRAM}`);
    await settled();

    assert.deepEqual(this.drawn, ['graph TD; Alpha-->Beta']);
    assert.dom(this.diagram()).hasAttribute('data-mode', 'view');
    assert.dom('[data-test-docs-diagram-preview] svg', this.element).exists();
    assert.dom('[data-test-docs-diagram-preview] [role="img"]', this.element).hasAttribute('aria-label', 'components.docs.diagram.label');
    assert.dom('[data-test-docs-diagram-source]', this.element).isNotVisible();
    assert.dom('[data-test-docs-diagram-toggle]', this.element).hasText('components.docs.diagram.editSource');
  });

  test('the toggle opens the source with the caret in it, and closes it with the caret after the block', async function (assert) {
    let editor = this.build(`${DIAGRAM}<p>After</p>`);
    await settled();

    await click(this.element.querySelector('[data-test-docs-diagram-toggle]'));
    let { node, pos } = findNode(editor, 'diagram');
    assert.dom(this.diagram()).hasAttribute('data-mode', 'edit');
    assert.dom('[data-test-docs-diagram-source]', this.element).isVisible();
    assert.dom('[data-test-docs-diagram-toggle]', this.element)
      .hasText('components.docs.diagram.showDiagram')
      .hasAttribute('aria-pressed', 'true');
    assert.strictEqual(editor.state.selection.from, pos + 1 + node.content.size, 'the caret is at the end of the source');

    await click(this.element.querySelector('[data-test-docs-diagram-toggle]'));
    assert.dom(this.diagram()).hasAttribute('data-mode', 'view');
    assert.strictEqual(editor.state.selection.$from.parent.textContent, 'After', 'the caret moved after the block');
  });

  test('an edited source is drawn again; a late result of an older source is dropped', async function (assert) {
    let editor = this.build(DIAGRAM);
    await settled();
    let resolvers = [];
    this.renderer = (source) => new Promise((resolve) => resolvers.push(() => resolve(`<svg><text>${source}</text></svg>`)));

    let { node, pos } = findNode(editor, 'diagram');
    editor.view.dispatch(editor.state.tr.insertText('X', pos + 1 + node.content.size));
    await new Promise((resolve) => setTimeout(resolve, 10));
    let { node: next, pos: at } = findNode(editor, 'diagram');
    editor.view.dispatch(editor.state.tr.insertText('Y', at + 1 + next.content.size));
    await new Promise((resolve) => setTimeout(resolve, 10));

    assert.strictEqual(resolvers.length, 2, 'each rested source is drawn');
    resolvers[1]();
    resolvers[0]();
    await settled();
    assert.dom('[data-test-docs-diagram-preview] text', this.element).hasText('graph TD; Alpha-->BetaXY');
  });

  test('a render error shows in place, with the source kept and shown', async function (assert) {
    this.renderer = () => Promise.reject(new Error('Parse error on line 1'));
    let editor = this.build(DIAGRAM);
    await settled();

    assert.dom(this.diagram()).hasAttribute('data-error');
    assert.dom('[data-test-docs-diagram-preview] [data-test-callout="danger"]', this.element)
      .hasAttribute('role', 'alert')
      .hasText('components.docs.diagram.error: Parse error on line 1');
    assert.dom('[data-test-docs-diagram-source]', this.element).isVisible().hasText('graph TD; Alpha-->Beta');
    assert.strictEqual(findNode(editor, 'diagram').node.textContent, 'graph TD; Alpha-->Beta', 'the source is kept');

    this.renderer = (source) => Promise.resolve(`<svg><text>${source}</text></svg>`);
    let { node, pos } = findNode(editor, 'diagram');
    editor.view.dispatch(editor.state.tr.insertText(';', pos + 1 + node.content.size));
    await settled();
    assert.dom(this.diagram()).doesNotHaveAttribute('data-error', 'a fixed source clears the error');
    assert.dom('[data-test-docs-diagram-preview] svg', this.element).exists();
  });

  test('an empty diagram opens with its source and says it is empty, without drawing', async function (assert) {
    this.build('<pre data-type="diagram"></pre>');
    await settled();

    assert.deepEqual(this.drawn, []);
    assert.dom(this.diagram()).hasAttribute('data-mode', 'edit');
    assert.dom('[data-test-docs-diagram-preview]', this.element).hasText('components.docs.diagram.empty');
  });

  test('read-only: the diagram shows closed even when empty', async function (assert) {
    this.build('<pre data-type="diagram"></pre>', { editable: false });
    await settled();

    assert.dom(this.diagram()).hasAttribute('data-mode', 'view');
  });

  test('the editor going read-only closes an open source; going editable reopens an empty one', async function (assert) {
    let editor = this.build('<pre data-type="diagram"></pre>');
    await settled();
    assert.dom(this.diagram()).hasAttribute('data-mode', 'edit');

    editor.setEditable(false);
    assert.dom(this.diagram()).hasAttribute('data-mode', 'view');

    editor.setEditable(true);
    assert.dom(this.diagram()).hasAttribute('data-mode', 'edit');
  });

  test('a failed render is tried again on the next update, even with the same source', async function (assert) {
    let fail = true;
    let renderer = this.renderer;
    this.renderer = (source) => {
      if (fail) {
        fail = false;
        this.drawn.push(source);
        return Promise.reject(new Error('Failed to fetch dynamically imported module'));
      }
      return renderer(source);
    };
    let editor = this.build(`${DIAGRAM}<p>After</p>`);
    await settled();
    assert.dom(this.diagram()).hasAttribute('data-error');

    // a remote change to the block that leaves its source as it was updates the node view
    let { node, pos } = findNode(editor, 'diagram');
    editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, null, { ...node.attrs, blockId: 'eeeeeeeeeeee' }));
    await settled();

    assert.strictEqual(this.drawn.length, 2);
    assert.dom(this.diagram()).doesNotHaveAttribute('data-error');
    assert.dom('[data-test-docs-diagram-preview] svg', this.element).exists();
  });

  test('moving the caret into the diagram opens its source', async function (assert) {
    let editor = this.build(`<p>Before</p>${DIAGRAM}`);
    await settled();

    let { pos } = findNode(editor, 'diagram');
    editor.commands.setTextSelection(pos + 2);
    assert.dom(this.diagram()).hasAttribute('data-mode', 'edit');
  });

  test('```mermaid on an empty line makes a diagram block; another fence still makes a code block', async function (assert) {
    let editor = this.build('<p></p>');
    editor.commands.focus('end');
    typeText(editor, '```mermaid ');
    assert.strictEqual(editor.state.doc.firstChild.type.name, 'diagram');
    assert.strictEqual(editor.state.doc.firstChild.textContent, '');

    editor.commands.setContent('<p></p>');
    editor.commands.focus('end');
    typeText(editor, '```js ');
    assert.strictEqual(editor.state.doc.firstChild.type.name, 'codeBlock');
    assert.strictEqual(editor.state.doc.firstChild.attrs.language, 'js');
  });

  test('insertDiagram turns an empty line into a diagram, or adds one after the current block', async function (assert) {
    let editor = this.build('<p>Text</p><p></p>');
    editor.commands.focus('end');
    editor.commands.insertDiagram();
    assert.deepEqual(
      editor.getJSON().content.map((node) => node.type),
      ['paragraph', 'diagram'],
    );

    editor.commands.setContent('<p>Text</p>');
    editor.commands.setTextSelection(3);
    editor.commands.insertDiagram();
    assert.deepEqual(
      editor.getJSON().content.map((node) => node.type),
      ['paragraph', 'diagram'],
    );
    assert.strictEqual(editor.state.selection.$from.parent.type.name, 'diagram', 'the caret is in the new diagram');
    await settled();
    assert.dom(this.diagram()).hasAttribute('data-mode', 'edit');
  });
});
