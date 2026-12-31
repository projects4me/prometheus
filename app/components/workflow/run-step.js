/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';

/**
 * One step of a run. Selecting the step opens its detail: inputs and outputs as key–value trees, the error
 * class, the attempts and, for users who may read them, the deliveries the step made. A failed step opens by
 * default.
 *
 * @class WorkflowRunStepComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @param {Object} step the normalized step
 * @param {Object} children the child runs of the step
 * @param {Function} onOpenRun called with a child run
 */
export default class WorkflowRunStepComponent extends Component {
    /**
     * @property acl
     * @type Ember.Service
     * @public
     */
    @service acl;

    /**
     * @property intl
     * @type Ember.Service
     * @public
     */
    @service intl;

    /**
     * What a switch or filter step compared, from the outputs Gaia records: the groups of conditions (one per
     * switch case, one for a filter) with field, operator, expected and actual and whether each held, and the
     * result (the case taken, or passed/stopped). Null for other kinds and for runs recorded before Gaia kept it.
     *
     * @property comparison
     * @type Object
     */
    get comparison() {
        let { kind, outputs } = this.args.step ?? {};
        if (!outputs || typeof outputs !== 'object') {
            return null;
        }
        if (kind === 'switch' && Array.isArray(outputs.cases)) {
            return {
                groups: outputs.cases.map(entry => ({
                    title: entry.label || entry.port,
                    matched: Boolean(entry.matched),
                    conditions: this._conditions(entry.conditions)
                })),
                port: outputs.port ?? null
            };
        }
        if (kind === 'filter' && Array.isArray(outputs.conditions)) {
            return {
                groups: [{ title: '', conditions: this._conditions(outputs.conditions) }],
                passed: outputs.passed === true,
                hasResult: typeof outputs.passed === 'boolean',
                port: outputs.port ?? null,
                isFilter: true
            };
        }
        return null;
    }

    /**
     * @method _conditions
     * @param {Array} list
     * @return {Array} rows of { field, operator, expected, actual, held }
     * @private
     */
    _conditions(list) {
        return (Array.isArray(list) ? list : []).map(entry => {
            let key = `views.app.workflow.operators.${entry.operator}`;
            return {
                field: entry.field,
                operator: this.intl.exists(key) ? this.intl.t(key) : entry.operator,
                expected: this._text(entry.expected),
                actual: this._text(entry.actual),
                held: Boolean(entry.held)
            };
        });
    }

    /**
     * @method _text
     * @param {*} value
     * @return {String}
     * @private
     */
    _text(value) {
        if (value === null || value === undefined) {
            return '—';
        }
        return typeof value === 'object' ? JSON.stringify(value) : String(value);
    }

    /**
     * What a connector action step called, as `connection · operation`: the operation the step recorded when it
     * called, the connection when the step's inputs name it
     *
     * @property connectorLabel
     * @type String
     */
    get connectorLabel() {
        let { kind, inputs, outputs } = this.args.step ?? {};
        if (kind !== 'connector_action') {
            return '';
        }
        return [inputs?.connection, outputs?.connector?.operation ?? inputs?.operation].filter(Boolean).join(' · ');
    }

    /**
     * Whether the user picked the open state; null follows the default (open for a failed step)
     *
     * @property picked
     * @type Boolean
     */
    @tracked picked = null;

    /**
     * @property isOpen
     * @type Boolean
     */
    get isOpen() {
        return this.picked ?? this.args.step?.status === 'failed';
    }

    /**
     * Deliveries are for users who may read them (Gaia grants it to workspace admins); a step that was never
     * stored has no id to ask for
     *
     * @property canReadDeliveries
     * @type Boolean
     */
    get canReadDeliveries() {
        return Boolean(this.args.step?.id) && this.acl.checkAccess('integrationdelivery.read');
    }

    /**
     * Opens or closes the detail
     *
     * @method toggle
     * @public
     */
    @action toggle() {
        this.picked = !this.isOpen;
    }
}
