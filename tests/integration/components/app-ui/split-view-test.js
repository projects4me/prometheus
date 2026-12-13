/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, doubleClick, render, triggerEvent, triggerKeyEvent } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

class MemoryStorage {
    items = new Map();
    getItem(key) {
        return this.items.has(key) ? this.items.get(key) : null;
    }
    setItem(key, value) {
        this.items.set(key, String(value));
    }
}

const THREE_PANES = hbs`
  <AppUi::SplitView @storageKey="demo" @onLayoutChange={{this.onLayoutChange}} @onPhoneBack={{this.onPhoneBack}} as |split|>
    <split.pane @key="list" @label="Threads" @icon="comments-o" @count={{3}}>
      <:tools><button type="button" data-test-tool>Add</button></:tools>
      <:body><p data-test-list-body>List</p></:body>
    </split.pane>
    <split.pane @key="thread" @label="Thread" @side={{false}}>
      <:body><p data-test-thread-body>Thread</p></:body>
    </split.pane>
    <split.pane @key="details" @label="Details" @width={{260}}>
      <:body>Details</:body>
    </split.pane>
  </AppUi::SplitView>
`;

function widthOf(key) {
    let style = document.querySelector(`[data-test-split-pane="${key}"]`).getAttribute('style') ?? '';
    let match = style.match(/--app-ui-split-view-pane-width: (\d+)px/);
    return match ? Number(match[1]) : null;
}

