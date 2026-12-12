/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Service | bottom-action-bar', function (hooks) {
    setupTest(hooks);

    test('it is shown while any bar is claimed', function (assert) {
        const service = this.owner.lookup('service:bottom-action-bar');
        assert.false(service.isShown);

        service.claim();
        service.claim();
        service.release();
        assert.true(service.isShown, 'one of two bars is still on the page');

        service.release();
        assert.false(service.isShown);
    });

    test('an unmatched release does not go below zero', function (assert) {
        const service = this.owner.lookup('service:bottom-action-bar');
        service.release();
        service.claim();
        assert.true(service.isShown, 'the next claim still shows');
    });
});
