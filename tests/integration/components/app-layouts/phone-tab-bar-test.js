/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled, triggerKeyEvent, waitFor } from '@ember/test-helpers';
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { hbs } from 'ember-cli-htmlbars';
import CurrentUserStub from '../../stub-services/current-user-stub';
import AclStub from '../../stub-services/acl-stub';
import { setComponentTemplate } from '@ember/component';
import templateOnly from '@ember/component/template-only';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { openSelect, typeInSelectSearch } from 'prometheus/tests/helpers/select';

class ViewportStub extends Service {
    @tracked isSmallPhone = true;
    isPhone = true;
    isTablet = true;
}

class NotificationsStub extends Service {
    @tracked hasUnreadNotifications = true;
    isBellRinging = false;
}

const withProject = (shortCode) => class extends Service {
    shortCode = shortCode;
    getProjectId() { return shortCode ? '1' : undefined; }
};

const routerAt = (currentRouteName) => class extends Service {
    currentRouteName = currentRouteName;
    on() {}
    off() {}
};

module('Integration | Component | app-layouts/phone-tab-bar', function (hooks) {
    setupRenderingTest(hooks);
    setupMirage(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:current-user', CurrentUserStub);
        this.owner.register('service:viewport', ViewportStub);
        this.owner.register('service:notifications', NotificationsStub);
        this.owner.register('service:tracked-project', withProject('aprom'));
        this.owner.register('service:router', routerAt('app.project.issue.index'));
    });

    test('it shows the five tabs in order, with Issues current', async function (assert) {
        await render(hbs`<AppLayouts::PhoneTabBar />`);

        assert.dom('[data-test-phone-tab-bar]').hasAttribute('aria-label', 'Quick actions');
        const labels = [...this.element.querySelectorAll('.app-layouts-phone-tab-bar__label')].map((el) => el.textContent.trim());
        assert.deepEqual(labels, ['Issues', 'Board', 'Search', 'Alerts'], 'labelled tabs around New');
        assert.dom('[data-test-tab-bar-new] [data-test-dropdown-trigger]').hasAttribute('aria-label', 'New');
        assert.dom('[data-test-tab-bar-issues]').hasAttribute('aria-current', 'page');
        assert.dom('[data-test-tab-bar-board]').doesNotHaveAttribute('aria-current');
        assert.dom('[data-test-tab-bar-issues]').doesNotHaveAttribute('aria-disabled');
        assert.dom('[data-test-tab-bar-unread]').exists('the unread dot on the bell');
    });

    test('the Board tab is current on the board', async function (assert) {
        this.owner.register('service:router', routerAt('app.project.board'));
        await render(hbs`<AppLayouts::PhoneTabBar />`);

        assert.dom('[data-test-tab-bar-board]').hasAttribute('aria-current', 'page');
        assert.dom('[data-test-tab-bar-issues]').doesNotHaveAttribute('aria-current');
    });

    test('without a project Issues and Board are disabled with the sidebar hint, and New disables Issue and Thread', async function (assert) {
        this.owner.register('service:tracked-project', withProject(undefined));
        await render(hbs`<AppLayouts::PhoneTabBar />`);

        for (const tab of ['issues', 'board']) {
            assert.dom(`[data-test-tab-bar-${tab}]`).hasAttribute('aria-disabled', 'true');
            assert.dom(`[data-test-tab-bar-${tab}]`).hasAttribute('title', 'Select a project');
            assert.dom(`[data-test-tab-bar-${tab}]`).doesNotHaveAttribute('href');
        }

        await click('[data-test-tab-bar-new] [data-test-dropdown-trigger]');
        assert.dom('[data-test-tab-bar-new] [data-test-new-issue]').isDisabled();
        assert.dom('[data-test-tab-bar-new] [data-test-new-thread]').isDisabled();
        assert.dom('[data-test-tab-bar-new] [data-test-new-project]').exists();
    });

    test('New opens the New menu (Issue, Thread, Project) and closes the notifications panel', async function (assert) {
        const panel = this.owner.lookup('service:notifications-panel');
        await render(hbs`<AppLayouts::PhoneTabBar />`);
        panel.toggle();

        await click('[data-test-tab-bar-new] [data-test-dropdown-trigger]');

        const rows = this.element.querySelectorAll('[data-test-tab-bar-new] [data-test-dropdown-menu] > :not(hr)');
        assert.strictEqual(rows.length, 3, 'Issue, Thread and Project');
        assert.dom('[data-test-tab-bar-new] [data-test-new-issue]').hasTagName('a', 'Issue links to the project');
        assert.dom('[data-test-tab-bar-new] .app-ui-dropdown__menu').hasClass('is-open');
        assert.false(panel.isOpen, 'one overlay at a time');
    });

    test('Search opens a modal with the global search, and choosing a result closes it', async function (assert) {
        // GlobalSearch's own select-and-navigate path is covered by global-search-test; here a stand-in reports a pick.
        this.owner.register('component:app-layouts/global-search', setComponentTemplate(
            hbs`<button type="button" data-test-pick {{on "click" (fn @onSelect (hash number=2))}}>pick</button>`,
            templateOnly()
        ));

        await render(hbs`<AppLayouts::PhoneTabBar />`);
        assert.dom('[data-test-tab-bar-search-modal]').doesNotExist();

        await click('[data-test-tab-bar-search]');
        await waitFor('dialog.app-ui-modal[open]');
        assert.dom('[data-test-tab-bar-search-modal]').exists();
        assert.dom('[data-test-tab-bar-search-modal] .app-ui-modal__title').hasText('Search');
        assert.dom('[data-test-tab-bar-search]').hasAttribute('aria-expanded', 'true');

        await click('[data-test-pick]');

        assert.dom('[data-test-tab-bar-search-modal]').doesNotExist('the modal closes on select');
        assert.dom('[data-test-tab-bar-search]').hasAttribute('aria-expanded', 'false');
    });

    test('tapping the search field keeps the modal open: typing shows results, and picking one opens it and closes the modal', async function (assert) {
        const project = this.server.create('project', { shortCode: 'aprom' });
        this.server.create('issue', { id: '2', subject: 'beta two', issueNumber: 2, projectId: project.id });
        this.server.get('/search', (schema, request) => ({
            data: [{
                type: 'searchresult',
                id: 'issue:2',
                attributes: { module: 'issue', recordId: '2', title: null, snippet: null, score: 1, matchedBy: ['fts'], pinned: false }
            }],
            meta: { query: request.queryParams.q, types: ['issue'], semantic: 'ok' }
        }));
        const visits = [];
        this.owner.register('service:router', class extends Service {
            currentRouteName = 'app.project.issue.index';
            transitionTo(...args) { visits.push(args); }
        });

        await render(hbs`<AppLayouts::PhoneTabBar />`);
        await click('[data-test-tab-bar-search]');
        await waitFor('dialog.app-ui-modal[open]');
        assert.dom('[data-test-tab-bar-search-modal] .ember-power-select-trigger').isFocused('the field has the focus');

        // Opening the list re-rendered the modal's dialog setup, which closed the dialog and with it the search (aprom-5556)
        await openSelect('[data-test-tab-bar-search-modal]');
        assert.dom('[data-test-tab-bar-search-modal]').exists('the modal stays after the field is tapped');
        assert.dom('[data-test-tab-bar-search-modal]').hasAttribute('open');

        await typeInSelectSearch('beta');
        await settled();
        assert.dom('[data-test-tab-bar-search-modal]').hasAttribute('open', '', 'still open while typing');
        assert.dom('[data-test-global-search-option="2"]').exists('the results show');

        await click('[data-test-global-search-option="2"]');
        assert.deepEqual(visits.map((v) => v[0]), ['app.project', 'app.project.issue.page'], 'opens the issue');
        assert.dom('[data-test-tab-bar-search-modal]').doesNotExist('picking a result closes the modal');
    });

    test('a tap on the backdrop closes the search modal', async function (assert) {
        await render(hbs`<AppLayouts::PhoneTabBar />`);
        await click('[data-test-tab-bar-search]');
        await waitFor('dialog.app-ui-modal[open]');

        await click('[data-test-tab-bar-search-modal]');

        assert.dom('[data-test-tab-bar-search-modal]').doesNotExist();
        assert.dom('[data-test-tab-bar-search]').hasAttribute('aria-expanded', 'false');
    });

    test('Escape closes the search modal', async function (assert) {
        await render(hbs`<AppLayouts::PhoneTabBar />`);
        await click('[data-test-tab-bar-search]');

        // Esc on a native dialog fires cancel; the modal closes through @onClose
        document.querySelector('[data-test-tab-bar-search-modal]').dispatchEvent(new Event('cancel', { cancelable: true }));
        await settled();

        assert.dom('[data-test-tab-bar-search-modal]').doesNotExist();
        assert.dom('[data-test-tab-bar-search]').hasAttribute('aria-expanded', 'false');
    });

    test('Alerts toggles the notifications panel; Escape closes it and focuses the tab', async function (assert) {
        await render(hbs`<AppLayouts::PhoneTabBar /><AppLayouts::NotificationsSidebar />`);
        const panel = this.owner.lookup('service:notifications-panel');

        await click('[data-test-tab-bar-alerts]');
        assert.true(panel.isOpen);
        assert.dom('[data-test-tab-bar-alerts]').hasAttribute('aria-pressed', 'true');
        assert.true(document.body.classList.contains('notifications-sidebar-open'), 'the panel slides in');

        await click('[data-test-tab-bar-alerts]');
        assert.false(panel.isOpen, 'a second tap closes it');
        assert.false(document.body.classList.contains('notifications-sidebar-open'));

        await click('[data-test-tab-bar-alerts]');
        await triggerKeyEvent(document, 'keydown', 'Escape');
        assert.false(panel.isOpen, 'Escape closes it');
        assert.dom('[data-test-tab-bar-alerts]').isFocused('the focus goes back to Alerts');
    });

    test('Search closes the notifications panel', async function (assert) {
        await render(hbs`<AppLayouts::PhoneTabBar />`);
        const panel = this.owner.lookup('service:notifications-panel');
        await click('[data-test-tab-bar-alerts]');

        await click('[data-test-tab-bar-search]');

        assert.false(panel.isOpen);
        assert.dom('[data-test-tab-bar-search-modal]').exists();
    });

    test('an open search modal does not come back on its own after the bar hides and shows again', async function (assert) {
        await render(hbs`<AppLayouts::PhoneTabBar />`);
        const viewport = this.owner.lookup('service:viewport');
        await click('[data-test-tab-bar-search]');

        viewport.isSmallPhone = false;
        await settled();
        viewport.isSmallPhone = true;
        await settled();

        assert.dom('[data-test-tab-bar-search-modal]').doesNotExist();
    });

    test('Escape still closes the panel while the bar is hidden, and Escape during IME composition does nothing', async function (assert) {
        await render(hbs`<AppLayouts::PhoneTabBar /><AppLayouts::NotificationsSidebar />`);
        const panel = this.owner.lookup('service:notifications-panel');
        await click('[data-test-tab-bar-alerts]');

        await triggerKeyEvent(document, 'keydown', 'Escape', { isComposing: true });
        assert.true(panel.isOpen, 'composition Escape is ignored');

        this.owner.lookup('service:viewport').isSmallPhone = false;
        await settled();
        await triggerKeyEvent(document, 'keydown', 'Escape');
        assert.false(panel.isOpen);
    });

    test('it is hidden above 600px', async function (assert) {
        await render(hbs`<AppLayouts::PhoneTabBar />`);
        this.owner.lookup('service:viewport').isSmallPhone = false;
        await settled();

        assert.dom('[data-test-phone-tab-bar]').doesNotExist();
    });

    test('it hides while a page shows its own bottom action bar', async function (assert) {
        this.set('showActions', true);
        await render(hbs`
            <AppLayouts::PhoneTabBar />
            {{#if this.showActions}}<div {{bottom-action-bar}} data-test-actions></div>{{/if}}
        `);
        assert.dom('[data-test-phone-tab-bar]').doesNotExist('hidden while the action bar is on the page');

        this.set('showActions', false);
        await settled();
        assert.dom('[data-test-phone-tab-bar]').exists('back when the action bar leaves');
    });
});
