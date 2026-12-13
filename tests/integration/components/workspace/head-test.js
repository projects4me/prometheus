/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';

class RouterStub extends Service {
    currentRouteName = 'app.workspace.index';
    transitions = [];
    transitionTo(...args) {
        this.transitions.push(args);
    }
}

module('Integration | Component | workspace/head', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:router', RouterStub);
        this.workspace = { name: 'Engineering', shortCode: 'ENG', projectCount: 3, memberCount: 5, crossProjectLinkCount: 14, crossProjectBlockingCount: 2 };
    });

    test('it shows the name, the counts and the five tabs', async function (assert) {
        await render(hbs`<Workspace::Head @workspace={{this.workspace}} />`);

        assert.dom('[data-test-page-head-title]').hasText('Engineering');
        assert.dom('.workspace-project-count').hasText('3');
        assert.dom('.workspace-member-count').hasText('5');
        assert.dom('[data-test-cross-project-links]').hasText('14');
        let tabs = [...document.querySelectorAll('[data-test-workspace-tabs] [data-tab]')].map((tab) => tab.dataset.tab);
        assert.deepEqual(tabs, ['overview', 'projects', 'environment', 'agents', 'settings']);
    });

    [
        ['app.workspace.index', 'overview'],
        ['app.workspace.settings.projects', 'projects'],
        ['app.workspace.settings.environment', 'environment'],
        ['app.workspace.settings.agents', 'agents'],
        ['app.workspace.settings.delete', 'settings'],
        ['app.workspace.settings.index', 'settings']
    ].forEach(([route, tab]) => {
        test(`${route} marks the ${tab} tab active`, async function (assert) {
            this.owner.lookup('service:router').currentRouteName = route;
            await render(hbs`<Workspace::Head @workspace={{this.workspace}} />`);

            assert.dom('[data-test-workspace-tabs] [aria-selected="true"]').exists({ count: 1 });
            assert.dom(`[data-test-workspace-tabs] [data-tab="${tab}"]`).hasAttribute('aria-selected', 'true');
        });
    });

    test('it hides the tabs of the routes the user cannot open', async function (assert) {
        this.owner.register('service:acl', class extends Service {
            checkAccess() {
                return true;
            }
            hasRouteAccess(route) {
                return route === 'app.workspace.index';
            }
        });
        await render(hbs`<Workspace::Head @workspace={{this.workspace}} />`);

        let tabs = [...document.querySelectorAll('[data-test-workspace-tabs] [data-tab]')].map((tab) => tab.dataset.tab);
        assert.deepEqual(tabs, ['overview']);
    });

    test('clicking a tab opens its route with the short code', async function (assert) {
        this.owner.lookup('service:router').currentRouteName = 'app.workspace.settings.projects';
        await render(hbs`<Workspace::Head @workspace={{this.workspace}} />`);

        await click('[data-tab="overview"]');
        await click('[data-tab="agents"]');

        assert.deepEqual(this.owner.lookup('service:router').transitions, [
            ['app.workspace.index', 'ENG'],
            ['app.workspace.settings.agents', 'ENG']
        ]);
    });
});
