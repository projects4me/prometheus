/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { settled } from '@ember/test-helpers';
import { isDestroying, isDestroyed } from '@ember/destroyable';

/**
 * Stops the doc-assist polling before the app is torn down. A test that ends while a Clio request is still open
 * would otherwise keep polling on a timer the test does not wait for, and a poll running during teardown reaches
 * the store after it was destroyed: a global failure that stops the whole run.
 *
 * Register it after `setupApplicationTest`/`setupTest`: QUnit runs `afterEach` hooks in reverse order, so this one
 * runs before the owner is destroyed.
 *
 * @method stopDocAssist
 * @param {NestedHooks} hooks
 */
export default function stopDocAssist(hooks) {
  hooks.afterEach(async function () {
    let owner = this.owner;
    if (!owner || isDestroying(owner) || isDestroyed(owner)) {
      return;
    }
    owner.lookup('service:doc-assist').unwatch();
    // a poll already in flight finishes while the store is still alive (ember-data requests are test waiters)
    await settled();
  });
}
