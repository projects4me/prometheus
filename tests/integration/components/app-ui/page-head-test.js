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
});
