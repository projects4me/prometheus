/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import EmberObject from '@ember/object';
import Service from '@ember/service';
import AclStub from '../../stub-services/acl-stub';

module('Integration | Component | issue/issue-details file preview', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:store', class extends Service {
            createRecord() { return EmberObject.create({}); }
            query() { return Promise.resolve({ objectAt: () => EmberObject.create({ downloadLink: 'tok' }) }); }
            adapterFor() { return { host: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E#' }; }
        });
        this.owner.register('service:current-user', class extends Service { user = EmberObject.create({ id: '1' }); });
        this.set('projectController', EmberObject.create({ members: [], membersList: [], issuesList: [], projectId: '1' }));
        this.set(
            'issue',
            EmberObject.create({
                id: '1',
                issueNumber: 1,
                subject: 'Files',
                timelogs: [],
                comments: [],
                files: [
                    EmberObject.create({ id: 'f1', name: 'photo.png', fileMime: 'image/png', fileThumbnail: '/t.png', fileSize: 10, fileUrl: '/photo.png' }),
                ],
            })
        );
    });

    test('clicking the file name opens the preview, Esc closes it and returns focus', async function (assert) {
        await render(hbs`<Issue::IssueDetails @issue={{this.issue}} @projectController={{this.projectController}} />`);
        await click('.issue-detail__file-name');
        assert.dom('.filePreviewModal').exists('preview modal is shown');
        document.querySelector('.filePreviewModal dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
        await waitUntil(() => !document.querySelector('.filePreviewModal'), { timeout: 2000 });
        assert.dom('.filePreviewModal').doesNotExist('preview closed');
        assert.dom('.issue-detail__file-name').isFocused();
    });

    test('clicking the thumbnail opens the preview and focus returns to the file name', async function (assert) {
        await render(hbs`<Issue::IssueDetails @issue={{this.issue}} @projectController={{this.projectController}} />`);
        await click('.issue-detail__file-thumb-button');
        assert.dom('.filePreviewModal').exists();
        document.querySelector('.filePreviewModal dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
        await waitUntil(() => !document.querySelector('.filePreviewModal'), { timeout: 2000 });
        assert.dom('.issue-detail__file-name').isFocused();
    });
});
