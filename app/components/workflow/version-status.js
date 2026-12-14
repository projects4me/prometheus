/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';

/**
 * The status of a workflow in the editor head: Draft, or "Version N active/disabled" with the menu that
 * disables or re-activates it, and the unpublished-changes marker.
 *
 * @class VersionStatus
 * @namespace Prometheus.Components.Workflow
 * @extends Glimmer.Component
 */
export default class WorkflowVersionStatusComponent extends Component {
    /**
     * Closes the menu and tells the editor the status to move to
     *
     * @method choose
     * @param {Function} close
     * @param {String} status
     * @public
     */
    @action choose(close, status) {
        close();
        this.args.onChange?.(status);
    }
}
