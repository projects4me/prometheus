import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, settled, waitFor } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/inline-editable', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.noop = () => {};
    });

    test('shows the translated empty text and an edit surface', async function (assert) {
        await render(hbs`<AppUi::InlineEditable @value="" @label="Title" @onSave={{this.noop}}><:display>x</:display></AppUi::InlineEditable>`);
        assert.dom('.app-ui-inline-editable__empty-hint').hasText('Not set');
        assert.dom('.app-ui-inline-editable__surface').hasAttribute('role', 'button');
    });

    test('has no edit surface role when disabled', async function (assert) {
        await render(hbs`<AppUi::InlineEditable @value="a" @disabled={{true}} @onSave={{this.noop}}><:display>a</:display></AppUi::InlineEditable>`);
        assert.dom('.app-ui-inline-editable__surface').doesNotHaveAttribute('role');
        assert.dom('.app-ui-inline-editable__edit-hint').doesNotExist();
    });

    test('editing shows the toolbar; saving marks the row busy and locked', async function (assert) {
        let release;
        this.save = () => new Promise((resolve) => { release = resolve; });
        await render(hbs`<AppUi::InlineEditable @value="a" @onSave={{this.save}}><:display>a</:display><:edit as |f|><input value={{f.value}} aria-label="Title" /></:edit></AppUi::InlineEditable>`);
        await click('.app-ui-inline-editable__surface');
        assert.dom('[data-test-inline-editable-editing]').exists();

        let saving = click('.app-ui-inline-editable__trigger');
        await waitFor('[data-test-inline-editable-editing][aria-busy]');
        assert.dom('[data-test-inline-editable-editing]').hasClass('app-ui-inline-editable__edit-row--saving').hasAttribute('aria-busy', 'true');
        release();
        await saving;
        await settled();
        assert.dom('[data-test-inline-editable-editing]').doesNotExist();
    });

    test('an error message marks the editing row invalid', async function (assert) {
        this.save = this.noop;
        await render(hbs`<AppUi::InlineEditable @value="a" @message="Required" @onSave={{this.save}}><:display>a</:display><:edit as |f|><input value={{f.value}} aria-label="Title" /></:edit></AppUi::InlineEditable>`);
        await click('.app-ui-inline-editable__surface');
        assert.dom('[data-test-inline-editable-editing]').hasClass('app-ui-inline-editable__edit-row--invalid');
    });

    test('an explicit empty text overrides the default', async function (assert) {
        await render(hbs`<AppUi::InlineEditable @value="" @emptyText="Nothing" @onSave={{this.noop}}><:display>x</:display></AppUi::InlineEditable>`);
        assert.dom('.app-ui-inline-editable__empty-hint').hasText('Nothing');
    });
});
