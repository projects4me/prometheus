import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';

module('Integration | Component | app-ui/navbar-items', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.owner.register('service:router', class extends Service {
			currentRouteName = 'app.project.issue.index';
			on() {}
			off() {}
		});
		this.set('metadata', {
			Dashboard: { label: 'views.nav.menu.dashboard.label', icon: 'dashboard', route: 'app', anchorRoute: '', projectRelated: false },
			Issue: { label: 'views.nav.menu.issue.label', icon: 'tasks', route: 'app.project.issue', anchorRoute: 'issue', projectRelated: true },
			Workspace: { label: 'views.nav.menu.workspace.label', icon: 'cubes', route: 'app.workspace', anchorRoute: 'workspace', projectRelated: true, workspaceRelated: true }
		});
		this.set('trackedProject', { shortCode: 'aprom', workspaceShortCode: 'agw' });
		this.set('navigate', () => {});
	});

	const template = hbs`
		<ul>
			<AppUi::NavbarItems @meta={{this.metadata}} @appPrefix="app" @trackedProject={{this.trackedProject}} @navigate={{this.navigate}} @collapsed={{this.collapsed}} />
		</ul>`;

	test('it renders one flat link per item, with the label and an icon', async function (assert) {
		await render(template);

		assert.dom('[data-navigation-module]').exists({ count: 3 });
		assert.dom('[data-navigation-module="Issue"] a').hasText('Issues').hasAttribute('aria-label', 'Issues');
		assert.dom('[data-navigation-module="Issue"] a .app-ui-icon').exists();
		assert.dom('ul ul').doesNotExist('no submenus');
	});

	test('it scopes the href by workspaceRelated and projectRelated', async function (assert) {
		await render(template);

		assert.dom('[data-navigation-module="Dashboard"] a').hasAttribute('href', '/app/');
		assert.dom('[data-navigation-module="Issue"] a').hasAttribute('href', '/app/project/aprom/issue');
		assert.dom('[data-navigation-module="Workspace"] a').hasAttribute('href', '/app/workspace/agw');
	});

	test('a child item lights alone, not its parent item', async function (assert) {
		this.owner.lookup('service:router').currentRouteName = 'app.settings.users';
		this.set('metadata', {
			Users: { label: 'views.nav.menu.user.label', icon: 'users', route: 'app.settings.users', anchorRoute: 'settings/users', projectRelated: false },
			Settings: { label: 'views.nav.menu.settings.label', icon: 'cogs', route: 'app.settings', anchorRoute: 'settings', projectRelated: false }
		});
		await render(template);

		assert.dom('[data-navigation-module="Users"] a').hasClass('is-active');
		assert.dom('[data-navigation-module="Settings"] a').doesNotHaveClass('is-active');
	});

	test('the active route is marked with is-active and aria-current', async function (assert) {
		await render(template);

		assert.dom('[data-navigation-module="Issue"] a').hasClass('is-active').hasAttribute('aria-current', 'page');
		assert.dom('[data-navigation-module="Dashboard"] a').doesNotHaveClass('is-active').doesNotHaveAttribute('aria-current');
	});

	test('it passes the clicked item to navigate', async function (assert) {
		this.set('navigate', (item) => assert.step(item.route));

		await render(template);
		await click('[data-navigation-module="Issue"] a');

		assert.verifySteps(['app.project.issue']);
	});

	test('it disables a workspace item until the workspace is known', async function (assert) {
		this.set('trackedProject', { shortCode: 'aprom', workspaceShortCode: undefined });

		await render(template);

		assert.dom('[data-navigation-module="Workspace"]').hasClass('is-disabled');
		assert.dom('[data-navigation-module="Workspace"] a').hasAttribute('aria-disabled', 'true');
		assert.dom('[data-navigation-module="Workspace"] a[href]').doesNotExist();
	});

	test('collapsed, each item shows its label as a tooltip', async function (assert) {
		this.set('collapsed', true);

		await render(template);

		let link = this.element.querySelector('[data-navigation-module="Issue"] a');
		assert.strictEqual(link._tippy?.props.content, 'Issues');
	});

	test('expanded, items have no tooltip', async function (assert) {
		this.set('collapsed', false);

		await render(template);

		assert.notOk(this.element.querySelector('[data-navigation-module="Issue"] a')._tippy);
	});
});
