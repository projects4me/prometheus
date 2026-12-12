/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../stub-services/acl-stub';
import CurrentUserStub from '../../stub-services/current-user-stub';

module('Integration | Component | idea/conversation-box', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:currentUser', CurrentUserStub);
        this.set('idea', { title: 'An idea', status: 'new' });
        this.set('messages', []);
        this.set('noop', () => {});
    });

    test('the archive modal closes after confirming', async function (assert) {
        let toggled = 0;
        this.set('onToggleArchive', () => { toggled++; });
        await render(hbs`<Idea::ConversationBox @idea={{this.idea}} @messages={{this.messages}}
            @onToggleArchive={{this.onToggleArchive}} @onRefresh={{this.noop}} @onSend={{this.noop}} @onRename={{this.noop}} />`);

        await click('[data-idea-archive]');
        assert.dom('[data-idea-archive-confirm]').exists();

        await click('dialog.app-ui-modal [data-btn="save"]');
        await waitUntil(() => !document.querySelector('[data-idea-archive-confirm]'), { timeout: 2000 });

        assert.strictEqual(toggled, 1);
        assert.dom('dialog.app-ui-modal').doesNotExist('the modal is removed');
    });

    test('a working message only shows while it is the last message', async function (assert) {
        this.set('messages', [
            { id: '0', kind: 'system', body: 'Agent Nestor is working on it.', createdUserName: 'Agent Nestor', dateCreated: '2026-01-01 09:00:00' },
            { id: '1', kind: 'working', body: 'Agent Nestor is working on it.', createdUserName: 'Agent Nestor', dateCreated: '2026-01-01 10:00:00' },
            { id: '2', kind: 'assistant', body: 'Done', createdUserName: 'Agent Nestor', dateCreated: '2026-01-01 10:01:00' },
            { id: '3', kind: 'working', body: 'Agent Nestor is working on it.', createdUserName: 'Agent Nestor', dateCreated: '2026-01-01 10:02:00' }
        ]);
        await render(hbs`<Idea::ConversationBox @idea={{this.idea}} @messages={{this.messages}}
            @onToggleArchive={{this.noop}} @onRefresh={{this.noop}} @onSend={{this.noop}} @onRename={{this.noop}} />`);

        assert.dom('[data-idea-working]').exists({ count: 1 });
        assert.dom('[data-idea-message="3"]').exists();
        assert.dom('[data-idea-message="1"]').doesNotExist();
        assert.dom('[data-idea-message="0"]').doesNotExist('a legacy working message is hidden too');

        this.set('messages', [...this.messages, { id: '4', kind: 'assistant', body: 'Reply', createdUserName: 'Agent Nestor', dateCreated: '2026-01-01 10:03:00' }]);
        await settled();
        assert.dom('[data-idea-working]').doesNotExist();
    });
});

module('Integration | Component | idea/conversation-box | phone composer', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:currentUser', CurrentUserStub);
        this.set('idea', { title: 'An idea', status: 'new' });
        this.set('messages', []);
        this.set('noop', () => {});
    });

    test('with the phone tab bar the sticky composer rests on the bottom edge of its scroll container', async function (assert) {
        await render(hbs`
            <nav class="app-layouts-phone-tab-bar" hidden></nav>
            <div class="idea-page" data-test-scroller>
                <div data-test-tall>
                    <Idea::ConversationBox @idea={{this.idea}} @messages={{this.messages}}
                        @onRefresh={{this.noop}} @onSend={{this.noop}} @onRename={{this.noop}} />
                </div>
            </div>`);
        const scroller = document.querySelector('[data-test-scroller]');
        Object.assign(scroller.style, { height: '700px', overflow: 'auto', display: 'block', padding: '0' });
        document.querySelector('[data-test-tall]').style.height = '2000px';
        Object.assign(scroller.querySelector('.idea-conversation').style, {
            minHeight: '2000px',
            display: 'flex',
            flexDirection: 'column',
        });
        scroller.querySelector('.app-ui-box__footer').style.marginTop = 'auto';
        const footer = scroller.querySelector('.app-ui-box__footer');
        assert.strictEqual(getComputedStyle(footer).position, 'sticky');
        assert.strictEqual(getComputedStyle(footer).bottom, '0px', 'no extra tab bar offset');
        scroller.scrollTop = 0;
        await settled();
        assert.ok(
            Math.abs(footer.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom) <= 1,
            'the composer bottom edge equals the container bottom edge'
        );
    });
});
