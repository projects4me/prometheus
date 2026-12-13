import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import CurrentUserStub from '../../stub-services/current-user-stub';

module('Integration | Component | conversation/thread-box', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:current-user', CurrentUserStub);
    });

    test('the starter name is a router link', async function (assert) {
        this.owner.setupRouter();
        this.set('entity', { id: 1, createdBy: { id: 5, name: 'Ada' }, dateCreated: '2026-01-01T00:00:00Z' });
        await render(hbs`<Conversation::ThreadBox @entity={{this.entity}} />`);
        assert.dom('[data-thread-started] a').hasAttribute('href', '/app/user/5');
        assert.dom('[data-thread-started] a').hasClass('ember-view');
        assert.dom('[data-thread-started]').includesText('Ada ·');
        assert.ok(/· \S/.test(this.element.querySelector('[data-thread-started]').textContent), 'a space follows the separator');
    });

    test('a thread without a creator renders without a link', async function (assert) {
        this.owner.setupRouter();
        this.set('entity', { id: 1, createdBy: null, dateCreated: '2026-01-01T00:00:00Z' });
        await render(hbs`<Conversation::ThreadBox @entity={{this.entity}} />`);
        assert.dom('[data-thread-started]').exists();
        assert.dom('[data-thread-started] a').doesNotExist();
    });
});
