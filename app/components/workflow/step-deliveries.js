/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';

/**
 * The deliveries a step made to external systems: operation, outcome, HTTP status, duration and the remote
 * request id. Loaded on render, so the caller renders it only for users who may read deliveries.
 *
 * @class WorkflowStepDeliveriesComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @param {String} stepId the id of the run step
 */
export default class WorkflowStepDeliveriesComponent extends Component {
    /**
     * @property store
     * @type Ember.Service
     * @public
     */
    @service store;

    @service intl;

    /**
     * @property columns
     * @type Array
     */
    get columns() {
        return ['operation', 'outcome', 'httpStatus', 'durationMs', 'remoteRequestId'].map(key => ({
            key,
            label: this.intl.t(`views.app.workflow.runs.deliveries.${key}`)
        }));
    }

    /**
     * @property deliveries
     * @type Array
     */
    @tracked deliveries = [];

    /**
     * @property isLoading
     * @type Boolean
     */
    @tracked isLoading = true;

    /**
     * @property failed
     * @type Boolean
     */
    @tracked failed = false;

    /**
     * The latest load wins: older results are ignored
     *
     * @property requests
     * @type Number
     * @private
     */
    requests = 0;

    constructor() {
        super(...arguments);
        this.load();
    }

    /**
     * Loads the step's deliveries, newest first
     *
     * @method load
     * @public
     */
    @action async load() {
        let request = ++this.requests;
        this.isLoading = true;
        this.failed = false;
        try {
            let rows = await this.store.query('integrationdelivery', {
                query: `(Integrationdelivery.stepId : ${this.args.stepId})`,
                sort: 'Integrationdelivery.createdAt',
                order: 'DESC',
                limit: -1
            });
            if (this.isDestroying || this.isDestroyed || request !== this.requests) {
                return;
            }
            this.deliveries = rows.slice();
        } catch {
            if (this.isDestroying || this.isDestroyed || request !== this.requests) {
                return;
            }
            this.failed = true;
        }
        this.isLoading = false;
    }
}
