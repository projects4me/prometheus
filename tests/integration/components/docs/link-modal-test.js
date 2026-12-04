import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, fillIn, blur, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

const URL_INPUT = '[data-field="docs-link-url"] input';
const SAVE = '[data-btn="save"]';

module('Integration | Component | docs/link-modal', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(function () {
    this.saved = [];
    this.removed = 0;
    this.closed = 0;
    this.href = '';
    this.onSave = (url) => this.saved.push(url);
    this.onRemove = () => this.removed++;
    this.onClose = () => this.closed++;
  });

  const open = () =>
    render(
      hbs`<Docs::LinkModal @href={{this.href}} @onSave={{this.onSave}} @onRemove={{this.onRemove}} @onClose={{this.onClose}} />`,
    );

  test('accepts http, https and mailto links only', async function (assert) {
    await open();
    assert.dom(SAVE).isDisabled('empty URL');

    await fillIn(URL_INPUT, 'javascript:alert(1)');
    await blur(URL_INPUT);
    assert.dom(SAVE).isDisabled();
    assert
      .dom('[data-field-text="message"]')
      .hasText('Enter an http, https or mailto link.');

    await fillIn(URL_INPUT, 'mailto:team@example.com');
    assert.dom(SAVE).isNotDisabled();
    await fillIn(URL_INPUT, ' https://example.com/a ');
    await click(SAVE);

    assert.deepEqual(this.saved, ['https://example.com/a']);
    await waitUntil(() => this.closed === 1);
    assert.strictEqual(this.closed, 1, 'the modal closes');
  });

  test('Remove link only shows for an existing link', async function (assert) {
    await open();
    assert.dom('[data-btn="left"]').doesNotExist();
  });

  test('Remove link removes it and closes', async function (assert) {
    this.href = 'https://example.com';
    await open();
    assert.dom(URL_INPUT).hasValue('https://example.com');

    await click('[data-btn="left"]');

    assert.strictEqual(this.removed, 1);
    await waitUntil(() => this.closed === 1);
    assert.strictEqual(this.closed, 1);
  });
});
