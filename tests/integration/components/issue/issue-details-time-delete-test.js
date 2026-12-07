/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import EmberObject from '@ember/object';
import Service from '@ember/service';
import { A } from '@ember/array';
import AclStub from '../../stub-services/acl-stub';

module('Integration | Component | issue/issue-details time delete', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.toastCalls = [];
        let toastCalls = this.toastCalls;
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:store', class extends Service {
            createRecord() { return EmberObject.create({}); }
            query() { return Promise.resolve({ objectAt: () => EmberObject.create({}) }); }
            adapterFor() { return { host: 'data:,' }; }
        });
        this.owner.register('service:current-user', class extends Service { user = EmberObject.create({ id: '1' }); });
        this.owner.register('service:toasts', class extends Service {
            show(options) { toastCalls.push(options); return { update() {} }; }
        });
        this.set('projectController', EmberObject.create({ members: [], membersList: [], issuesList: [], projectId: '1' }));
        this.saveCalls = 0;
        this.rollbacks = 0;
        this.saveOutcome = 'resolve';
        let test = this;
        let log = EmberObject.create({
            id: 't1', days: 0, hours: 2, minutes: 30, createdUser: '1', createdUserName: 'Jane Doe', spentOn: '2026-12-01', description: 'work',
            deleteRecord() { test.deleted = true; },
            save() {
                test.saveCalls++;
                return test.saveOutcome === 'resolve' ? Promise.resolve() : Promise.reject(new Error('nope'));
            },
            rollbackAttributes() { test.rollbacks++; },
        });
        this.set('issue', EmberObject.create({
            id: '1', issueNumber: 1, subject: 'Time', timelogs: [], comments: [], files: A([]), spent: A([log]), estimated: A([]),
        }));
    });

    const open = async () => {
        await render(hbs`<Issue::IssueDetails @issue={{this.issue}} @projectController={{this.projectController}} />`);
        await click('[data-issue-spent-id="t1"] .issue-detail__row-menu button');
        let items = [...document.querySelectorAll('[data-issue-spent-id="t1"] .issue-detail__row-menu button')];
        await click(items.at(-1));
    };

    test('Delete opens the confirm dialog with the duration and author, no toast asks', async function (assert) {
        await open();
        assert.dom('[data-test-delete-log-dialog]').exists();
        assert.dom('[data-test-delete-log-dialog] [data-modal-text]').includesText('Jane Doe');
        assert.dom('[data-test-delete-log-dialog] [data-modal-text]').includesText('2h 30m');
        assert.strictEqual(this.toastCalls.length, 0);
        assert.strictEqual(this.saveCalls, 0);
    });

    test('Cancel makes no request', async function (assert) {
        await open();
        await click('[data-test-delete-log-dialog] [data-btn="cancel"]');
        await waitUntil(() => !document.querySelector('[data-test-delete-log-dialog]'), { timeout: 2000 });
        assert.strictEqual(this.saveCalls, 0);
        assert.notOk(this.deleted);
    });

    test('Confirm deletes the entry and shows the success toast', async function (assert) {
        await open();
        await click('[data-test-delete-log-dialog] [data-btn="save"]');
        await waitUntil(() => !document.querySelector('[data-test-delete-log-dialog]'), { timeout: 2000 });
        assert.strictEqual(this.saveCalls, 1);
        assert.ok(this.deleted);
        assert.strictEqual(this.toastCalls.at(-1).kind, 'success');
    });

    test('a rejected save rolls back, shows the error and leaves the dialog open', async function (assert) {
        this.saveOutcome = 'reject';
        await open();
        await click('[data-test-delete-log-dialog] [data-btn="save"]');
        assert.strictEqual(this.rollbacks, 1);
        assert.dom('[data-test-delete-log-dialog]').exists();
        assert.strictEqual(this.toastCalls.at(-1).kind, 'error');
    });
});
