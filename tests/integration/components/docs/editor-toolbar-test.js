import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | docs/editor-toolbar', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(function () {
    this.calls = [];
    this.onCommand = (name, level) => this.calls.push([name, level]);
    this.active = { bold: true };
  });

  test('shows a labelled button for every format, pressed when active', async function (assert) {
    await render(
      hbs`<Docs::EditorToolbar @active={{this.active}} @onCommand={{this.onCommand}} />`,
    );

    assert.dom('[data-test-docs-editor-toolbar] [data-test-docs-format]').exists({ count: 12 });
    assert
      .dom('[data-test-docs-format="diagram"]')
      .hasAttribute('aria-label', 'Diagram');
    assert
      .dom('[data-test-docs-format="bold"]')
      .hasAttribute('aria-label', 'Bold')
      .hasAttribute('aria-pressed', 'true');
    assert
      .dom('[data-test-docs-format="italic"]')
      .hasAttribute('aria-pressed', 'false');
    assert
      .dom('[data-test-docs-format="heading2"]')
      .hasAttribute('aria-label', 'Heading 2');
  });

  test('sends the command, and the level for a heading', async function (assert) {
    await render(
      hbs`<Docs::EditorToolbar @active={{this.active}} @onCommand={{this.onCommand}} />`,
    );

    await click('[data-test-docs-format="italic"]');
    await click('[data-test-docs-format="heading3"]');
    await click('[data-test-docs-format="table"]');

    assert.deepEqual(this.calls, [
      ['italic', undefined],
      ['heading', 3],
      ['table', undefined],
    ]);
  });
});
