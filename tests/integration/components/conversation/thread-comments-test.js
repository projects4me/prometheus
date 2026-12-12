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
});
