/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';

/**
 * Counts the page action bars that are fixed to the bottom of the screen on phones (a form's Cancel / Save row). The
 * phone tab bar hides while one is on the page, so the two never stack. A bar registers itself through the
 * `{{bottom-action-bar}}` modifier: on insert it claims, on destroy it releases, so the tab bar never reads the DOM.
 *
 * @class BottomActionBarService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class BottomActionBarService extends Service {
    /**
     * How many bottom action bars are on the page now
     *
     * @property count
     * @type Number
     * @private
     */
    @tracked count = 0;

    /**
     * Whether any bottom action bar is on the page
     *
     * @property isShown
     * @type Boolean
     * @public
     */
    get isShown() {
        return this.count > 0;
    }

    /**
     * Record a bar that was put on the page
     *
     * @method claim
     * @public
     */
    claim() {
        this.count++;
    }

    /**
     * Record a bar that left the page
     *
     * @method release
     * @public
     */
    release() {
        this.count = Math.max(0, this.count - 1);
    }
}
