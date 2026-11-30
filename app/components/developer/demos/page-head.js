/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * The long title of the demo: it wraps anywhere and never cuts off.
 *
 * @property LONG_TITLE
 * @type String
 * @final
 * @private
 */
const LONG_TITLE = 'Migrate the reporting pipeline to the new warehouse and retire the nightly export job before the quarter closes';

/**
 * The AppUi::PageHead demo of the Component Library: a short or long title, the meta line, the actions and the
 * phone back button.
 *
 * @class DeveloperDemosPageHeadComponent
 * @namespace Prometheus.Components.Developer.Demos
 * @extends Glimmer.Component
 */
export default class DeveloperDemosPageHeadComponent extends Component {
    @tracked longTitle = false;
    @tracked withMeta = true;
    @tracked withActions = true;
    @tracked withBack = true;

    /**
     * The title the demo shows.
     *
     * @property title
     * @type String
     */
    get title() {
        return this.longTitle ? LONG_TITLE : 'Issues';
    }

    /**
     * The click handler of the demo's buttons, which only show how they look.
     *
     * @method noop
     */
    @action
    noop() {}

    /**
     * @method toggle
     * @param {String} key
     */
    @action
    toggle(key) {
        this[key] = !this[key];
    }

    /**
     * @method reset
     */
    @action
    reset() {
        this.longTitle = false;
        this.withMeta = true;
        this.withActions = true;
        this.withBack = true;
    }
}
