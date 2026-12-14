/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';

/**
 * The workflow details box: name, scope and the workflow settings (triggers from other workflows, self-trigger limit)
 *
 * @class HeaderBox
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 */
export default class WorkflowHeaderBoxComponent extends Component {

    @service intl;

    /**
     * The field error of the self-trigger limit; empty when it is a whole number of 0 or more
     *
     * @property limitMessage
     * @type String
     * @public
     */
    get limitMessage() {
        let value = this.args.workflow?.selfTriggerLimit;
        if (value === null || value === undefined || value === '') {
            return '';
        }
        let number = Number(value);
        return Number.isInteger(number) && number >= 0 ? '' : this.intl.t('views.app.workflow.editor.selfTriggerLimitInvalid');
    }

    /**
     * Sets whether other workflows may trigger this one
     *
     * @method toggleAllow
     * @param {Event} event
     */
    @action
    toggleAllow(event) {
        this.args.workflow.allowWorkflowTriggers = event.target.checked;
    }
}
