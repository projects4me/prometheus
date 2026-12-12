/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { render, click, triggerKeyEvent, settled, focus } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

class ViewportStub extends Service {
    @tracked isPhone = false;
    @tracked isTablet = false;
}

const KEYS = ['test-side-panel-a', 'test-side-panel-b'];

/** The sheet and the peek bar render at the end of the body, outside the test container */
const inBody = (selector) => document.body.querySelector(selector);

module('Integration | Component | app-ui/side-panel', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        KEYS.forEach((key) => window.localStorage.removeItem(key));
        this.owner.register('service:viewport', ViewportStub);
        this.viewport = this.owner.lookup('service:viewport');
        this.closed = 0;
        this.pins = [];
        this.keys = [];
        this.onClose = () => this.closed++;
        this.onPinChange = (pinned) => this.pins.push(pinned);
        this.onKeydown = (event) => this.keys.push(event.key);
        this.pinKey = KEYS[0];
        this.peek = undefined;
    });

    hooks.afterEach(function () {
        KEYS.forEach((key) => window.localStorage.removeItem(key));
    });

    const renderPanel = () => render(hbs`<AppUi::SidePanel @pinKey={{this.pinKey}} @pinned={{this.pinned}} @peek={{this.peek}}
        @onClose={{this.onClose}} @onPinChange={{this.onPinChange}} @onKeydown={{this.onKeydown}} @labelledBy="side-panel-title"
        @testHook="demo-panel" data-test-caller>
        <:peek><span data-test-peek-content>Peek</span></:peek>
        <:header as |panel|>
            <h2 id="side-panel-title" tabindex="-1" {{autofocus}} data-test-title>Title</h2>
            <button type="button" aria-pressed={{if panel.isPinned "true" "false"}} {{on "click" panel.togglePin}} data-test-pin>pin</button>
            <button type="button" {{on "click" panel.closeOrBack}} data-test-close>close</button>
        </:header>
        <:body><input type="text" aria-label="A field" data-test-field /></:body>
        <:footer><span data-test-footer>Footer</span></:footer>
    </AppUi::SidePanel>`);

    test('it floats by default and draws the header, body and footer blocks', async function (assert) {
        await renderPanel();
        assert.dom('[data-test-side-panel]').hasAttribute('data-test-side-panel', 'floating').hasClass('app-ui-side-panel--floating');
        assert.dom('[data-test-side-panel]').hasAttribute('data-test-caller', '', 'the caller\'s attributes reach the root');
        assert.dom('[data-test-side-panel-panel]').hasAttribute('role', 'dialog').hasAttribute('aria-labelledby', 'side-panel-title');
        assert.dom('[data-test-side-panel-surface]').hasClass('app-ui-side-panel__surface--floating');
        assert.dom('[data-test-title]').exists();
        assert.dom('[data-test-field]').exists();
        assert.dom('[data-test-footer]').exists();
        assert.dom('[data-test-peek-content]').doesNotExist('no peek bar on a wide screen');
    });

    test('the caller\'s test hooks sit beside the panel\'s own, the root one holding the layout', async function (assert) {
        await renderPanel();
        assert.dom('[data-test-demo-panel]').hasAttribute('data-test-demo-panel', 'floating');
        assert.dom('[data-test-demo-panel-surface]').exists();
        assert.dom('[data-test-demo-panel-panel]').exists();
        await click('[data-test-pin]');
        assert.dom('[data-test-demo-panel]').hasAttribute('data-test-demo-panel', 'pinned');
    });

    test('@pinned docks it as a column', async function (assert) {
        this.pinned = true;
        await renderPanel();
        assert.dom('[data-test-side-panel]').hasAttribute('data-test-side-panel', 'pinned');
        assert.dom('[data-test-pin]').hasAttribute('aria-pressed', 'true');
    });

    test('the pin is remembered per @pinKey', async function (assert) {
        await renderPanel();
        await click('[data-test-pin]');
        assert.dom('[data-test-side-panel]').hasAttribute('data-test-side-panel', 'pinned');
        assert.deepEqual(this.pins, [true]);
        assert.strictEqual(window.localStorage.getItem(KEYS[0]), 'true');
        assert.strictEqual(window.localStorage.getItem(KEYS[1]), null, 'another panel\'s key is untouched');

        await render(hbs``);
        await renderPanel();
        assert.dom('[data-test-side-panel]').hasAttribute('data-test-side-panel', 'pinned', 'the choice comes back');

        await render(hbs``);
        this.pinKey = KEYS[1];
        await renderPanel();
        assert.dom('[data-test-side-panel]').hasAttribute('data-test-side-panel', 'floating', 'a panel with its own key keeps its own choice');
        await click('[data-test-pin]');
        await click('[data-test-pin]');
        assert.strictEqual(window.localStorage.getItem(KEYS[1]), 'false');
        assert.strictEqual(window.localStorage.getItem(KEYS[0]), 'true');
    });

    test('on phones the peek bar opens the sheet, close goes back to the peek, and its close button closes', async function (assert) {
        this.viewport.isTablet = true;
        await renderPanel();
        assert.dom('[data-test-side-panel]').hasAttribute('data-test-side-panel', 'sheet');
        assert.dom(inBody('[data-test-side-panel-peek] [data-test-peek-content]')).exists('the peek bar shows first, at the end of the body');
        assert.dom(inBody('[data-test-side-panel-peek-open]')).isFocused('focus moves into the panel');
        assert.dom(inBody('[data-test-demo-panel-peek]')).exists();
        await click(inBody('[data-test-side-panel-peek-open]'));
        assert.dom(inBody('[data-test-side-panel-surface]')).hasClass('app-ui-side-panel__surface--sheet');
        assert.dom(inBody('[data-test-side-panel-panel]')).exists('the bar opens the sheet');
        await click(inBody('[data-test-close]'));
        assert.dom(inBody('[data-test-side-panel-peek]')).exists('close goes back to the peek bar');
        assert.strictEqual(this.closed, 0);
        await click(inBody('[data-test-side-panel-peek] [data-test-side-panel-close]'));
        assert.strictEqual(this.closed, 1);
    });

    test('with @peek false phones get the sheet at once and close closes', async function (assert) {
        this.viewport.isTablet = true;
        this.peek = false;
        await renderPanel();
        assert.dom(inBody('[data-test-side-panel-peek]')).doesNotExist();
        assert.dom(inBody('[data-test-side-panel-panel]')).exists();
        await click(inBody('[data-test-close]'));
        assert.strictEqual(this.closed, 1);
    });

    test('Esc closes unless a field took it; other keys go to @onKeydown', async function (assert) {
        await renderPanel();
        await triggerKeyEvent('[data-test-field]', 'keydown', 'Escape');
        assert.strictEqual(this.closed, 0, 'Esc in a field is the field\'s');
        await triggerKeyEvent('[data-test-title]', 'keydown', 'ArrowDown');
        assert.deepEqual(this.keys, ['ArrowDown']);
        await triggerKeyEvent('[data-test-title]', 'keydown', 'Escape');
        assert.strictEqual(this.closed, 1);
        assert.deepEqual(this.keys, ['ArrowDown'], 'Esc is not passed on');
    });

    test('Esc on the phone sheet goes back to the peek bar', async function (assert) {
        this.viewport.isTablet = true;
        await renderPanel();
        await click(inBody('[data-test-side-panel-peek-open]'));
        await triggerKeyEvent(inBody('[data-test-title]'), 'keydown', 'Escape');
        assert.dom(inBody('[data-test-side-panel-peek]')).exists();
        assert.strictEqual(this.closed, 0);
    });

    test('focus moves in on open and back to the opener on close', async function (assert) {
        this.showPanel = false;
        this.onClose = () => this.set('showPanel', false);
        await render(hbs`<button type="button" data-test-opener>open</button>
            {{#if this.showPanel}}<AppUi::SidePanel @onClose={{this.onClose}}>
                <:header as |panel|><h2 tabindex="-1" {{autofocus}} data-test-title>Title</h2>
                    <button type="button" {{on "click" panel.closeOrBack}} data-test-close>close</button></:header>
                <:body>Body</:body>
            </AppUi::SidePanel>{{/if}}`);
        await focus('[data-test-opener]');
        this.set('showPanel', true);
        await settled();
        assert.dom('[data-test-title]').isFocused();
        assert.dom('[data-test-side-panel] footer').doesNotExist('no footer without the block');
        await click('[data-test-close]');
        assert.dom('[data-test-opener]').isFocused();
    });
});
