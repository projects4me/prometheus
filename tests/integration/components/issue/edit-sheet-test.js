/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import Service from '@ember/service';
import EmberObject from '@ember/object';
import { render, click, fillIn, settled, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { chooseOption } from 'prometheus/tests/helpers/select';

/**
 * A stand-in issue: save() records the values it was saved with, and fails or waits when the test says so.
 */
class TestIssue extends EmberObject {
    saves = [];
    fail = null;
    gate = null;

    async save() {
        if (this.gate) {
            await this.gate;
        }
        if (this.fail) {
            throw this.fail;
        }
        this.saves.push({
            startDate: this.startDate, endDate: this.endDate, status: this.status, statusId: this.statusId,
            assignee: this.assignee, milestoneId: this.milestoneId
        });
        return this;
    }
}

const makeIssue = (extra = {}) => TestIssue.create({
    id: '5', issueNumber: 5, subject: 'Subject 5', projectId: '1', conversationRoomId: '30',
    status: 'new', statusId: 's1', assignee: '7', milestoneId: 'm1',
    startDate: '2026-11-10', endDate: '2026-11-13', ...extra
});

module('Integration | Component | issue/edit-sheet', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        const test = this;
        this.comments = [];
        this.commentFail = null;
        this.owner.register('service:store', class extends Service {
            peekAll() {
                return [];
            }

            async query() {
                return [];
            }

            createRecord(model, attrs) {
                return {
                    ...attrs,
                    isNew: true,
                    async save() {
                        if (test.commentFail) {
                            throw test.commentFail;
                        }
                        test.comments.push([model, attrs.relatedId, attrs.comment]);
                        return this;
                    },
                    unloadRecord() {}
                };
            }
        });
        this.issue = makeIssue();
        this.statuses = [{ id: 's1', name: 'new' }, { id: 's2', name: 'in_progress' }];
        this.members = [{ id: '7', name: 'Ana' }, { id: '8', name: 'Bilal' }];
        this.milestones = [{ id: 'm1', name: 'Sprint 1' }, { id: 'm2', name: 'Sprint 2' }];
        this.closed = 0;
        this.saved = [];
        this.onClose = () => this.closed++;
        this.onSaved = (issue) => this.saved.push(issue.id);
    });

    const renderSheet = () => render(hbs`<Issue::EditSheet @issue={{this.issue}} @statuses={{this.statuses}}
        @members={{this.members}} @milestones={{this.milestones}} @onSaved={{this.onSaved}} @onClose={{this.onClose}}>
        <:extra><p data-test-extra>caller section</p></:extra>
      </Issue::EditSheet>`);

    test('shows the head, dates, duration, the fields with the current values and the extra block', async function (assert) {
        await renderSheet();
        assert.dom('.app-ui-modal__title').hasText('#5');
        assert.dom('[data-test-issue-edit-subject]').hasText('Subject 5');
        assert.dom('[data-field="issueEdit.startDate"] input').hasValue('2026-11-10');
        assert.dom('[data-test-issue-edit-duration]').hasText('4 days long');
        assert.dom('[data-field="issueEdit.assignee"]').includesText('Ana');
        assert.dom('[data-field="issueEdit.milestone"]').includesText('Sprint 1');
        assert.dom('[data-field="issueEdit.status"] .app-ui-status-label').exists();
        assert.dom('[data-field="issueEdit.comment"] textarea').exists();
        assert.dom('[data-test-extra]').hasText('caller section');
        assert.dom('[data-btn="save"]').hasText('Save');
    });

    test('Save saves every field, then posts the comment and closes', async function (assert) {
        await renderSheet();
        await click('[data-test-issue-edit-shift="1"]');
        await chooseOption('[data-field="issueEdit.status"]', 'In Progress');
        await chooseOption('[data-field="issueEdit.assignee"]', 'Bilal');
        await chooseOption('[data-field="issueEdit.milestone"]', 'Sprint 2');
        await fillIn('[data-field="issueEdit.comment"] textarea', '  Moved to next sprint  ');
        await click('[data-btn="save"]');
        assert.deepEqual(this.issue.saves, [{
            startDate: '2026-11-11', endDate: '2026-11-14', status: 'in_progress', statusId: 's2',
            assignee: '8', milestoneId: 'm2'
        }]);
        assert.deepEqual(this.comments, [['comment', '30', 'Moved to next sprint']]);
        assert.deepEqual(this.saved, ['5']);
        await waitUntil(() => this.closed === 1);
        assert.strictEqual(this.closed, 1);
    });

    test('an empty comment is not posted', async function (assert) {
        await renderSheet();
        await fillIn('[data-field="issueEdit.comment"] textarea', '   ');
        await click('[data-btn="save"]');
        assert.strictEqual(this.issue.saves.length, 1);
        assert.deepEqual(this.comments, []);
    });

    test('a refused save rolls the issue back, shows the error and stays open', async function (assert) {
        this.issue.fail = { errors: [{ detail: 'Milestone is closed' }] };
        await renderSheet();
        await click('[data-test-issue-edit-shift="7"]');
        await chooseOption('[data-field="issueEdit.status"]', 'In Progress');
        await chooseOption('[data-field="issueEdit.milestone"]', 'Sprint 2');
        await fillIn('[data-field="issueEdit.comment"] textarea', 'Not posted');
        await click('[data-btn="save"]');
        assert.dom('[data-test-issue-edit-error]').hasText('Milestone is closed');
        assert.dom('[data-test-issue-edit-sheet]').exists();
        assert.strictEqual(this.issue.startDate, '2026-11-10');
        assert.strictEqual(this.issue.status, 'new');
        assert.strictEqual(this.issue.statusId, 's1');
        assert.strictEqual(this.issue.milestoneId, 'm1');
        assert.dom('[data-field="issueEdit.startDate"] input').hasValue('2026-11-10');
        assert.dom('[data-field="issueEdit.milestone"]').includesText('Sprint 1');
        assert.deepEqual(this.comments, [], 'no comment without a saved issue');
        assert.strictEqual(this.closed, 0);
    });

    test('a refused comment shows the error and keeps it for the next Save', async function (assert) {
        this.commentFail = { errors: [{ detail: 'Comment too long' }] };
        await renderSheet();
        await fillIn('[data-field="issueEdit.comment"] textarea', 'Hello');
        await click('[data-btn="save"]');
        assert.dom('[data-test-issue-edit-error]').hasText('Comment too long');
        assert.dom('[data-field="issueEdit.comment"] textarea').hasValue('Hello');
        this.commentFail = null;
        await click('[data-btn="save"]');
        assert.deepEqual(this.comments, [['comment', '30', 'Hello']]);
        await waitUntil(() => this.closed === 1);
        assert.strictEqual(this.closed, 1);
    });

    test('a second Save while one is pending is dropped and the button is disabled', async function (assert) {
        let release;
        this.issue.gate = new Promise((resolve) => (release = resolve));
        await renderSheet();
        await click('[data-btn="save"]');
        assert.dom('[data-btn="save"]').isDisabled();
        // a click that gets through anyway (e.g. a keyboard repeat) does nothing
        document.querySelector('[data-btn="save"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        release();
        await this.issue.gate;
        await settled();
        assert.strictEqual(this.issue.saves.length, 1);
        await waitUntil(() => this.closed === 1);
        assert.strictEqual(this.closed, 1);
    });

    test('@datesOnly hides the new fields and @onSave saves instead of the sheet', async function (assert) {
        this.onSave = (issue, values) => {
            this.saved.push(values);
            return Promise.resolve();
        };
        await render(hbs`<Issue::EditSheet @issue={{this.issue}} @datesOnly={{true}} @onSave={{this.onSave}}
            @saveLabel="views.app.gantt.editSheet.save" @onClose={{this.onClose}} />`);
        assert.dom('[data-field="issueEdit.status"]').doesNotExist();
        assert.dom('[data-field="issueEdit.comment"]').doesNotExist();
        assert.dom('[data-btn="save"]').hasText('Save dates');
        await click('[data-test-issue-edit-shift="-1"]');
        await click('[data-btn="save"]');
        assert.deepEqual(this.saved, [{ startDate: '2026-11-09', endDate: '2026-11-12' }]);
        assert.strictEqual(this.issue.saves.length, 0);
    });
});
