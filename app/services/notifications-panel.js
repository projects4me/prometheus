/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';

/**
 * Whether the notifications panel (AppLayouts::NotificationsSidebar) is open. The header bell and the phone tab bar
 * toggle it; the tab bar closes it when it opens another overlay, so only one is open at a time.
 *
 * @class NotificationsPanelService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class NotificationsPanelService extends Service {
    /**
     * Whether the panel is open
     *
     * @property isOpen
     * @type Boolean
     * @public
     */
    @tracked isOpen = false;

    /**
     * Open the panel when it is closed, close it when it is open
     *
     * @method toggle
     * @public
     */
    toggle = () => {
        this.isOpen = !this.isOpen;
    };

    /**
     * Close the panel
     *
     * @method close
     * @public
     */
    close = () => {
        if (this.isOpen) {
            this.isOpen = false;
        }
    };
}
