/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Modifier from 'ember-modifier';
import { service } from '@ember/service';
import { registerDestructor } from '@ember/destroyable';

/**
 * Marks the element as a page action bar fixed to the bottom of the screen on phones: while it is on the page the
 * phone tab bar hides (services/bottom-action-bar.js). The count changes after the render (the tab bar has already
 * read it in the same render), in a microtask, so the tab bar updates in the next render pass.
 *
 * @class BottomActionBarModifier
 * @namespace Prometheus.Modifiers
 * @example
 * <div class="user-create__actions" {{bottom-action-bar}}>…</div>
 */
export default class BottomActionBarModifier extends Modifier {
    /**
     * @property bottomActionBar
     * @type BottomActionBarService
     * @private
     */
    @service bottomActionBar;

    /**
     * Whether this bar has claimed its place yet
     *
     * @property claimed
     * @type Boolean
     * @private
     */
    claimed = false;

    modify() {
        if (this.claimed) {
            return;
        }
        this.claimed = true;
        let bar = this.bottomActionBar;
        queueMicrotask(() => bar.isDestroying || bar.isDestroyed || bar.claim());
        registerDestructor(this, () => queueMicrotask(() => bar.isDestroying || bar.isDestroyed || bar.release()));
    }
}
