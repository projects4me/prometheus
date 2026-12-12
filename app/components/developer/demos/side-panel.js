/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * Component Library demo of AppUi::SidePanel: a panel over a stand-in page, with pinned and the phone peek bar as
 * controls. Close and pin go to the event log.
 *
 * @class DeveloperDemosSidePanel
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class DeveloperDemosSidePanelComponent extends Component {
    @tracked pinned = false;
    @tracked peek = true;
    @tracked open = true;

    /**
     * @method togglePinned
     * @private
     */
    @action
    togglePinned() {
        this.pinned = !this.pinned;
    }

    /**
     * @method togglePeek
     * @private
     */
    @action
    togglePeek() {
        this.peek = !this.peek;
    }

    /**
     * @method pinChanged
     * @param {Object} log
     * @param {Boolean} pinned
     * @private
     */
    @action
    pinChanged(log, pinned) {
        log.log('pinChange', String(pinned));
        this.pinned = pinned;
    }

    /**
     * @method closed
     * @param {Object} log
     * @private
     */
    @action
    closed(log) {
        log.log('close');
        this.open = false;
    }

    /**
     * @method reopen
     * @private
     */
    @action
    reopen() {
        this.open = true;
    }

    /**
     * @method reset
     * @private
     */
    @action
    reset() {
        this.pinned = false;
        this.peek = true;
        this.open = true;
    }
}
