/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, triggerEvent, triggerKeyEvent, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/tabs', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.set('active', 'a');
        this.changes = [];
        this.set('onChange', (name) => this.changes.push(name));
    });

    const template = hbs`
        <AppUi::Tabs @active={{this.active}} @onChange={{this.onChange}} data-test-tabs>
            <:tabs as |t|>
                <t.tab @name="a" data-test-tab="a">Alpha</t.tab>
                <t.tab @name="b" data-test-tab="b">Beta</t.tab>
            </:tabs>
            <:panes as |t|>
                <t.pane @name="a" data-test-pane="a">Alpha content</t.pane>
                <t.pane @name="b" data-test-pane="b">Beta content</t.pane>
            </:panes>
        </AppUi::Tabs>`;

    test('it renders the tablist markup with the active tab and its pane', async function (assert) {
        await render(template);
        assert.dom('[data-test-tabs].app-ui-tabs [role="tablist"].app-ui-tabs__list').exists();
        assert.dom('[data-test-tab]').exists({ count: 2 });
        assert.dom('[data-test-tab="a"]').hasText('Alpha').hasAttribute('aria-selected', 'true');
        assert.dom('[data-test-tab="a"]').hasAttribute('href', '#');
        assert.dom('[data-test-tab="a"]').hasClass('app-ui-tabs__tab--active').hasAttribute('tabindex', '0');
        assert.dom('[data-test-tab="b"]').doesNotHaveClass('app-ui-tabs__tab--active').hasAttribute('tabindex', '-1');
        assert.dom('[data-test-tab="b"]').hasAttribute('aria-selected', 'false');
        assert.dom('.app-ui-tabs__panes > [role="tabpanel"][data-test-pane="a"]').hasText('Alpha content');
        const tabId = document.querySelector('[data-test-tab="a"]').id;
        assert.dom('[data-test-pane="a"]').hasAttribute('aria-labelledby', tabId);
        assert.dom('[data-test-tab="a"]').hasAttribute('aria-controls', document.querySelector('[data-test-pane="a"]').id);
        assert.dom('[data-test-pane="b"]').doesNotExist();
    });

    test('a click reports the tab name and does not change the active tab itself', async function (assert) {
        await render(template);
        await click('[data-test-tab="b"]');
        assert.deepEqual(this.changes, ['b']);
        assert.dom('[data-test-pane="a"]').exists();
        assert.dom('[data-test-pane="b"]').doesNotExist();
    });

    test('it follows @active', async function (assert) {
        await render(template);
        this.set('active', 'b');
        assert.dom('[data-test-tab="b"]').hasClass('app-ui-tabs__tab--active');
        assert.dom('[data-test-pane="b"]').hasText('Beta content');
        assert.dom('[data-test-pane="a"]').doesNotExist();
    });

    test('it shows the count label, also 0, and the tools', async function (assert) {
        await render(hbs`
            <AppUi::Tabs @active="a">
                <:tabs as |t|>
                    <t.tab @name="a" @count={{3}} data-test-tab="a">Alpha</t.tab>
                    <t.tab @name="b" @count={{0}} data-test-tab="b">Beta</t.tab>
                    <t.tab @name="c" data-test-tab="c">Gamma</t.tab>
                </:tabs>
                <:tools><button type="button" data-test-tool>Tool</button></:tools>
                <:panes as |t|><t.pane @name="a">x</t.pane></:panes>
            </AppUi::Tabs>`);
        assert.dom('[data-test-tab="a"] .app-ui-tabs__count').hasText('3');
        assert.dom('[data-test-tab="b"] .app-ui-tabs__count').hasText('0');
        assert.dom('[data-test-tab="c"] .app-ui-tabs__count').doesNotExist();
        assert.dom('[data-app-tabs-tools] [data-test-tool]').exists();
    });

    test('it works without @onChange', async function (assert) {
        await render(hbs`
            <AppUi::Tabs @active="a">
                <:tabs as |t|><t.tab @name="a" data-test-tab="a">Alpha</t.tab></:tabs>
                <:panes as |t|><t.pane @name="a">x</t.pane></:panes>
            </AppUi::Tabs>`);
        await click('[data-test-tab="a"]');
        assert.dom('[data-test-tab="a"]').exists();
    });

    test('arrow keys move to the next and previous tab and open it, Home and End jump', async function (assert) {
        await render(template);
        await triggerKeyEvent('[data-test-tab="a"]', 'keydown', 'ArrowRight');
        assert.deepEqual(this.changes, ['b']);
        await triggerKeyEvent('[data-test-tab="b"]', 'keydown', 'ArrowRight');
        assert.deepEqual(this.changes, ['b', 'a'], 'wraps around');
        await triggerKeyEvent('[data-test-tab="a"]', 'keydown', 'End');
        assert.deepEqual(this.changes, ['b', 'a', 'b']);
        await triggerKeyEvent('[data-test-tab="b"]', 'keydown', 'Home');
        assert.deepEqual(this.changes, ['b', 'a', 'b', 'a']);
    });

    module('overflowing row', function (hooks) {
        hooks.beforeEach(function () {
            this.names = Array.from({ length: 30 }, (_, i) => `Tab ${i}`);
        });

        const manyTemplate = hbs`
                <AppUi::Tabs @active="Tab 0">
                    <:tabs as |t|>
                        {{#each this.names as |name|}}<t.tab @name={{name}}>{{name}}</t.tab>{{/each}}
                    </:tabs>
                    <:panes as |t|><t.pane @name="Tab 0">x</t.pane></:panes>
                </AppUi::Tabs>`;

        const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

        test('a vertical wheel scrolls the row sideways, both ways, and the page takes over at the ends', async function (assert) {
            await render(manyTemplate);
            await waitUntil(() => document.querySelector('[data-app-tabs-scroll="end"]'));
            assert.dom('[data-app-tabs-scroll="start"]').hasAttribute('aria-disabled', 'true', 'nothing before the first tab');
            assert.dom('[data-app-tabs-scroll="end"]').hasAttribute('aria-disabled', 'false').hasAttribute('aria-label');

            const list = document.querySelector('[data-app-tabs-list]');
            assert.strictEqual(list.scrollHeight, list.clientHeight, 'no vertical overflow');
            const event = new WheelEvent('wheel', { deltaY: 100, cancelable: true, bubbles: true });
            list.dispatchEvent(event);
            assert.true(event.defaultPrevented, 'the wheel is taken while the row can move');
            assert.strictEqual(list.scrollLeft, 100);
            await waitUntil(() => document.querySelector('[data-app-tabs-scroll="start"]').getAttribute('aria-disabled') === 'false');

            const up = new WheelEvent('wheel', { deltaY: -40, cancelable: true, bubbles: true });
            list.dispatchEvent(up);
            assert.true(up.defaultPrevented);
            assert.strictEqual(list.scrollLeft, 60, 'wheel up scrolls back');

            const lines = new WheelEvent('wheel', { deltaY: 1, deltaMode: 1, cancelable: true, bubbles: true });
            list.dispatchEvent(lines);
            assert.strictEqual(list.scrollLeft, 76, 'a line-based wheel moves by lines');

            const ctrl = new WheelEvent('wheel', { deltaY: 100, ctrlKey: true, cancelable: true, bubbles: true });
            list.dispatchEvent(ctrl);
            assert.false(ctrl.defaultPrevented, 'ctrl+wheel (zoom) is left alone');

            list.scrollLeft = list.scrollWidth;
            await waitUntil(() => document.querySelector('[data-app-tabs-scroll="end"]').getAttribute('aria-disabled') === 'true');
            const atEnd = new WheelEvent('wheel', { deltaY: 100, cancelable: true, bubbles: true });
            list.dispatchEvent(atEnd);
            assert.false(atEnd.defaultPrevented, 'at the end the page scrolls again');
        });

        test('the buttons scroll the row by about its width, both ways', async function (assert) {
            await render(manyTemplate);
            await waitUntil(() => document.querySelector('[data-app-tabs-scroll="end"]'));
            const list = document.querySelector('[data-app-tabs-list]');
            await click('[data-app-tabs-scroll="end"]');
            await waitUntil(() => list.scrollLeft > 0);
            await waitUntil(() => document.querySelector('[data-app-tabs-scroll="start"]').getAttribute('aria-disabled') === 'false');
            const before = list.scrollLeft;
            await click('[data-app-tabs-scroll="start"]');
            await waitUntil(() => list.scrollLeft < before);
            assert.ok(list.scrollLeft < before);
        });

        test('tabs added after the first render are noticed', async function (assert) {
            this.names = ['Tab 0'];
            await render(manyTemplate);
            await frame();
            assert.dom('[data-app-tabs-scroll]').doesNotExist();
            this.set('names', Array.from({ length: 30 }, (_, i) => `Tab ${i}`));
            await waitUntil(() => document.querySelector('[data-app-tabs-scroll="end"]'));
            assert.dom('[data-app-tabs-scroll="end"]').exists();
        });

        test('there are no buttons when the row fits', async function (assert) {
            await render(template);
            await frame();
            assert.dom('[data-app-tabs-scroll]').doesNotExist();
            await triggerEvent('[data-app-tabs-list]', 'scroll');
            await frame();
            await frame();
            assert.dom('[data-app-tabs-scroll]').doesNotExist();
        });
    });
});
