/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { pageClass, pageWidth } from 'prometheus/utils/page-frame';

module('Unit | Utility | page-frame', function () {
    test('pageClass is page- and the route name without app., dots and underscores as dashes', function (assert) {
        assert.strictEqual(pageClass('app.project.issue.index'), 'page-project-issue-index');
        assert.strictEqual(pageClass('app.project.loading'), 'page-project-loading');
        assert.strictEqual(pageClass('app.project.issue.index_loading'), 'page-project-issue-index-loading');
        assert.strictEqual(pageClass('app.index'), 'page-index');
        assert.strictEqual(pageClass('app'), 'page-app');
        assert.strictEqual(pageClass('application'), 'page-application');
        assert.strictEqual(pageClass('signin.index'), 'page-signin-index');
    });

    test('pageClass is empty without a route name', function (assert) {
        assert.strictEqual(pageClass(undefined), '');
        assert.strictEqual(pageClass(null), '');
        assert.strictEqual(pageClass(''), '');
    });

    test('pageWidth is wide for the board, gantt and calendar and their sub-states, default elsewhere', function (assert) {
        assert.strictEqual(pageWidth('app.project.board'), 'wide');
        assert.strictEqual(pageWidth('app.workflow.page'), 'wide');
        assert.strictEqual(pageWidth('app.workflow.index'), 'default');
        assert.strictEqual(pageWidth('app.project.gantt'), 'wide');
        assert.strictEqual(pageWidth('app.project.calendar'), 'wide');
        assert.strictEqual(pageWidth('app.project.board_loading'), 'wide');
        assert.strictEqual(pageWidth('app.project.idea'), 'wide');
        assert.strictEqual(pageWidth('app.project.idea.index'), 'wide');
        assert.strictEqual(pageWidth('app.project.conversation.index'), 'wide');
        assert.strictEqual(pageWidth('app.project.people.index'), 'wide');
        assert.strictEqual(pageWidth('app.project.idea_loading'), 'wide');
        assert.strictEqual(pageWidth('app.project.conversation.page'), 'wide');
        assert.strictEqual(pageWidth('app.project.docs.index'), 'wide');
        assert.strictEqual(pageWidth('app.project.docs.doc'), 'wide');
        assert.strictEqual(pageWidth('app.project.docs.usage'), 'wide');
        assert.strictEqual(pageWidth('app.project.index'), 'wide');
        assert.strictEqual(pageWidth('app.project.issue.page'), 'wide');
        assert.strictEqual(pageWidth('app.role.index'), 'wide');
        assert.strictEqual(pageWidth('app.role.page'), 'wide');
        assert.strictEqual(pageWidth('app.workspace.index'), 'wide');
        assert.strictEqual(pageWidth('app.workspace.settings'), 'wide');
        assert.strictEqual(pageWidth('app.workspace.settings.index'), 'wide');
        assert.strictEqual(pageWidth('app.workspace.settings.projects'), 'wide');
        assert.strictEqual(pageWidth('app.workspace.settings.environment'), 'wide');
        assert.strictEqual(pageWidth('app.workspace.settings.agents'), 'wide');
        assert.strictEqual(pageWidth('app.workspace.settings.delete'), 'wide');
        assert.strictEqual(pageWidth('app.workspaces.index'), 'wide');
        assert.strictEqual(pageWidth('app.workspaces.edit'), 'default');
        assert.strictEqual(pageWidth('app.project.issue.create'), 'default');
        assert.strictEqual(pageWidth('app.project.issue.edit'), 'default');
        assert.strictEqual(pageWidth('app.project.boarding'), 'default');
        assert.strictEqual(pageWidth('app.project.issue.index'), 'default');
        assert.strictEqual(pageWidth('app.project.settings'), 'narrow');
        assert.strictEqual(pageWidth('app.project.settings.ai'), 'narrow');
        assert.strictEqual(pageWidth(undefined), 'default');
    });
});
