/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, triggerKeyEvent } from '@ember/test-helpers';
import Service from '@ember/service';
import { hbs } from 'ember-cli-htmlbars';
import CurrentUserStub from '../../stub-services/current-user-stub';
import AclStub from '../../stub-services/acl-stub';
import { openSelect } from 'prometheus/tests/helpers/select';

module('Integration | Component | application-header', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function() {
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:current-user', CurrentUserStub);
    });

    test('it renders component with the sign out button', async function (assert) {
        let session = {
            isAuthenticated: true
        };
        this.set('session', session);

        await render(hbs`
            <AppLayouts::ApplicationHeader
                @session={{this.session}}    
            />
        `);

        await click('[data-test-account-toggle] [data-test-dropdown-trigger]');
        assert.dom('#btn-signout').hasText('Sign Out', 'signout button exists');
    });

    test('the sidebar toggle goes through the sidebar service', async function (assert) {
        let toggles = 0;
        this.owner.register('service:sidebar', class extends Service {
            toggle = () => toggles++;
        });

        await render(hbs`<AppLayouts::ApplicationHeader @session={{this.session}} />`);
        await click('[data-test-sidebar-toggle]');

        assert.strictEqual(toggles, 1);
        assert.dom('[data-test-sidebar-toggle]').doesNotHaveAttribute('data-toggle', 'AdminLTE no longer handles it');
    });

    test('it renders component with the sign in button', async function (assert) {
        let session = {
            isAuthenticated: false
        };
        this.set('session', session);

        await render(hbs`
            <AppLayouts::ApplicationHeader
                @session={{this.session}}    
            />
        `);

        await click('[data-test-account-toggle] [data-test-dropdown-trigger]');
        assert.dom('#btn-signin').hasText('Sign In', 'signin button exists');
        assert.dom('#btn-signin').hasAttribute('aria-disabled', 'true');
        assert.dom('#btn-signin').isDisabled();
    });

    test('it shows the online dot on both avatars and the Online row in the profile menu', async function (assert) {
        await render(hbs`
            <AppLayouts::ApplicationHeader />
        `);
        assert.dom('[data-test-account-toggle] .header-user-avatar-wrap .header-status-dot').exists('dot on the header avatar');
        assert.dom('.app-header-account-head .header-avatar-status .header-status-dot').exists('dot on the menu avatar');
        assert.dom('.app-header-account-status .app-header-account-status-label').hasText('Online');
        assert.dom('.app-header-account-status .app-header-account-status-hint').hasText('Visible to your team');
    });

    test('it renders component with logged in user name and created date of that user', async function (assert) {
        await render(hbs`
            <AppLayouts::ApplicationHeader />
        `);
        assert.dom('.app-header-account-head p > small').hasText('Member since Feb 2022', 'date created matched');
    });
    test('it toggles the theme from the header and from the account menu', async function (assert) {
        let chosen = [];
        this.owner.register('service:theme', class extends Service {
            theme = 'light';
            choose(theme) {
                chosen.push(theme);
                this.theme = theme;
            }
        });
        await render(hbs`
            <AppLayouts::ApplicationHeader />
        `);
        assert.dom('[data-test-theme-toggle]').hasAttribute('aria-label', 'Toggle dark mode');
        await click('[data-test-theme-toggle]');
        assert.deepEqual(chosen, ['dark'], 'the first click chooses dark');
        await click('[data-test-account-theme]');
        assert.deepEqual(chosen, ['dark', 'light'], 'the account menu entry switches back');
    });

    test('it renders the breadcrumb in the header', async function (assert) {
        await render(hbs`
            <AppLayouts::ApplicationHeader />
        `);
        assert.dom('[data-test-header-breadcrumb]').exists('the breadcrumb slot is in the header');
    });

    test('it renders the global search in the navbar and a compact New icon', async function (assert) {
        await render(hbs`
            <AppLayouts::ApplicationHeader />
        `);
        assert.dom('nav.navbar .app-header-search').exists('the search is in the navbar');
        assert.dom('.app-header-search .ember-power-select-trigger').exists('the global search renders in it');
        assert.dom('[data-test-header-new] [data-icon="plus"]').exists('the compact New icon is rendered');
    });
    test('it lists the quick create entries in the New dropdown', async function (assert) {
        await render(hbs`
            <AppLayouts::ApplicationHeader />
        `);
        await click('[data-test-header-new] [data-test-dropdown-trigger]');
        const rows = this.element.querySelectorAll('[data-test-header-new] [data-test-dropdown-menu] > :not(hr)');
        assert.strictEqual(rows.length, 3, 'three entries');
        assert.dom('[data-test-header-new] [data-test-dropdown-menu] hr').exists('a divider before Project');
        ['tasks', 'comments', 'briefcase'].forEach((icon, idx) => {
            assert.dom(rows[idx].querySelector('[data-icon]')).hasAttribute('data-icon', icon);
        });
    });

    test('it labels the icon-only bell', async function (assert) {
        await render(hbs`
            <AppLayouts::ApplicationHeader />
        `);
        assert.dom('[data-test-bell]').hasAttribute('aria-label', 'Notifications');
    });

    test('Escape closes the account menu', async function (assert) {
        await render(hbs`
            <AppLayouts::ApplicationHeader />
        `);
        await click('[data-test-account-toggle] [data-test-dropdown-trigger]');
        assert.dom('[data-test-account-toggle] [data-test-dropdown-trigger]').hasAttribute('aria-expanded', 'true');
        await triggerKeyEvent('[data-test-account-toggle] [data-test-dropdown-menu]', 'keydown', 'Escape');
        assert.dom('[data-test-account-toggle] [data-test-dropdown-trigger]').hasAttribute('aria-expanded', 'false');
    });
});
module('Integration | Component | application-header project switcher', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:current-user', CurrentUserStub);
    });

    test('with no project selected the label is Select a project', async function (assert) {
        this.owner.lookup('service:tracked-project').setProjectId(null);
        await render(hbs`<AppLayouts::ApplicationHeader />`);
        assert.dom('[data-test-project-switcher]').includesText('Select a project');
    });

    test('the list ends with an All projects link', async function (assert) {
        this.owner.lookup('service:tracked-project').setProjectId(null);
        await render(hbs`<AppLayouts::ApplicationHeader />`);
        await openSelect('[data-test-project-switcher]');
        assert.dom('[data-test-project-switcher-all]').includesText('All projects');
    });
});
