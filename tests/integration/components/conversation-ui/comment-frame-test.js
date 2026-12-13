import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | conversation-ui/comment-frame', function (hooks) {
    setupRenderingTest(hooks);

    test('the author name is a router link', async function (assert) {
        this.owner.setupRouter();
        await render(hbs`<ConversationUi::CommentFrame @commentId="1" @userId="5" @userName="Ada" />`);
        assert.dom('a.conversation-ui-comment-frame__name').hasAttribute('href', '/app/user/5');
        assert.dom('a.conversation-ui-comment-frame__name').hasClass('ember-view');
    });
});
