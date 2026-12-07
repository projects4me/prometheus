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

module('Integration | Component | issue/issue-details file delete', function (hooks) {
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
        this.destroyCalls = 0;
        this.destroyOutcome = 'resolve';
        let test = this;
        let file = EmberObject.create({
            id: 'f1', name: 'a-very-long-file-name.png', fileMime: 'image/png', fileThumbnail: '0', fileSize: 10, fileUrl: '/x.png',
            destroyRecord() {
                test.destroyCalls++;
                return test.destroyOutcome === 'resolve' ? Promise.resolve() : Promise.reject(new Error('nope'));
            },
        });
        this.set('issue', EmberObject.create({ id: '1', issueNumber: 1, subject: 'Files', timelogs: [], comments: [], files: A([file]) }));
    });

    const open = async () => {
        await render(hbs`<Issue::IssueDetails @issue={{this.issue}} @projectController={{this.projectController}} />`);
        await click('.issue-detail__file [data-btn], .issue-detail__file button[aria-label="Delete"]');
    };

    test('the trash button opens the confirm dialog naming the file, no toast asks', async function (assert) {
        await open();
        assert.dom('[data-test-delete-file-dialog]').exists();
        assert.dom('[data-test-delete-file-dialog] [data-modal-text]').includesText('a-very-long-file-name.png');
        assert.strictEqual(this.toastCalls.length, 0, 'no toast');
        assert.strictEqual(this.destroyCalls, 0);
    });

    test('Cancel keeps the file and makes no request', async function (assert) {
        await open();
        await click('[data-test-delete-file-dialog] [data-btn="cancel"]');
        await waitUntil(() => !document.querySelector('[data-test-delete-file-dialog]'), { timeout: 2000 });
        assert.strictEqual(this.destroyCalls, 0);
        assert.dom('.issue-detail__file').exists({ count: 1 });
    });

    test('Confirm deletes the file and shows the success toast', async function (assert) {
        await open();
        await click('[data-test-delete-file-dialog] [data-btn="save"]');
        await waitUntil(() => !document.querySelector('[data-test-delete-file-dialog]'), { timeout: 2000 });
        assert.strictEqual(this.destroyCalls, 1);
        assert.strictEqual(this.issue.files.length, 0, 'the file left the issue');
        assert.strictEqual(this.toastCalls.at(-1).kind, 'success');
    });

    test('a rejected delete keeps the file listed, shows the error and leaves the dialog open', async function (assert) {
        this.destroyOutcome = 'reject';
        await open();
        await click('[data-test-delete-file-dialog] [data-btn="save"]');
        assert.strictEqual(this.destroyCalls, 1);
        assert.dom('[data-test-delete-file-dialog]').exists('dialog stays open');
        assert.dom('[data-test-delete-file-dialog] [data-btn="save"]').isNotDisabled();
        assert.dom('.issue-detail__file').exists({ count: 1 });
        assert.strictEqual(this.toastCalls.at(-1).kind, 'error');
    });
});
