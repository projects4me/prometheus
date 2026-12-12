/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, triggerKeyEvent, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import CurrentUserStub from '../../stub-services/current-user-stub';

module('Integration | Component | application-sidebar', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:current-user', CurrentUserStub);
        this.owner.register('service:acl', class extends Service { checkAccess() { return true; } });
        this.owner.register('service:sidebar', class extends Service {
            @tracked isMini = false;
            @tracked isPhoneOpen = false;
            close = () => { this.isPhoneOpen = false; };
        });
        this.sidebar = this.owner.lookup('service:sidebar');
    });

    test('it renders the sidebar with its navigation', async function (assert) {
        await render(hbs`<AppLayouts::ApplicationSidebar />`);

        assert.dom('aside.app-layouts-application-sidebar').exists('sidebar exists');
        assert.dom('aside nav.app-ui-nav-bar').exists();
        assert.dom('aside').doesNotHaveClass('is-collapsed').doesNotHaveClass('is-open');
        assert.dom('[data-test-sidebar-scrim]').doesNotExist();
    });

    test('collapsed it is the icon strip', async function (assert) {
        this.sidebar.isMini = true;
        await render(hbs`<AppLayouts::ApplicationSidebar />`);

        assert.dom('aside').hasClass('is-collapsed');
    });

    test('the open drawer moves focus in and closes by its button, the scrim and Esc', async function (assert) {
        this.sidebar.isPhoneOpen = true;
        await render(hbs`<AppLayouts::ApplicationSidebar />`);

        assert.dom('aside').hasClass('is-open');
        assert.dom('aside a[href]').isFocused('focus moves into the drawer, onto its first visible control');

        await click('[data-test-sidebar-close]');
        assert.false(this.sidebar.isPhoneOpen, 'the close button closes it');
        assert.dom('aside').doesNotHaveClass('is-open');

        this.sidebar.isPhoneOpen = true;
        await settled();
        await click('[data-test-sidebar-scrim]');
        assert.false(this.sidebar.isPhoneOpen, 'the scrim closes it');

        this.sidebar.isPhoneOpen = true;
        await settled();
        await triggerKeyEvent(document, 'keydown', 'Escape');
        assert.false(this.sidebar.isPhoneOpen, 'Esc closes it');
    });

    test('Tab wraps inside the open drawer', async function (assert) {
        this.sidebar.isPhoneOpen = true;
        await render(hbs`<AppLayouts::ApplicationSidebar />`);

        let links = [...this.element.querySelectorAll('aside a[href]')].filter((el) => el.getClientRects().length > 0);
        let first = links[0];
        let last = links[links.length - 1];
        last.focus();
        await triggerKeyEvent(last, 'keydown', 'Tab');

        assert.strictEqual(document.activeElement, first, 'Tab on the last control returns to the first');

        await triggerKeyEvent(first, 'keydown', 'Tab', { shiftKey: true });
        assert.strictEqual(document.activeElement, last, 'Shift+Tab on the first control goes to the last');
    });
});
