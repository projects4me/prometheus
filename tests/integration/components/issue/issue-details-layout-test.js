/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import EmberObject from '@ember/object';
import Service from '@ember/service';
import AclStub from '../../stub-services/acl-stub';

const ASSIGNEE_AVATAR = '[data-field="issue.assignee"] [data-test-avatar]';

module('Integration | Component | issue/issue-details layout', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:current-user', class extends Service { user = EmberObject.create({ id: '1' }); });
        this.set('projectController', EmberObject.create({ members: [], membersList: [], issuesList: [], projectId: '1' }));
        this.set(
            'issue',
            EmberObject.create({
                id: '1',
                issueNumber: 1,
                subject: 'Narrow',
                description: 'word '.repeat(40) + 'https://example.com/' + 'a'.repeat(120),
                assignedTo: EmberObject.create({ id: '7', name: 'Alexandria Montgomery-Longname', type: 'user' }),
                timelogs: [],
                comments: [],
                files: [],
            })
        );
        this.hostStyle = document.createElement('style');
        document.head.appendChild(this.hostStyle);
    });

    hooks.afterEach(function () {
        this.hostStyle.remove();
    });

    test('a long description and URL wrap inside a narrow container', async function (assert) {
        this.hostStyle.textContent = '.narrow-details-host { width: 320px; }';
        await render(hbs`
            <div id="narrow" class="narrow-details-host">
                <Issue::IssueDetails @issue={{this.issue}} @projectController={{this.projectController}} />
            </div>
        `);
        const host = document.querySelector('#narrow').getBoundingClientRect();
        const description = document.querySelector('[data-field="issue.description"]').getBoundingClientRect();
        assert.ok(description.right <= host.right + 1, 'description stays inside the container');
    });

    test('the assignee avatar sits inside the People box', async function (assert) {
        await render(hbs`<Issue::IssueDetails @issue={{this.issue}} @projectController={{this.projectController}} />`);
        assert.dom(ASSIGNEE_AVATAR).exists();
        assert.dom('.issue-detail__people [data-field="issue.assignee"]').exists();
    });

    test('the page is two columns when wide and one column in the quick view', async function (assert) {
        this.hostStyle.textContent = '.wide-details-host { width: 1200px; }';
        await render(hbs`
            <div class="wide-details-host">
                <Issue::IssueDetails @issue={{this.issue}} @projectController={{this.projectController}} />
            </div>
        `);
        const columns = getComputedStyle(document.querySelector('.issue-detail__layout')).gridTemplateColumns.split(' ');
        assert.strictEqual(columns.length, 2, 'two columns');
    });
});