module('Integration | Component | app-ui/split-view', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        // A fixed width, so the main pane has room whatever the size of the test window.
        this.element.style.width = '1400px';
        this.element.style.height = '400px';
        this.preference = this.owner.lookup('service:split-view-preference');
        this.preference.storage = new MemoryStorage();
        this.layouts = [];
        this.onLayoutChange = (layout) => this.layouts.push(layout);
        this.backs = [];
        this.onPhoneBack = (key) => this.backs.push(key);
    });

    test('it renders the panes with their headers, blocks and dividers', async function (assert) {
        await render(THREE_PANES);

        assert.dom('[data-test-split-view]').hasClass('app-ui-split-view');
        assert.dom('[data-test-split-pane]').exists({ count: 3 });
        assert.dom('[data-test-split-pane="list"] [data-test-split-title]').hasTagName('h2').hasText('Threads');
        assert.dom('[data-test-split-pane="list"] [data-test-split-count]').hasText('3');
        assert.dom('[data-test-split-pane="list"] [data-test-tool]').exists();
        assert.dom('[data-test-split-body="list"] [data-test-list-body]').exists();
        assert.dom('[data-test-split-pane="thread"]').hasClass('app-ui-split-view__pane--main').hasClass('is-active', 'phones show the main pane first');
        assert.dom('[data-test-split-collapse="thread"]').doesNotExist('the main pane never collapses');
        assert.dom('[data-test-split-handle="thread"]').doesNotExist();
        assert.strictEqual(widthOf('list'), 300);
        assert.strictEqual(widthOf('details'), 260);

        assert
            .dom('[data-test-split-handle="list"]')
            .hasAttribute('role', 'separator')
            .hasAttribute('tabindex', '0')
            .hasAttribute('aria-valuenow', '300')
            .hasAttribute('aria-valuemin', '220')
            .hasAttribute('aria-valuemax', '480')
            .hasAttribute('aria-label', 'Resize Threads');
        let order = [...document.querySelectorAll('[data-test-split-view] > :not(script)')].map((el) => el.dataset.testSplitHandle ?? el.dataset.testSplitPane);
        assert.deepEqual(order, ['list', 'list', 'thread', 'details', 'details'], 'dividers sit between the side panes and the main pane');
    });

    test('a side pane collapses to a strip and comes back from it; the layout is kept', async function (assert) {
        await render(THREE_PANES);
        await click('[data-test-split-collapse="list"]');

        assert.dom('[data-test-split-pane="list"]').hasClass('is-collapsed');
        assert.dom('[data-test-split-strip="list"]').hasAttribute('aria-label', 'Show Threads').containsText('Threads');
        assert.dom('[data-test-split-strip-count]').hasText('3');
        assert.dom('[data-test-split-body="list"]').doesNotExist();
        assert.dom('[data-test-split-handle="list"]').doesNotExist();
        assert.deepEqual(this.layouts[this.layouts.length - 1], { widths: {}, collapsed: ['list'], expanded: null });
        assert.deepEqual(this.preference.read('demo').collapsed, ['list']);

        await click('[data-test-split-strip="list"]');
        assert.dom('[data-test-split-pane="list"]').doesNotHaveClass('is-collapsed');
        assert.deepEqual(this.preference.read('demo').collapsed, []);
    });

    test('a pane expands over the others until Restore or Esc', async function (assert) {
        await render(THREE_PANES);
        await click('[data-test-split-collapse="details"]');
        await click('[data-test-split-expand="thread"]');

        assert.dom('[data-test-split-pane="thread"]').hasClass('is-expanded');
        assert.dom('[data-test-split-strip="list"]').exists();
        assert.dom('[data-test-split-strip="details"]').exists();
        assert.dom('[data-test-split-handle]').doesNotExist();
        assert.dom('[data-test-split-restore="thread"]').hasText('Restore');

        await click('[data-test-split-restore="thread"]');
        assert.dom('[data-test-split-pane="thread"]').doesNotHaveClass('is-expanded');
        assert.dom('[data-test-split-body="list"]').exists('the layout comes back as it was');
        assert.dom('[data-test-split-strip="details"]').exists();

        await click('[data-test-split-expand="list"]');
        assert.dom('[data-test-split-strip="thread"]').exists('the main pane shows as a strip too');
        await triggerKeyEvent('[data-test-split-view]', 'keydown', 'Escape');
        assert.dom('[data-test-split-pane="list"]').doesNotHaveClass('is-expanded');
        assert.strictEqual(this.layouts[this.layouts.length - 1].expanded, null);
    });

    test('the divider shows a grip that screen readers skip', async function (assert) {
        await render(THREE_PANES);

        assert.dom('[data-test-split-handle="list"] .app-ui-icon').hasAttribute('aria-hidden', 'true');
    });

    test('the divider resizes with the keyboard and resets on double-click', async function (assert) {
        await render(THREE_PANES);

        await triggerKeyEvent('[data-test-split-handle="list"]', 'keydown', 'ArrowRight');
        assert.strictEqual(widthOf('list'), 316);
        await triggerKeyEvent('[data-test-split-handle="list"]', 'keydown', 'ArrowLeft');
        await triggerKeyEvent('[data-test-split-handle="list"]', 'keydown', 'ArrowLeft');
        assert.strictEqual(widthOf('list'), 284);
        await triggerKeyEvent('[data-test-split-handle="list"]', 'keydown', 'Home');
        assert.strictEqual(widthOf('list'), 220);
        await triggerKeyEvent('[data-test-split-handle="details"]', 'keydown', 'ArrowLeft');
        assert.strictEqual(widthOf('details'), 276, 'a pane on the right grows to the left');
        assert.deepEqual(this.preference.read('demo').widths, { list: 220, details: 276 });

        await doubleClick('[data-test-split-handle="list"]');
        assert.strictEqual(widthOf('list'), 300);

        await triggerKeyEvent('[data-test-split-handle="list"]', 'keydown', 'Enter');
        assert.dom('[data-test-split-pane="list"]').hasClass('is-collapsed');
    });

    test('dragging the divider shows the width and keeps it on release', async function (assert) {
        await render(THREE_PANES);

        await triggerEvent('[data-test-split-handle="list"]', 'pointerdown', { clientX: 100, button: 0, pointerId: 1 });
        await triggerEvent('[data-test-split-handle="list"]', 'pointermove', { clientX: 140, pointerId: 1 });
        assert.dom('[data-test-split-handle-width]').hasText('340px');
        assert.dom('[data-test-split-view]').hasClass('is-resizing');
        assert.strictEqual(widthOf('list'), 340);

        await triggerEvent('[data-test-split-handle="list"]', 'pointermove', { clientX: 900, pointerId: 1 });
        assert.strictEqual(widthOf('list'), 480, 'held at the maximum');

        await triggerEvent('[data-test-split-handle="list"]', 'pointerup', { clientX: 900, pointerId: 1 });
        assert.dom('[data-test-split-handle-width]').doesNotExist();
        assert.deepEqual(this.preference.read('demo').widths, { list: 480 });
    });

    test('it starts from the kept layout', async function (assert) {
        this.preference.write('demo', { widths: { list: 350 }, collapsed: ['details'], expanded: null });
        await render(THREE_PANES);

        assert.strictEqual(widthOf('list'), 350);
        assert.dom('[data-test-split-strip="details"]').exists();
    });

    test('a kept expanded layout is restored on load, for a pane after the others too', async function (assert) {
        this.preference.write('demo', { widths: {}, collapsed: [], expanded: 'details' });
        await render(THREE_PANES);

        assert.dom('[data-test-split-view]').hasClass('is-expanded');
        assert.dom('[data-test-split-pane="details"]').hasClass('is-expanded');
        assert.dom('[data-test-split-strip="list"]').exists();
        assert.dom('[data-test-split-strip="thread"]').exists();
    });

    test('a kept expanded pane that is not rendered leaves the panes open', async function (assert) {
        this.preference.write('demo', { widths: {}, collapsed: [], expanded: 'gone' });
        await render(THREE_PANES);

        assert.dom('[data-test-split-view]').doesNotHaveClass('is-expanded');
        assert.dom('[data-test-split-strip]').doesNotExist();
    });

    test('a kept expanded layout for a headless pane leaves the panes open', async function (assert) {
        this.preference.write('demo', { widths: {}, collapsed: [], expanded: 'paper' });
        await render(hbs`
          <AppUi::SplitView @storageKey="demo" as |split|>
            <split.pane @key="paper" @label="Paper" @side={{false}} @headless={{true}}><:body>Paper</:body></split.pane>
            <split.pane @key="details" @label="Details"><:body>Details</:body></split.pane>
          </AppUi::SplitView>
        `);

        assert.dom('[data-test-split-view]').doesNotHaveClass('is-expanded', 'a headless pane has no Restore button');
        assert.dom('[data-test-split-strip]').doesNotExist();
    });

    test('a drag cut short by an expanded layout ends without keeping a width', async function (assert) {
        await render(THREE_PANES);

        await triggerEvent('[data-test-split-handle="list"]', 'pointerdown', { clientX: 100, button: 0, pointerId: 1 });
        await triggerEvent('[data-test-split-handle="list"]', 'pointermove', { clientX: 140, pointerId: 1 });
        await click('[data-test-split-expand="thread"]');

        assert.dom('[data-test-split-view]').doesNotHaveClass('is-resizing');
        assert.dom('[data-test-split-handle-width]').doesNotExist();
        assert.deepEqual(this.preference.read('demo').widths, {});
    });

    test('a headless pane renders its body without a header', async function (assert) {
        await render(hbs`
          <AppUi::SplitView @storageKey="demo" as |split|>
            <split.pane @key="paper" @label="Paper" @side={{false}} @headless={{true}}>
              <:tools><button type="button" data-test-tool>Add</button></:tools>
              <:body><p data-test-paper-body>Paper</p></:body>
            </split.pane>
            <split.pane @key="details" @label="Details"><:body>Details</:body></split.pane>
          </AppUi::SplitView>
        `);

        assert.dom('[data-test-split-head="paper"]').doesNotExist();
        assert.dom('[data-test-split-pane="paper"] [data-test-split-title]').doesNotExist();
        assert.dom('[data-test-split-expand="paper"]').doesNotExist('no expand of its own');
        assert.dom('[data-test-tool]').doesNotExist();
        assert.dom('[data-test-split-body="paper"] [data-test-paper-body]').exists('the body keeps its own scroll area');
        assert.dom('[data-test-split-pane="paper"]').hasAttribute('aria-label', 'Paper');
        assert.dom('[data-test-split-head="details"]').exists('other panes keep their heads');
        assert.dom('[data-test-split-expand="details"]').exists();
    });

    test('the phone back button reports the pane, and showPane chooses the pane phones show', async function (assert) {
        await render(THREE_PANES);
        assert.dom('[data-test-split-back="list"]').doesNotExist('the first pane has no back button');

        await click('[data-test-split-back="thread"]');
        assert.deepEqual(this.backs, ['thread']);

        await render(hbs`
          <AppUi::SplitView @storageKey="demo" as |split|>
            <split.pane @key="list" @label="Threads">
              <:body><button type="button" data-test-open {{on "click" (fn split.showPane "thread")}}>Open</button></:body>
            </split.pane>
            <split.pane @key="thread" @label="Thread" @side={{false}}><:body>Thread</:body></split.pane>
          </AppUi::SplitView>
        `);
        await click('[data-test-split-back="thread"]');
        assert.dom('[data-test-split-pane="list"]').hasClass('is-active');
        assert.dom('[data-test-split-pane="thread"]').doesNotHaveClass('is-active');
        await click('[data-test-open]');
        assert.dom('[data-test-split-pane="thread"]').hasClass('is-active');
    });

    module('on a phone', function (phoneHooks) {
        phoneHooks.beforeEach(function () {
            this.innerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
            Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
        });

        phoneHooks.afterEach(function () {
            if (this.innerWidth) {
                Object.defineProperty(window, 'innerWidth', this.innerWidth);
            } else {
                delete window.innerWidth;
            }
        });

        test('the list pane collapse button shows the main pane without touching the kept layout', async function (assert) {
            await render(hbs`
              <AppUi::SplitView @storageKey="demo" @onLayoutChange={{this.onLayoutChange}} as |split|>
                <split.pane @key="list" @label="Threads"><:body>List</:body></split.pane>
                <split.pane @key="thread" @label="Thread" @side={{false}}><:body>Thread</:body></split.pane>
              </AppUi::SplitView>
            `);
            await click('[data-test-split-back="thread"]');
            assert.dom('[data-test-split-pane="list"]').hasClass('is-active');

            await click('[data-test-split-collapse="list"]');
            assert.dom('[data-test-split-pane="thread"]').hasClass('is-active');
            assert.dom('[data-test-split-pane="list"]').doesNotHaveClass('is-active');
            assert.dom('[data-test-split-pane="list"]').doesNotHaveClass('is-collapsed');
            assert.deepEqual(this.layouts, [], 'the layout is not changed');
            assert.deepEqual(this.preference.read('demo').collapsed, []);
        });

        test('the collapse button reports the main pane to @onPhoneShow when a route drives the pane', async function (assert) {
            let shown = [];
            this.onPhoneShow = (key) => shown.push(key);
            await render(hbs`
              <AppUi::SplitView @storageKey="demo" @phonePane="list" @onPhoneShow={{this.onPhoneShow}} as |split|>
                <split.pane @key="list" @label="Threads"><:body>List</:body></split.pane>
                <split.pane @key="thread" @label="Thread" @side={{false}}><:body>Thread</:body></split.pane>
              </AppUi::SplitView>
            `);
            await click('[data-test-split-collapse="list"]');
            assert.deepEqual(shown, ['thread']);
        });

        test('a headless pane keeps its header for the back button, and only then', async function (assert) {
            await render(hbs`
              <AppUi::SplitView @storageKey="demo" as |split|>
                <split.pane @key="list" @label="Threads" @headless={{true}}><:body>List</:body></split.pane>
                <split.pane @key="thread" @label="Thread" @side={{false}} @headless={{true}}><:body>Thread</:body></split.pane>
              </AppUi::SplitView>
            `);
            assert.dom('[data-test-split-head="list"]').doesNotExist('the first pane has no back button, so no header');
            assert.dom('[data-test-split-head="thread"]').exists();

            await click('[data-test-split-back="thread"]');
            assert.dom('[data-test-split-pane="list"]').hasClass('is-active', 'phones still switch panes');
        });

        test('the collapse button is hidden without a main pane', async function (assert) {
            await render(hbs`
              <AppUi::SplitView @storageKey="demo" as |split|>
                <split.pane @key="list" @label="Threads"><:body>List</:body></split.pane>
                <split.pane @key="details" @label="Details"><:body>Details</:body></split.pane>
              </AppUi::SplitView>
            `);
            assert.dom('[data-test-split-collapse]').doesNotExist();
        });
    });
});
