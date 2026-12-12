import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | conversation/thread-comments', function (hooks) {
	setupRenderingTest(hooks);

	test('the reply box carries the sticky composer class', async function (assert) {
		this.set('noop', () => {});
		this.set('none', []);
		await render(hbs`<Conversation::ThreadComments @roomId="1" @comments={{this.none}} @onReply={{this.noop}} @membersList={{this.none}} @search={{this.noop}} />`);
		assert.dom('[data-thread-reply]').hasClass('thread-box__composer');
		assert.dom('[data-thread-reply]').hasStyle({ position: 'sticky' });
	});

	test('@compact gives the phone reply box without an avatar and the Post inside the editor', async function (assert) {
		this.set('noop', () => {});
		this.set('none', []);
		await render(hbs`<Conversation::ThreadComments @roomId="1" @compact={{true}} @comments={{this.none}} @onReply={{this.noop}} @membersList={{this.none}} @search={{this.noop}} />`);
		assert.dom('[data-thread-reply] .app-ui-editor--compact').exists();
		assert.dom('[data-thread-reply] [data-test-avatar]').doesNotExist();
	});

	test('without @compact the reply box is unchanged', async function (assert) {
		this.set('noop', () => {});
		this.set('none', []);
		await render(hbs`<Conversation::ThreadComments @roomId="1" @comments={{this.none}} @onReply={{this.noop}} @membersList={{this.none}} @search={{this.noop}} />`);
		assert.dom('[data-thread-reply] .app-ui-editor--compact').doesNotExist();
		assert.dom('[data-thread-reply] .conversation-ui-message-box__actions').exists();
	});
});
