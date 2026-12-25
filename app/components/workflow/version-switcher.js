/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';

/**
 * Picks what the editor shows: the draft, or a published version read-only. Hidden for a workflow that was
 * never published; disabled when the versions could not be loaded.
 *
 * @class VersionSwitcher
 * @namespace Prometheus.Components.Workflow
 * @extends Glimmer.Component
 */
export default class WorkflowVersionSwitcherComponent extends Component {
    /**
     * Closes the menu and tells the editor what was picked
     *
     * @method pick
     * @param {Function} close
     * @param {Number} number the version, null for the draft
     * @public
     */
    @action pick(close, number) {
        close();
        this.args.onPick?.(number);
    }

    /**
     * Closes the menu and asks the editor to open the compare dialog
     *
     * @method compare
     * @param {Function} close
     * @public
     */
    @action compare(close) {
        close();
        this.args.onCompare?.();
    }
}
