/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | message-box', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders component', async function (assert) {
        let save = () => true;
        this.set('save', save);

        await render(hbs`
        <ConversationUi::MessageBox
            @save={{this.save}}
        />
    `);

        assert.dom('div.tui-editor-contents.tui-editor-contents-placeholder').hasAttribute('contenteditable', 'true', 'toast ui editor exists')
        assert.dom('button.app-ui-button--primary').hasText('Post', 'post button exists');
    });

    test('compact puts an icon-only Post inside the editor box and posts', async function (assert) {
        let calls = [];
        this.set('save', (entity, content) => calls.push({ entity, content }));

        await render(hbs`<ConversationUi::MessageBox @compact={{true}} @entity="room-1" @save={{this.save}} />`);

        assert.dom('.app-ui-editor--compact').exists();
        assert.dom('.conversation-ui-message-box__actions').doesNotExist('no separate actions row');
        assert.dom('[data-app-ui-editor-controls] [data-btn="post-comment"]').exists().hasAttribute('aria-label', 'Post').isDisabled();

        let editable = document.querySelector('.tui-editor-contents[contenteditable="true"]');
        editable.focus();
        document.execCommand('insertText', false, 'Hi there');
        await new Promise(resolve => setTimeout(resolve, 400));
        await settled();
        await click('[data-btn="post-comment"]');

        assert.strictEqual(calls.length, 1);
        assert.strictEqual(calls[0].entity, 'room-1');
        assert.ok(calls[0].content.includes('Hi there'));
    });
});
