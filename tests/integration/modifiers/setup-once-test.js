/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { tracked } from '@glimmer/tracking';

class State {
    @tracked count = 0;
    @tracked shown = true;
}

module('Integration | Modifier | setup-once', function (hooks) {
    setupRenderingTest(hooks);

    test('runs setup once, even when tracked state it read changes, and tears down on removal', async function (assert) {
        let state = new State();
        let calls = [];
        this.state = state;
        this.setup = (element) => {
            calls.push(`setup:${element.tagName}:${state.count}`);
            return () => calls.push('teardown');
        };
        await render(hbs`{{#if this.state.shown}}<div {{setup-once this.setup}}></div>{{/if}}`);
        assert.deepEqual(calls, ['setup:DIV:0'], 'setup ran once on insert');

        state.count = 1;
        await settled();
        assert.deepEqual(calls, ['setup:DIV:0'], 'a change to state setup read does not run it again');

        state.shown = false;
        await settled();
        assert.deepEqual(calls, ['setup:DIV:0', 'teardown'], 'teardown ran when the element left');
    });

    test('a setup that returns nothing leaves no broken teardown', async function (assert) {
        this.shown = true;
        this.setup = () => undefined;
        await render(hbs`{{#if this.shown}}<span {{setup-once this.setup}}></span>{{/if}}`);
        this.set('shown', false);
        await settled();
        assert.dom('span').doesNotExist('removing the element after a setup without teardown does not throw');
    });
});
