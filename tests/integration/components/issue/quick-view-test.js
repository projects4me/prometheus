/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import Service from '@ember/service';
import EmberObject from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { render, click, triggerKeyEvent, settled, focus } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { chooseOption } from 'prometheus/tests/helpers/select';
import CurrentUserStub from '../../stub-services/current-user-stub';

class ViewportStub extends Service {
    @tracked isPhone = false;
    @tracked isTablet = false;
}

class AclStub extends Service {
    allowed = true;
    checkAccess() {
        return this.allowed;
    }
}

class ToastsStub extends Service {
    shown = [];
    show(options) {
        this.shown.push(options);
        return { update() {} };
    }
}

class StoreStub extends Service {
    issue = null;
    fail = false;
    comments = [];
    queries = [];
    peekAll() {
        return [];
    }
    async query(model, options) {
        this.queries.push({ model, options });
        if (model === 'issue') {
            if (this.fail) {
                throw new Error('offline');
            }
            return this.issue ? [this.issue] : [];
        }
        if (model === 'project') {
            return [{ issuestatuses: [{ id: 's1', name: 'new' }, { id: 's2', name: 'in_progress' }] }];
        }
        if (model === 'comment') {
            if (options.limit === -1) {
                if (this.failAll) {
                    throw new Error('offline');
                }
                return this.allComments ?? this.comments;
            }
            return this.comments;
        }
        return [];
    }
}

class RelationsStub extends Service {
    groups = {};
    async load() {
        return this.groups;
    }
}

class FakeIssue extends EmberObject {
    saves = 0;
    failNext = false;
    async save() {
        this.saves++;
        if (this.failNext) {
            this.failNext = false;
            throw new Error('rejected');
        }
        return this;
    }
}

const makeIssue = (props = {}) => FakeIssue.create({
    id: '7', issueNumber: '7', projectShortcode: 'aprom', projectId: '1', subject: 'Fix the login page',
    status: 'new', statusId: 's1', priority: 'high', startDate: '2026-11-10', endDate: '2026-11-20',
    description: 'Steps to reproduce', ...props
});

