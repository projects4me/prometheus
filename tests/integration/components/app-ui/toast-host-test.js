/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled, clearRender } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/toast-host', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.toasts = this.owner.lookup('service:toasts');
    });

    test('renders the service list into a layer in body, newest last, three at most', async function (assert) {
        await render(hbs`<AppUi::ToastHost />`);
        let layer = document.querySelector('[data-test-toast-host]');
        assert.strictEqual(layer.parentNode, document.body);
        assert.dom('[data-test-toast]').doesNotExist();

        ['One', 'Two', 'Three', 'Four'].forEach((text) => this.toasts.show({ text, duration: 0 }));
        await settled();

        assert.deepEqual(
            [...layer.querySelectorAll('[data-test-toast-text]')].map((node) => node.textContent.trim()),
            ['Two', 'Three', 'Four']
        );
    });

    test('closing a toast removes it from the service', async function (assert) {
        await render(hbs`<AppUi::ToastHost />`);
        this.toasts.show({ kind: 'err', text: 'Failed.' });
        await settled();

        await click(document.querySelector('[data-test-toast-host] [data-test-toast-close]'));
        assert.strictEqual(this.toasts.items.length, 0);
        assert.dom('[data-test-toast]', document.body).doesNotExist();
    });

    test('an update changes the toast on screen', async function (assert) {
        await render(hbs`<AppUi::ToastHost />`);
        let toast = this.toasts.show({ kind: 'info', text: 'Working', duration: 0 });
        await settled();

        toast.update({ kind: 'err', text: 'Failed' });
        await settled();
        assert.dom('[data-test-toast="err"] [data-test-toast-text]', document.body).hasText('Failed');
    });

    test('the layer leaves the page with the host', async function (assert) {
        await render(hbs`<AppUi::ToastHost />`);
        assert.dom('[data-test-toast-host]', document.body).exists();

        await clearRender();
        assert.dom('[data-test-toast-host]', document.body).doesNotExist();
    });
});
