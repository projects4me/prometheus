/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { workspaceTabFor, workspaceTabRoute } from 'prometheus/utils/workspace/tabs';

module('Unit | Utility | workspace/tabs', function () {
    test('each workspace route activates its own tab', function (assert) {
        assert.strictEqual(workspaceTabFor('app.workspace.index'), 'overview');
        assert.strictEqual(workspaceTabFor('app.workspace.settings.projects'), 'projects');
        assert.strictEqual(workspaceTabFor('app.workspace.settings.environment'), 'environment');
        assert.strictEqual(workspaceTabFor('app.workspace.settings.agents'), 'agents');
        assert.strictEqual(workspaceTabFor('app.workspace.settings.integrations'), 'integrations');
        assert.strictEqual(workspaceTabFor('app.workspace.settings.delete'), 'settings');
    });

    test('the settings index route activates the Settings tab', function (assert) {
        assert.strictEqual(workspaceTabFor('app.workspace.settings.index'), 'settings');
    });

    test('a route outside the workspace pages activates no tab', function (assert) {
        assert.strictEqual(workspaceTabFor('app.project.index'), '');
        assert.strictEqual(workspaceTabFor(undefined), '');
    });

    test('a tab opens its route', function (assert) {
        assert.strictEqual(workspaceTabRoute('settings'), 'app.workspace.settings.delete');
        assert.strictEqual(workspaceTabRoute('overview'), 'app.workspace.index');
        assert.strictEqual(workspaceTabRoute('nope'), undefined);
    });
});
