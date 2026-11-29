/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, settled, focus, triggerKeyEvent } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Modifier | drawer-focus', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.closed = 0;
        this.setProperties({ active: false, onClose: () => this.closed++, show: true });
    });

    const template = hbs`
        <button type="button" data-test-opener>Open</button>
        {{#if this.show}}
          <div data-test-drawer {{drawer-focus active=this.active onClose=this.onClose}}>
            <a href="#first" data-test-first>First</a>
            <a href="#last" data-test-last>Last</a>
          </div>
        {{/if}}`;

    test('it does nothing while inactive', async function (assert) {
        await render(template);
        await focus('[data-test-opener]');
        await triggerKeyEvent(document, 'keydown', 'Escape');
        assert.strictEqual(this.closed, 0);
        assert.dom('[data-test-opener]').isFocused();
    });

    test('it focuses the first control on open and returns focus to the opener on close', async function (assert) {
        await render(template);
        await focus('[data-test-opener]');
        this.set('active', true);
        await settled();
        assert.dom('[data-test-first]').isFocused();
        this.set('active', false);
        await settled();
        assert.dom('[data-test-opener]').isFocused();
    });

    test('Tab and Shift+Tab wrap at the ends', async function (assert) {
        await render(template);
        this.set('active', true);
        await settled();
        await focus('[data-test-last]');
        await triggerKeyEvent(document, 'keydown', 'Tab');
        assert.dom('[data-test-first]').isFocused();
        await triggerKeyEvent(document, 'keydown', 'Tab', { shiftKey: true });
        assert.dom('[data-test-last]').isFocused();
    });

    test('Tab pulls stray focus back in', async function (assert) {
        await render(template);
        this.set('active', true);
        await settled();
        await focus('[data-test-opener]');
        await triggerKeyEvent(document, 'keydown', 'Tab');
        assert.dom('[data-test-first]').isFocused();
    });

    test('Esc closes the drawer unless another overlay already handled it', async function (assert) {
        await render(template);
        this.set('active', true);
        await settled();
        await triggerKeyEvent(document, 'keydown', 'Escape');
        assert.strictEqual(this.closed, 1);

        let handled = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
        handled.preventDefault();
        document.dispatchEvent(handled);
        assert.strictEqual(this.closed, 1, 'a handled Esc is ignored');
    });

    test('it stops listening once removed', async function (assert) {
        await render(template);
        this.set('active', true);
        await settled();
        this.set('show', false);
        await settled();
        await triggerKeyEvent(document, 'keydown', 'Escape');
        assert.strictEqual(this.closed, 0);
    });
});
