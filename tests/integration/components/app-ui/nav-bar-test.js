/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';
import CurrentUserStub from '../../stub-services/current-user-stub';

class AclStub extends Service {
    deny = [];
    checkAccess(context) {
        return !this.deny.includes(context);
    }
}

const withProject = (shortCode, workspaceShortCode, name) => class extends Service {
    shortCode = shortCode;
    workspaceShortCode = workspaceShortCode;
    name = name;
    getProjectId() { return shortCode ? '1' : undefined; }
};

const modules = (element, group) =>
    [...element.querySelectorAll(`[data-navigation-group="${group}"] li[data-navigation-module]`)].map((li) => li.dataset.navigationModule);

module('Integration | Component | nav-bar', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:current-user', CurrentUserStub);
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:tracked-project', withProject('aprom', 'agw', 'A Prometheus'));
    });

    test('it renders the four groups in order, without a heading on the first', async function (assert) {
        await render(hbs`<AppUi::NavBar />`);

        assert.dom('nav.app-ui-nav-bar').hasAttribute('aria-label', 'Main navigation');
        assert.deepEqual(modules(this.element, 'workspace'), ['Dashboard', 'Project', 'Workspaces']);
        assert.deepEqual(modules(this.element, 'project'), ['Overview', 'Issue', 'Board', 'Gantt', 'Calendar', 'Docs', 'Conversation', 'Idea', 'Workspace', 'ProjectSettings']);
        assert.deepEqual(modules(this.element, 'admin'), ['Users', 'Roles', 'Agents', 'Workflows', 'Settings']);
        assert.deepEqual(modules(this.element, 'foot'), ['Developer']);
        assert.dom('[data-navigation-group="workspace"] .app-ui-nav-bar__heading').doesNotExist();
    });

    test('Users and Roles are hidden without their permissions', async function (assert) {
        this.owner.lookup('service:acl').deny = ['user.read', 'role.read'];
        await render(hbs`<AppUi::NavBar />`);

        assert.deepEqual(modules(this.element, 'admin'), ['Agents', 'Workflows', 'Settings']);
    });

    test('the Project group is headed by the project name and its code', async function (assert) {
        await render(hbs`<AppUi::NavBar />`);

        assert.dom('[data-navigation-group="project"] .app-ui-nav-bar__heading-name').hasText('A Prometheus');
        assert.dom('[data-navigation-group="project"] .app-ui-nav-bar__code').hasText('aprom');
        assert.dom('[data-navigation-group="admin"] .app-ui-nav-bar__heading').hasText('Administration');
        assert.dom('.app-ui-navbar-items__item.is-disabled').doesNotExist();
    });

    test('the project items are disabled without a project, and the heading says so', async function (assert) {
        this.owner.register('service:tracked-project', withProject(undefined, undefined, undefined));

        await render(hbs`<AppUi::NavBar />`);

        assert.dom('[data-navigation-group="project"] .app-ui-nav-bar__heading-name').hasText('Select a project');
        assert.dom('[data-navigation-group="project"] .app-ui-nav-bar__code').doesNotExist();
        assert.dom('[data-navigation-group="project"] .app-ui-navbar-items__item.is-disabled').exists({ count: 10 });
        assert.dom('.is-disabled a').hasAttribute('aria-disabled', 'true');
        assert.dom('.is-disabled').hasAttribute('title', 'Select a project');
        assert.dom('.is-disabled a[href]').doesNotExist();
        assert.dom('[data-navigation-group="workspace"] .is-disabled').doesNotExist();
    });

    test('the new entries link to their routes', async function (assert) {
        await render(hbs`<AppUi::NavBar />`);

        let href = (item) => this.element.querySelector(`[data-navigation-module="${item}"] a`).getAttribute('href');
        assert.ok(href('Overview').endsWith('/project/aprom/'), href('Overview'));
        assert.ok(href('Calendar').endsWith('/project/aprom/calendar'), href('Calendar'));
        assert.ok(href('Docs').endsWith('/project/aprom/docs'), href('Docs'));
        assert.ok(href('ProjectSettings').endsWith('/project/aprom/settings'), href('ProjectSettings'));
        assert.ok(href('Workspaces').endsWith('/workspace'), href('Workspaces'));
        assert.ok(href('Agents').endsWith('/agent'), href('Agents'));
        assert.ok(href('Workflows').endsWith('/workflow'), href('Workflows'));
        assert.dom('[data-navigation-module="Gantt"] a').hasText('Gantt');
        assert.dom('[data-navigation-module="Developer"] a').hasText('Component library');
    });

    test('the Workspace item links to the workspace overview and ProjectSettings sits last', async function (assert) {
        await render(hbs`<AppUi::NavBar />`);

        let project = modules(this.element, 'project');
        assert.strictEqual(project[project.length - 2], 'Workspace');
        assert.strictEqual(project[project.length - 1], 'ProjectSettings');
        assert.dom('[data-navigation-module="Workspace"] a').hasText('Workspace').hasAttribute('href', /\/workspace\/agw$/);
        assert.dom('[data-navigation-module="ProjectSettings"] a').hasText('Settings');
    });

    test('the Workspace item is disabled without a workspace', async function (assert) {
        this.owner.register('service:tracked-project', withProject('aprom', undefined, 'A Prometheus'));

        await render(hbs`<AppUi::NavBar />`);

        assert.dom('[data-navigation-module="Workspace"]').hasClass('is-disabled');
        assert.dom('[data-navigation-module="Workspace"] a[href]').doesNotExist();
    });

    test('an item without access is not shown', async function (assert) {
        this.owner.lookup('service:acl').deny = ['user.read', 'role.read', 'agent.read', 'workflow.read', 'workspace.read', 'setting.read', 'projectai.read'];

        await render(hbs`<AppUi::NavBar />`);

        assert.deepEqual(modules(this.element, 'admin'), []);
        assert.deepEqual(modules(this.element, 'foot'), []);
        assert.deepEqual(modules(this.element, 'workspace'), ['Dashboard', 'Project']);
        assert.false(modules(this.element, 'project').includes('ProjectSettings'));
    });

    test('there are no submenus', async function (assert) {
        await render(hbs`<AppUi::NavBar />`);

        assert.dom('li[data-navigation-action]').doesNotExist();
        assert.dom('[data-navigation-module="Project"] ul').doesNotExist();
    });

    test('the drawer ends with the copyright and the Report an issue link, shown on phones only', async function (assert) {
        await render(hbs`<AppUi::NavBar />`);

        assert.dom('[data-test-nav-bar-legal] [data-footer="copyright"]').exists();
        assert.dom('[data-test-nav-bar-legal] [data-test-footer-report]')
            .hasAttribute('href', 'https://github.com/projects4me/prometheus/issues')
            .hasAttribute('target', '_blank')
            .hasAttribute('rel', 'noopener noreferrer');
        // The page footer is hidden on phones: the drawer's copy must not carry its class.
        assert.dom('[data-test-nav-bar-legal] .app-layouts-application-footer, [data-test-nav-bar-legal] [data-test-application-footer]').doesNotExist();
        // Hidden above the phone breakpoint, shown at or below it (the test container is wider than 600px).
        const legal = this.element.querySelector('[data-test-nav-bar-legal]');
        assert.strictEqual(getComputedStyle(legal).display, window.innerWidth <= 600 ? 'flex' : 'none');
    });
});
