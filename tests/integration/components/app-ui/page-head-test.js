/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/page-head', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders the title as the page heading, without meta, actions or back button by default', async function (assert) {
        await render(hbs`<AppUi::PageHead @title="Issues" data-extra="yes" />`);

        assert.dom('[data-test-page-head]').hasClass('app-ui-page-head').hasAttribute('data-extra', 'yes');
        assert.dom('[data-test-page-head-title]').hasTagName('h1').hasText('Issues');
        assert.dom('[data-test-page-head-meta]').doesNotExist();
        assert.dom('[data-test-page-head-actions]').doesNotExist();
        assert.dom('[data-test-page-head-back]').doesNotExist();
    });

    test('it renders the meta argument, and the meta and title blocks in place of the arguments', async function (assert) {
        await render(hbs`<AppUi::PageHead @title="Issues" @meta="42 open" />`);
        assert.dom('[data-test-page-head-meta]').hasText('42 open');

        await render(hbs`
            <AppUi::PageHead @title="Ignored" @meta="Ignored">
              <:title><span data-test-rich-title>#42 Fix the login</span></:title>
              <:meta><span data-test-rich-meta>Updated today</span></:meta>
            </AppUi::PageHead>
        `);
        assert.dom('[data-test-page-head-title] [data-test-rich-title]').hasText('#42 Fix the login');
        assert.dom('[data-test-page-head-meta] [data-test-rich-meta]').hasText('Updated today');
        assert.dom('[data-test-page-head]').doesNotContainText('Ignored');
    });

    test('it renders the actions block', async function (assert) {
        await render(hbs`
            <AppUi::PageHead @title="Issues">
              <:actions><button type="button" data-test-new>New issue</button></:actions>
            </AppUi::PageHead>
        `);
        assert.dom('[data-test-page-head-actions] [data-test-new]').hasText('New issue');
    });

    test('with a back route it renders a labelled back link', async function (assert) {
        this.owner.setupRouter();
        await render(hbs`<AppUi::PageHead @title="Issue" @backRoute="app.developer.components" />`);
        assert.dom('[data-test-page-head-back]').hasTagName('a').hasAttribute('aria-label', 'Back');
        assert.dom('[data-test-page-head-back]').hasAttribute('href', /\/app\/developer\/components$/);

        await render(hbs`<AppUi::PageHead @title="Issue" @backRoute="app.developer.component" @backModels={{array "box"}} @backLabel="Back to the list" />`);
        assert.dom('[data-test-page-head-back]').hasAttribute('aria-label', 'Back to the list');
        assert.dom('[data-test-page-head-back]').hasAttribute('href', /\/app\/developer\/components\/box$/);
    });

    test('it hides the back link while a back model is missing', async function (assert) {
        this.owner.setupRouter();
        this.set('models', [undefined]);
        await render(hbs`<AppUi::PageHead @title="Issue" @backRoute="app.developer.component" @backModels={{this.models}} />`);
        assert.dom('[data-test-page-head-back]').doesNotExist();

        this.set('models', ['box']);
        await settled();
        assert.dom('[data-test-page-head-back]').hasAttribute('href', /\/app\/developer\/components\/box$/);
    });

    // The phone rules sit behind a viewport media query, so the rendered markup is laid out in a 390px iframe that
    // loads the app's stylesheets, inside the page root (16px phone gutters), and measured there.
    async function layOutOnPhone(markup) {
        const frame = document.createElement('iframe');
        frame.style.cssText = 'width:390px;height:600px;border:0;position:absolute;left:0;top:0';
        const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
        frame.srcdoc = `<!doctype html><html><head>${links.map((link) => link.outerHTML).join('')}</head>
            <body><div class="app-layouts-application-content__page">${markup}</div></body></html>`;
        const loaded = new Promise((resolve) => frame.addEventListener('load', resolve));
        document.body.appendChild(frame);
        try {
            await loaded;
            const doc = frame.contentDocument;
            const rect = (selector) => doc.querySelector(selector).getBoundingClientRect();
            return {
                sheets: doc.styleSheets.length === links.length && links.length > 0,
                gutter: doc.defaultView.getComputedStyle(doc.body.firstElementChild).paddingLeft,
                head: rect('[data-test-page-head]'),
                text: rect('[data-test-page-head-text]'),
                actions: rect('[data-test-page-head-actions]'),
            };
        } finally {
            frame.remove();
        }
    }

    const LONG_TITLE = 'A long issue subject that needs several lines on a phone screen to read';

    function assertActionsBelowFullWidthTitle(assert, layout) {
        assert.true(layout.sheets, 'the app stylesheets loaded in the frame');
        assert.strictEqual(layout.gutter, '16px', 'the phone rules apply');
        assert.ok(layout.actions.top >= layout.text.bottom, 'the actions are on the row below the title');
        assert.strictEqual(Math.round(layout.text.width), Math.round(layout.head.width), 'the title spans the full width');
    }

    test('on a phone a long title takes the full row and the issue page actions wrap below it', async function (assert) {
        this.set('title', LONG_TITLE);
        this.set('logTime', true);
        await render(hbs`
            <AppUi::PageHead @title={{this.title}}>
              <:actions>
                <AppUi::Button @size="sm" @icon="pencil">Edit</AppUi::Button>
                <AppUi::Button @size="sm" @icon="eye">Watch</AppUi::Button>
                {{#if this.logTime}}<AppUi::Button @size="sm" @icon="clock-o">Log time</AppUi::Button>{{/if}}
              </:actions>
            </AppUi::PageHead>
        `);
        assertActionsBelowFullWidthTitle(assert, await layOutOnPhone(this.element.innerHTML));

        // Without the time-log permission two narrower actions would leave room beside a fixed small basis.
        this.set('logTime', false);
        await settled();
        assertActionsBelowFullWidthTitle(assert, await layOutOnPhone(this.element.innerHTML));
    });

    test('on a phone a short list title shares the row with its actions', async function (assert) {
        this.set('title', 'Issues');
        this.set('create', 'New issue');
        await render(hbs`
            <AppUi::PageHead @title={{this.title}}>
              <:actions>
                <AppUi::Dropdown @align="end" @title="More actions">
                  <:button><AppUi::Icon @name="ellipsis-v" /></:button>
                  <:content>Export</:content>
                </AppUi::Dropdown>
                <AppUi::Button @variant="primary" @icon="plus">{{this.create}}</AppUi::Button>
              </:actions>
            </AppUi::PageHead>
        `);
        for (const [title, create] of [['Issues', 'New issue'], ['Projects', 'New project']]) {
            this.set('title', title);
            this.set('create', create);
            await settled();
            const layout = await layOutOnPhone(this.element.innerHTML);
            assert.true(layout.sheets, 'the app stylesheets loaded in the frame');
            assert.strictEqual(layout.gutter, '16px', 'the phone rules apply');
            assert.ok(layout.actions.top < layout.text.bottom, `${title} shares the row with its actions`);
        }
    });
});