module('Integration | Component | issue/quick-view', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        window.localStorage.removeItem('issue-quick-view-pinned');
        this.owner.register('service:viewport', ViewportStub);
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:toasts', ToastsStub);
        this.owner.register('service:store', StoreStub);
        this.owner.register('service:issue-relations', RelationsStub);
        this.owner.register('service:current-user', CurrentUserStub);
        this.store = this.owner.lookup('service:store');
        this.toasts = this.owner.lookup('service:toasts');
        this.relations = this.owner.lookup('service:issue-relations');
        this.issue = makeIssue();
        this.closed = 0;
        this.navigated = [];
        this.changes = [];
        this.onClose = () => this.closed++;
        this.onNavigate = (id) => this.navigated.push(id);
        this.onFieldChange = (field, value) => this.changes.push([field, value]);
    });

    hooks.afterEach(function () {
        window.localStorage.removeItem('issue-quick-view-pinned');
    });

    const renderIssue = () => render(hbs`<Issue::QuickView @issue={{this.issue}} @order={{this.order}}
        @onClose={{this.onClose}} @onNavigate={{this.onNavigate}} @onFieldChange={{this.onFieldChange}} />`);

    test('it shows the header, subject, summary, fields and footer of the issue', async function (assert) {
        await renderIssue();
        assert.dom('[data-test-issue-quick-view]').hasAttribute('data-test-issue-quick-view', 'floating');
        assert.dom('[data-test-issue-quick-view-key]').hasText('APROM-7');
        assert.dom('[data-test-issue-quick-view-subject] h3').hasText('Fix the login page');
        assert.dom('[data-test-issue-quick-view-field="milestone"]').includesText('—', 'an empty field shows a dash');
        assert.dom('[data-test-issue-quick-view-field="estimate"]').includesText('—');
        assert.dom('[data-test-issue-quick-view-open-full]').hasText('Open full issue');
        assert.dom('[data-test-issue-quick-view-read-only]').doesNotExist();
        assert.dom('[data-test-issue-quick-view-key]').isFocused('focus moves into the panel');
    });

    test('@issueId loads the issue with its belongsTo rels only, then its comments with their own query', async function (assert) {
        this.store.issue = makeIssue({ conversationRoomId: '30' });
        this.store.comments = [{ id: 'c1', comment: 'Looks good', createdUser: '1', createdUserName: 'Ana' }];
        await render(hbs`<Issue::QuickView @issueId="7" @onClose={{this.onClose}} />`);
        let issueQuery = this.store.queries.find((entry) => entry.model === 'issue');
        assert.notOk(/comments|spent|estimated|activities/.test(issueQuery.options.rels), 'no hasMany through rels');
        let commentQuery = this.store.queries.find((entry) => entry.model === 'comment');
        assert.strictEqual(commentQuery.options.limit, 3);
        assert.strictEqual(commentQuery.options.order, 'DESC');
        assert.dom('[data-test-issue-quick-view-key]').hasText('APROM-7');
        assert.dom('[data-test-issue-quick-view-comments]').includesText('Looks good');
    });

    test('an issue that is not found shows the deleted state with Close', async function (assert) {
        await render(hbs`<Issue::QuickView @issueId="99" @onClose={{this.onClose}} />`);
        assert.dom('[data-test-issue-quick-view-deleted]').exists();
        await click('[data-test-issue-quick-view-deleted] button');
        assert.strictEqual(this.closed, 1);
    });

    test('a failed load shows the error state, and Try again loads again', async function (assert) {
        this.store.fail = true;
        this.store.issue = makeIssue();
        await render(hbs`<Issue::QuickView @issueId="7" @onClose={{this.onClose}} />`);
        assert.dom('[data-test-issue-quick-view-error]').exists();
        this.store.fail = false;
        await click('[data-test-issue-quick-view-error] button');
        assert.dom('[data-test-issue-quick-view-error]').doesNotExist();
        assert.dom('[data-test-issue-quick-view-key]').hasText('APROM-7');
    });

    test('without update permission it is read only: an info callout and fields shown as values', async function (assert) {
        this.owner.lookup('service:acl').allowed = false;
        await renderIssue();
        assert.dom('[data-test-issue-quick-view-read-only]').exists();
        assert.dom('[data-test-issue-quick-view-field="priority"] [role="button"]').doesNotExist();
        assert.dom('[data-test-issue-quick-view-comments] .conversation-ui-comment-composer').doesNotExist();
    });

    test('changing a field saves it at once, with an Undo toast that puts it back', async function (assert) {
        await renderIssue();
        await click('[data-test-issue-quick-view-field="priority"] [role="button"]');
        await chooseOption('[data-test-issue-quick-view-field="priority"]', 'Low');
        assert.strictEqual(this.issue.priority, 'low');
        assert.strictEqual(this.issue.saves, 1);
        assert.deepEqual(this.changes, [['priority', 'low']]);
        let toast = this.toasts.shown[0];
        assert.strictEqual(toast.actionLabel, 'Undo');
        await toast.onAction();
        assert.strictEqual(this.issue.priority, 'high', 'Undo restores the value');
        assert.strictEqual(this.issue.saves, 2);
    });

    test('a field left open does not carry its draft to the next issue', async function (assert) {
        await renderIssue();
        await click('[data-test-issue-quick-view-subject] [role="button"]');
        assert.dom('[data-test-issue-quick-view-subject] input').exists('the subject is being edited');
        this.set('issue', makeIssue({ id: '9', issueNumber: '9', subject: 'Another issue' }));
        await settled();
        assert.dom('[data-test-issue-quick-view-subject] input').doesNotExist('the next issue opens with its fields closed');
        assert.dom('[data-test-issue-quick-view-subject]').includesText('Another issue');
    });

    test('Undo works once, and not after the field was changed again', async function (assert) {
        await renderIssue();
        await click('[data-test-issue-quick-view-field="priority"] [role="button"]');
        await chooseOption('[data-test-issue-quick-view-field="priority"]', 'Low');
        let toast = this.toasts.shown[0];
        this.issue.set('priority', 'medium');
        await toast.onAction();
        await settled();
        assert.strictEqual(this.issue.priority, 'medium', 'a newer value is not overwritten');
        assert.strictEqual(this.issue.saves, 1);
    });

    test('changing the status sets its name and id', async function (assert) {
        await renderIssue();
        await click('[data-test-issue-quick-view-field="status"] [role="button"]');
        await chooseOption('[data-test-issue-quick-view-field="status"]', 'In Progress');
        assert.strictEqual(this.issue.status, 'in_progress');
        assert.strictEqual(this.issue.statusId, 's2');
    });

    test('a failed save reverts the field and shows the error on it', async function (assert) {
        this.issue.failNext = true;
        await renderIssue();
        await click('[data-test-issue-quick-view-field="priority"] [role="button"]');
        await chooseOption('[data-test-issue-quick-view-field="priority"]', 'Low');
        assert.strictEqual(this.issue.priority, 'high', 'the value is reverted');
        assert.dom('[data-test-issue-quick-view-field="priority"]').includesText('could not be saved');
        assert.strictEqual(this.toasts.shown.length, 0);
    });

    test('Esc closes; arrow keys walk the order outside fields and stop at the ends', async function (assert) {
        this.order = ['5', '7', '9'];
        await renderIssue();
        await triggerKeyEvent('[data-test-issue-quick-view-key]', 'keydown', 'ArrowDown');
        await triggerKeyEvent('[data-test-issue-quick-view-key]', 'keydown', 'ArrowUp');
        assert.deepEqual(this.navigated, ['9', '5']);
        this.set('order', ['5', '7']);
        assert.dom('[data-test-issue-quick-view-next]').isDisabled('the last issue has no next');
        this.set('order', ['5']);
        assert.dom('[data-test-issue-quick-view-previous]').isDisabled('an issue that left the order disables the arrows');
        assert.dom('[data-test-issue-quick-view-next]').isDisabled();
        await triggerKeyEvent('[data-test-issue-quick-view-key]', 'keydown', 'Escape');
        assert.strictEqual(this.closed, 1);
    });

    test('there is no back bar without @backLabel and @onBack', async function (assert) {
        await renderIssue();
        assert.dom('[data-test-issue-quick-view-back]').doesNotExist();
        this.backed = 0;
        this.onBack = () => this.backed++;
        await render(hbs`<Issue::QuickView @issue={{this.issue}} @onBack={{this.onBack}} @onClose={{this.onClose}} />`);
        assert.dom('[data-test-issue-quick-view-back]').doesNotExist('a label is needed too');
        await render(hbs`<Issue::QuickView @issue={{this.issue}} @backLabel="Thu 17 December · 102 issues" @onClose={{this.onClose}} />`);
        assert.dom('[data-test-issue-quick-view-back]').doesNotExist('a handler is needed too');
    });

    test('the back bar calls @onBack on click; Esc and × still close the panel', async function (assert) {
        this.backed = 0;
        this.onBack = () => this.backed++;
        await render(hbs`<Issue::QuickView @issue={{this.issue}} @backLabel="Thu 17 December · 102 issues"
            @onBack={{this.onBack}} @onClose={{this.onClose}} />`);
        assert.dom('[data-test-issue-quick-view-back]').includesText('Thu 17 December · 102 issues');
        await click('[data-test-issue-quick-view-back]');
        assert.strictEqual(this.backed, 1);
        await click('[data-test-issue-quick-view-close]');
        assert.strictEqual(this.closed, 1, '× closes');
        await triggerKeyEvent('[data-test-issue-quick-view-key]', 'keydown', 'Escape');
        assert.strictEqual(this.closed, 2, 'Esc closes');
        assert.strictEqual(this.backed, 1, 'back was never replaced by close');
    });

    test('direct links (depth 1) are listed, deeper ones are not', async function (assert) {
        let direct = makeIssue({ id: '3', issueNumber: '3', subject: 'Direct' });
        let deep = makeIssue({ id: '4', issueNumber: '4', subject: 'Deep' });
        this.relations.groups = { relates: [{ issue: direct, depth: 1 }, { issue: deep, depth: 2 }] };
        await renderIssue();
        assert.dom('[data-test-issue-quick-view-link]').exists({ count: 1 });
        assert.dom('[data-test-issue-quick-view-link="3"]').exists();
    });

    test('All loads every comment into the panel and the button goes away', async function (assert) {
        this.issue = makeIssue({ conversationRoomId: '30' });
        let make = (id) => ({ id, comment: `Comment ${id}`, createdUser: '1', createdUserName: 'Ana' });
        this.store.comments = Object.assign([make('c1'), make('c2'), make('c3')], { meta: { total: 5 } });
        this.store.allComments = Object.assign([make('c1'), make('c2'), make('c3'), make('c4'), make('c5')], { meta: { total: 5 } });
        await renderIssue();
        assert.dom('[data-test-issue-quick-view-all-comments]').exists();
        await click('[data-test-issue-quick-view-all-comments]');
        let query = this.store.queries.filter((entry) => entry.model === 'comment').pop();
        assert.strictEqual(query.options.limit, -1);
        assert.dom('[data-test-issue-quick-view-comments]').includesText('Comment c5');
        assert.dom('[data-test-issue-quick-view-all-comments]').doesNotExist('nothing left to load');
    });

    test('a failed All shows a toast and leaves the button to try again', async function (assert) {
        this.issue = makeIssue({ conversationRoomId: '30' });
        this.store.comments = Object.assign([{ id: 'c1', comment: 'One', createdUser: '1', createdUserName: 'Ana' }], { meta: { total: 4 } });
        this.store.failAll = true;
        await renderIssue();
        await click('[data-test-issue-quick-view-all-comments]');
        assert.strictEqual(this.toasts.shown.length, 1);
        assert.dom('[data-test-issue-quick-view-all-comments]').exists().isNotDisabled();
    });

    test('links list relation, number and status; a schedule conflict shows a chip and a callout', async function (assert) {
        let blocker = makeIssue({ id: '3', issueNumber: '3', subject: 'Set up the API', status: 'in_progress', endDate: '2026-11-15' });
        let related = makeIssue({ id: '4', issueNumber: '4', subject: 'Write docs', status: 'new' });
        this.relations.groups = { blockedBy: [{ issue: blocker }], relates: [{ issue: related }] };
        await renderIssue();
        assert.dom('[data-test-issue-quick-view-link]').exists({ count: 2 });
        assert.dom('[data-test-issue-quick-view-link="3"]').includesText('Blocked by');
        assert.dom('[data-test-issue-quick-view-link="3"] [data-test-issue-quick-view-link-conflict]').exists();
        assert.dom('[data-test-issue-quick-view-link="4"] [data-test-issue-quick-view-link-conflict]').doesNotExist();
        assert.dom('[data-test-issue-quick-view-conflict]').exists();
        await click('[data-test-issue-quick-view-link="4"] button');
        assert.deepEqual(this.navigated, ['4'], 'a link opens in the same panel');
    });

    test('pin docks it and remembers the choice; the description clamps with Show more', async function (assert) {
        await renderIssue();
        await click('[data-test-issue-quick-view-pin]');
        assert.dom('[data-test-issue-quick-view]').hasAttribute('data-test-issue-quick-view', 'pinned');
        assert.strictEqual(window.localStorage.getItem('issue-quick-view-pinned'), 'true');
        assert.dom('.issue-quick-view__description').hasClass('issue-quick-view__description--clamped');
        await click('[data-test-issue-quick-view-description-toggle]');
        assert.dom('.issue-quick-view__description').doesNotHaveClass('issue-quick-view__description--clamped');
    });

    test('closing returns focus to where it was', async function (assert) {
        this.showPanel = true;
        this.onClose = () => this.set('showPanel', false);
        await render(hbs`<button type="button" data-test-opener>open</button>
            {{#if this.showPanel}}<Issue::QuickView @issue={{this.issue}} @onClose={{this.onClose}} />{{/if}}`);
        this.set('showPanel', false);
        await focus('[data-test-opener]');
        this.set('showPanel', true);
        await settled();
        assert.dom('[data-test-issue-quick-view-key]').isFocused();
        await click('[data-test-issue-quick-view-close]');
        assert.dom('[data-test-opener]').isFocused();
    });

    test('on phones with the tab bar the peek strip ends above the bar', async function (assert) {
        const bar = document.createElement('nav');
        bar.className = 'app-layouts-phone-tab-bar';
        document.body.appendChild(bar);
        this.owner.lookup('service:viewport').isTablet = true;
        try {
            await renderIssue();
            const peek = document.querySelector('[data-test-issue-quick-view-surface]');
            assert.ok(bar.getBoundingClientRect().height > 0, 'the bar has its real height');
            assert.ok(peek.getBoundingClientRect().bottom <= bar.getBoundingClientRect().top + 0.5, 'the peek ends at or above the bar');
        } finally {
            bar.remove();
        }
    });
});
