/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, find, render, triggerEvent, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { htmlSafe } from '@ember/template';

module('Integration | Component | app-ui/toast', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.closed = 0;
        this.acted = 0;
        this.set('onClose', () => this.closed++);
        this.set('onAction', () => this.acted++);
    });

    test('shows each kind with its icon and role', async function (assert) {
        this.set('kind', 'ok');
        await render(hbs`<AppUi::Toast @kind={{this.kind}} @text="Saved." @onClose={{this.onClose}} />`);

        assert.dom('[data-test-toast="ok"]').hasAttribute('role', 'status').hasClass('app-ui-toast--ok');
        assert.dom('[data-test-toast] [data-icon="check-circle"]').exists();
        assert.dom('[data-test-toast-text]').hasText('Saved.');

        this.set('kind', 'err');
        assert.dom('[data-test-toast="err"]').hasAttribute('role', 'alert');
        assert.dom('[data-test-toast] [data-icon="times-circle"]').exists();

        this.set('kind', 'info');
        assert.dom('[data-test-toast="info"]').hasAttribute('role', 'status');
        assert.dom('[data-test-toast] [data-icon="info-circle"]').exists();

        this.set('kind', 'error');
        assert.dom('[data-test-toast="err"]').exists('Messenger type names are accepted');
    });

    test('always shows the text as text, a SafeString included', async function (assert) {
        this.set('text', htmlSafe('<b data-test-injected>x</b>'));
        await render(hbs`<AppUi::Toast @text={{this.text}} @onClose={{this.onClose}} />`);

        assert.dom('[data-test-injected]').doesNotExist();
        assert.dom('[data-test-toast-text]').hasText('<b data-test-injected>x</b>');
    });

    test('a long action label keeps the text readable and the close button inside the toast', async function (assert) {
        await render(hbs`<div data-test-frame><AppUi::Toast @text="Couldn't delete." @actionLabel="Yes, delete the file and everything attached to it!" @onAction={{this.onAction}} @onClose={{this.onClose}} /></div>`);

        find('[data-test-frame]').style.width = '360px';
        // offsetWidth is the layout width, unaffected by the test container's scaling. Without the fix the text
        // collapses to a character or two; 120px is a third of the toast, room for a few words per line.
        let textWidth = find('[data-test-toast-text]').offsetWidth;
        let actionWidth = find('[data-test-toast-action]').offsetWidth;
        let toastWidth = find('[data-test-toast]').offsetWidth;
        let toast = find('[data-test-toast]').getBoundingClientRect();
        let action = find('[data-test-toast-action]').getBoundingClientRect();
        let close = find('[data-test-toast-close]').getBoundingClientRect();
        assert.ok(textWidth >= 120, `text is ${textWidth}px wide`);
        assert.ok(actionWidth <= toastWidth * 0.3, `action is ${actionWidth}px of ${toastWidth}px`);
        assert.ok(action.right <= close.left, 'action ends before the close button');
        assert.ok(close.right <= toast.right, 'close button ends inside the toast');
        assert.ok(close.left >= toast.left, 'close button starts inside the toast');
    });

    test('the close button is labelled and closes', async function (assert) {
        await render(hbs`<AppUi::Toast @text="Saved." @onClose={{this.onClose}} />`);

        assert.dom('[data-test-toast-close]').hasAttribute('aria-label', 'Close message');
        await click('[data-test-toast-close]');
        assert.strictEqual(this.closed, 1);
    });

    test('the toast closes, then the action runs', async function (assert) {
        let order = [];
        this.set('onClose', () => order.push('close'));
        this.set('onAction', () => order.push('action'));
        await render(hbs`<AppUi::Toast @kind="info" @text="Moved." @actionLabel="Undo" @onAction={{this.onAction}} @onClose={{this.onClose}} />`);

        assert.dom('[data-test-toast-action]').hasText('Undo');
        await click('[data-test-toast-action]');
        assert.deepEqual(order, ['close', 'action']);
    });

    test('no action button without both a label and a callback', async function (assert) {
        await render(hbs`<AppUi::Toast @text="Moved." @actionLabel="Undo" @onClose={{this.onClose}} />`);
        assert.dom('[data-test-toast-action]').doesNotExist();
    });

    test('leaves by itself after its duration', async function (assert) {
        await render(hbs`<AppUi::Toast @text="Saved." @duration={{20}} @onClose={{this.onClose}} />`);

        await waitUntil(() => this.closed === 1, { timeout: 2000 });
        assert.strictEqual(this.closed, 1);
    });

    test('the timer pauses while the pointer is on the toast', async function (assert) {
        await render(hbs`<AppUi::Toast @text="Saved." @duration={{30}} @onClose={{this.onClose}} />`);
        await triggerEvent('[data-test-toast]', 'mouseenter');
        await new Promise((resolve) => setTimeout(resolve, 80));
        assert.strictEqual(this.closed, 0, 'paused');

        await triggerEvent('[data-test-toast]', 'mouseleave');
        await waitUntil(() => this.closed === 1, { timeout: 2000 });
        assert.strictEqual(this.closed, 1, 'resumed');
    });

    test('errors, toasts with an action and a duration of 0 stay until closed', async function (assert) {
        this.set('kind', 'err');
        this.set('duration', 20);
        this.set('label', null);
        await render(hbs`<AppUi::Toast @kind={{this.kind}} @text="Failed." @duration={{this.duration}} @actionLabel={{this.label}} @onAction={{this.onAction}} @onClose={{this.onClose}} />`);
        await new Promise((resolve) => setTimeout(resolve, 60));
        assert.strictEqual(this.closed, 0, 'error stays');

        this.set('kind', 'ok');
        this.set('label', 'Undo');
        await new Promise((resolve) => setTimeout(resolve, 60));
        assert.strictEqual(this.closed, 0, 'a toast with an action stays');

        this.set('label', null);
        this.set('duration', 0);
        await new Promise((resolve) => setTimeout(resolve, 60));
        assert.strictEqual(this.closed, 0, 'duration 0 stays');
    });

    test('a reference shows as a copyable line, and none without one', async function (assert) {
        this.set('reference', 'corr-123');
        await render(hbs`<AppUi::Toast @kind="err" @text="Failed." @reference={{this.reference}} @onClose={{this.onClose}} />`);

        assert.dom('[data-test-toast-reference]').includesText('Reference:');
        assert.dom('[data-test-toast-reference-id]').hasText('corr-123');
        assert.dom('[data-test-toast-copy]').exists();

        this.set('reference', null);
        assert.dom('[data-test-toast-reference]').doesNotExist();
    });
});
