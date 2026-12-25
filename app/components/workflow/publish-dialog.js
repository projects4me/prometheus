/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroying, isDestroyed } from '@ember/destroyable';

const VERDICTS = ['fits', 'near', 'exceeds'];

/**
 * The publish dialog of the workflow editor: shows the projected load of the saved draft (Gaia's
 * capacityestimate) and publishes it. Fits publishes; near asks to Publish anyway (`confirmLoad`); exceeds
 * does not publish and shows the advice; an estimate that is unknown or could not be made allows publishing.
 *
 * @class WorkflowPublishDialog
 * @namespace Prometheus.Components
 * @extends Component
 *
 * @argument {Workflow} workflow the saved workflow
 * @argument {Function} onPublish (confirmLoad) => Promise of { refusal, done }
 * @argument {Function} onClose
 */
export default class WorkflowPublishDialogComponent extends Component {
    /**
     * @property workflowVersions
     * @type Ember.Service
     * @public
     */
    @service workflowVersions;

    /**
     * The estimate shown, null while it is read
     *
     * @property estimate
     * @type Object
     * @public
     */
    @tracked estimate = null;

    /**
     * Whether the estimate is being read
     *
     * @property loading
     * @type Boolean
     * @public
     */
    @tracked loading = true;

    constructor() {
        super(...arguments);
        this.load();
    }

    /**
     * Reads the estimate; a failed read leaves it unknown, which allows publishing (Gaia fails open too)
     *
     * @method load
     * @public
     */
    async load() {
        let estimate = null;
        try {
            estimate = await this.workflowVersions.estimate(this.args.workflow);
        } catch {
            estimate = null;
        }
        if (!isDestroying(this) && !isDestroyed(this)) {
            this.estimate = estimate;
            this.loading = false;
        }
    }

    /**
     * fits, near, exceeds or unknown (also for a verdict this editor does not know)
     *
     * @property verdict
     * @type String
     * @public
     */
    get verdict() {
        let verdict = this.estimate?.verdict;
        return VERDICTS.includes(verdict) ? verdict : 'unknown';
    }

    /**
     * @property isExceeded
     * @type Boolean
     * @public
     */
    get isExceeded() {
        return this.verdict === 'exceeds';
    }

    /**
     * The callout variant of the verdict
     *
     * @property variant
     * @type String
     * @public
     */
    get variant() {
        return { fits: 'success', near: 'warning', exceeds: 'danger', unknown: 'info' }[this.verdict];
    }

    /**
     * The label of the confirm button; none above the ceiling
     *
     * @property confirmLabel
     * @type String
     * @public
     */
    get confirmLabel() {
        if (this.loading || this.isExceeded) {
            return null;
        }
        return this.verdict === 'near' ? 'views.app.workflow.publish.publishAnyway' : 'views.app.workflow.editor.publish';
    }

    /**
     * The peak hour as text, null when the estimate has none
     *
     * @property peakHour
     * @type String
     * @public
     */
    get peakHour() {
        let hour = this.estimate?.peak?.hour;
        return hour === undefined || hour === null ? null : `${String(hour).padStart(2, '0')}:00`;
    }

    /**
     * The lanes as rows: name and percent (null when the lane has no capacity)
     *
     * @property lanes
     * @type Array
     * @public
     */
    get lanes() {
        return Object.entries(this.estimate?.lanes ?? {}).map(([name, lane]) => ({ name, percent: lane?.percentOfCapacity ?? null }));
    }

    /**
     * @property quotas
     * @type Array
     * @public
     */
    get quotas() {
        return Array.isArray(this.estimate?.quotas) ? this.estimate.quotas : [];
    }

    /**
     * @property advice
     * @type Array
     * @public
     */
    get advice() {
        return Array.isArray(this.estimate?.advice) ? this.estimate.advice : [];
    }

    /**
     * @property notes
     * @type Array
     * @public
     */
    get notes() {
        return Array.isArray(this.estimate?.notes) ? this.estimate.notes : [];
    }

    /**
     * Publishes; the modal closes when it resolves true. A load refused again replaces the estimate shown.
     *
     * @method confirm
     * @return {Promise<Boolean>}
     * @public
     */
    @action async confirm() {
        let result = await this.args.onPublish(this.verdict === 'near');
        if (isDestroying(this) || isDestroyed(this)) {
            return false;
        }
        if (result?.refusal) {
            this.estimate = result.refusal;
            return false;
        }
        return result?.done === true;
    }
}
