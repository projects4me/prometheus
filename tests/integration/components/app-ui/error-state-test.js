/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/error-state', function (hooks) {
    setupRenderingTest(hooks);

    test('it shows the message and retries', async function (assert) {
        this.retry = () => assert.step('retry');
        await render(hbs`<AppUi::ErrorState @message="Could not load" @onRetry={{this.retry}} />`);

        assert.dom('[data-test-error-state-message]').hasText('Could not load');
        await click('[data-test-error-state-retry]');
        assert.verifySteps(['retry']);
    });

    test('it shows a title only when given', async function (assert) {
        await render(hbs`<AppUi::ErrorState @title="Oops" @message="Failed" />`);
        assert.dom('[data-test-error-state-title]').hasText('Oops');

        await render(hbs`<AppUi::ErrorState @message="Failed" />`);
        assert.dom('[data-test-error-state-title]').doesNotExist();
    });

    test('it has a default message and no retry without a handler', async function (assert) {
        await render(hbs`<AppUi::ErrorState />`);

        assert.dom('[data-test-error-state-message]').hasText('Something went wrong.');
        assert.dom('[data-test-error-state-retry]').doesNotExist();
    });
});
