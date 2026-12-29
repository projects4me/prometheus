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
    @service acl;

    /**
     * The kinds the user may create: integration flows are for workspace admins (`workspace.update`)
     *
     * @property kindOptions
     * @type Array
     * @public
     */
    get kindOptions() {
        let kinds = this.acl.checkAccess('workspace.update') ? ['business', 'integration_flow'] : ['business'];
        return kinds.map(value => ({ value, label: this.intl.t(`views.app.workflow.workflowKinds.${value}`) }));
    }

    /**
     * @property selectedKind
     * @type Object
     * @public
     */
    get selectedKind() {
        let kind = this.args.workflow?.kind || 'business';
        return this.kindOptions.find(option => option.value === kind)
            ?? { value: kind, label: this.intl.t(`views.app.workflow.workflowKinds.${kind}`) };
    }

    /**
     * @method changeKind
     * @param {Object} option
     */
    @action
    changeKind(option) {
        if (option) {
            let changed = this.args.workflow.kind !== option.value;
            this.args.workflow.kind = option.value;
            if (changed) {
                this.args.onKindChange?.();
            }
        }
    }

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
