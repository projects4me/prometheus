/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller from '@ember/controller';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import ENV from 'prometheus/config/environment';
import RunSession from 'prometheus/utils/workflow/run-session';
import {
    isKnownTrigger, formatSpan, grafanaTraceUrl, runReference, spanBetween, traceIdOf
} from 'prometheus/utils/workflow/run-facts';
import { kindLabelKey } from 'prometheus/utils/workflow/node-catalog';
import { isOpenStatus } from 'prometheus/utils/workflow/run-timeline';

/**
 * The page of one run: its steps, Retry and Cancel, and the facts of the run (trigger, record, version,
 * correlation id). The model is { workflow, run, state, workflowId }.
 *
 * @class AppWorkflowRunController
 * @namespace Prometheus.Controllers
 * @extends Ember.Controller
 */
export default class AppWorkflowRunController extends Controller {
    /**
     * @property toasts
     * @type Ember.Service
     * @public
     */
    @service toasts;

    /**
     * @property intl
     * @type Ember.Service
     * @public
     */
    @service intl;

    /**
     * @property router
     * @type Ember.Service
     * @public
     */
    @service router;

    /**
     * @property confirmPrompt
     * @type Ember.Service
     * @public
     */
    @service confirmPrompt;

    /**
     * @property workflowRuns
     * @type Ember.Service
     * @public
     */
    @service workflowRuns;

    /**
     * @property acl
     * @type Ember.Service
     * @public
     */
    @service acl;

    /**
     * The shown run, its steps, the polling and the retry and cancel requests
     *
     * @property runSession
     * @type RunSession
     * @public
     */
    runSession = new RunSession({
        service: this.workflowRuns,
        onFailure: (kind, error) => this._postFailure(kind, error)
    });

    /**
     * Whether the trigger data box is open; it starts collapsed
     *
     * @property triggerDataOpen
     * @type Boolean
     */
    @tracked triggerDataOpen = false;

    /**
     * Whether the run has trigger data to show
     *
     * @property hasTriggerData
     * @type Boolean
     */
    get hasTriggerData() {
        let inputs = this.run?.inputs;
        return Boolean(inputs) && typeof inputs === 'object' && Object.keys(inputs).length > 0;
    }

    /**
     * @method toggleTriggerData
     * @public
     */
    @action toggleTriggerData() {
        this.triggerDataOpen = !this.triggerDataOpen;
    }

    /**
     * Whether the replay dialog is open
     *
     * @property replayOpen
     * @type Boolean
     */
    @tracked replayOpen = false;

    /**
     * Gaia's reason when it refused the replay, shown in place of the dialog's question
     *
     * @property replayRefusal
     * @type String
     */
    @tracked replayRefusal = null;

    /**
     * @property run
     * @type Prometheus.Models.Workflowrun
     */
    get run() {
        return this.model?.run;
    }

    /**
     * Whether the run can be replayed: a finished stored run that is not a child run (replay its parent)
     *
     * @property canReplay
     * @type Boolean
     */
    get canReplay() {
        let run = this.run;
        return Boolean(run) && !run.test && !run.parentRunId && ['completed', 'failed', 'cancelled'].includes(run.status);
    }

    /**
     * "Run 3f9a1c2e": the reference Gaia's runs are named by until they are numbered
     *
     * @property reference
     * @type String
     */
    get reference() {
        return runReference(this.run?.id);
    }

    /**
     * The trace id of the run, null when it was not recorded
     *
     * @property correlationId
     * @type String
     */
    get correlationId() {
        return traceIdOf(this.run?.traceparent);
    }

    /**
     * The Grafana link to the run's trace: only for operators (the users who may read jobs), when Grafana is
     * configured and the run has a trace id; null otherwise
     *
     * @property traceUrl
     * @type String
     */
    get traceUrl() {
        return this.acl.checkAccess('job.read') ? grafanaTraceUrl(ENV.APP.grafanaUrl, this.correlationId) : null;
    }

    /**
     * The label of the trigger: the catalog's, the raw event name for an event the catalog doesn't know
     *
     * @property triggerLabel
     * @type String
     */
    get triggerLabel() {
        let name = this.run?.eventName;
        return isKnownTrigger(name) ? this.intl.t(kindLabelKey(name)) : name;
    }

    /**
     * How long the run took, or has been running
     *
     * @property duration
     * @type String
     */
    get duration() {
        let run = this.run;
        let span = spanBetween(run?.startedAt, run?.finishedAt);
        if (span === null) {
            return '';
        }
        return isOpenStatus(run.status)
            ? this.intl.t('views.app.workflow.run.runningFor', { span: formatSpan(span) })
            : formatSpan(span);
    }

    /**
     * The workflows the run called, with the version each ran at: [{ workflowId, number }]
     *
     * @property pinned
     * @type Array
     */
    get pinned() {
        try {
            let pins = JSON.parse(this.run?.pins || '{}');
            return Object.entries(pins ?? {})
                .filter(([id]) => String(id) !== String(this.run?.workflowId))
                .map(([workflowId, pin]) => ({ workflowId, number: pin?.number }))
                .filter(pin => pin.number);
        } catch {
            return [];
        }
    }

    /**
     * Cancels the run after the user confirms
     *
     * @method cancelRun
     * @public
     */
    @action async cancelRun() {
        if (!this.runSession.canCancel) {
            return;
        }
        let confirmed = await this.confirmPrompt.ask({
            title: 'views.app.workflow.run.cancelTitle',
            message: 'views.app.workflow.run.cancelConfirm',
            messageParams: { ref: this.reference },
            confirmLabel: 'views.app.workflow.run.cancel',
            closeLabel: 'views.app.workflow.run.keep'
        });
        if (!this.isDestroying && !this.isDestroyed && confirmed && this.runSession.canCancel && (await this.runSession.cancel())) {
            this._toast({ kind: 'success', text: this.intl.t('views.app.workflow.run.cancelled') });
        }
    }

    /**
     * Retries the failed run from its failed step, after the user confirms
     *
     * @method retryRun
     * @public
     */
    @action async retryRun() {
        let step = this.runSession.retryStep;
        if (!step) {
            return;
        }
        let name = this.intl.t(kindLabelKey(step.kind));
        let confirmed = await this.confirmPrompt.ask({
            message: 'views.app.workflow.runs.retryConfirm',
            messageParams: { step: name },
            confirmLabel: 'views.app.workflow.runs.retry',
            closeLabel: 'global.form.cancel'
        });
        if (!this.isDestroying && !this.isDestroyed && confirmed && this.runSession.retryStep === step && (await this.runSession.retry())) {
            this._toast({ kind: 'success', text: this.intl.t('views.app.workflow.runs.retrying', { step: name }) });
        }
    }

    /**
     * Opens the replay dialog
     *
     * @method openReplay
     * @public
     */
    @action openReplay() {
        this.replayRefusal = null;
        this.replayOpen = true;
    }

    /**
     * @method closeReplay
     * @public
     */
    @action closeReplay() {
        this.replayOpen = false;
        this.replayRefusal = null;
    }

    /**
     * Starts the replay and opens the new run. A 422 keeps the dialog open with Gaia's reason; any other
     * failure closes it with an error toast.
     *
     * @method replayRun
     * @return {Promise<Boolean>} true when the replay started, which closes the dialog
     * @public
     */
    @action async replayRun() {
        if (!this.canReplay) {
            return false;
        }
        try {
            let replay = await this.workflowRuns.replay(this.run);
            if (this.isDestroying || this.isDestroyed) {
                return false;
            }
            this.toasts.show({ kind: 'success', text: this.intl.t('views.app.workflow.run.replayStarted') });
            this.router.transitionTo('app.workflow.run', replay.workflowId, replay.id);
            return true;
        } catch (error) {
            if (this.isDestroying || this.isDestroyed) {
                return false;
            }
            let reason = error?.reason || this.intl.t('views.app.workflow.run.replayFailed');
            if (error?.refused) {
                this.replayRefusal = reason;
            } else {
                this.closeReplay();
                this.toasts.show({ kind: 'error', text: reason });
            }
            return false;
        }
    }

    /**
     * Opens a child run's page
     *
     * @method openRun
     * @param {Prometheus.Models.Workflowrun} run
     * @public
     */
    @action openRun(run) {
        this.router.transitionTo('app.workflow.run', run.workflowId, run.id);
    }

    /**
     * Copies the correlation id
     *
     * @method copyCorrelationId
     * @public
     */
    @action async copyCorrelationId() {
        try {
            await navigator.clipboard.writeText(this.correlationId);
            this._toast({ kind: 'success', text: this.intl.t('views.app.workflow.run.copied') });
        } catch {
            this._toast({ kind: 'error', text: this.intl.t('views.app.workflow.run.copyFailed') });
        }
    }

    /**
     * Reloads the page's run
     *
     * @method reload
     * @public
     */
    @action reload() {
        this.router.refresh();
    }

    /**
     * Toasts a failed request: Gaia's message for a refused retry or cancel
     *
     * @method _postFailure
     * @param {String} kind 'load', 'poll', 'retry' or 'cancel'
     * @param {Error} error
     * @private
     */
    _postFailure(kind, error) {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        let fallback = {
            retry: 'views.app.workflow.runs.retryFailed',
            cancel: 'views.app.workflow.run.cancelFailed',
            poll: 'views.app.workflow.runs.pollFailed'
        }[kind] ?? 'views.app.workflow.runs.loadFailed';
        let messages = (Array.isArray(error?.errors) ? error.errors : []).map(entry => entry?.detail).filter(Boolean);
        let text = ['retry', 'cancel'].includes(kind) && messages.length ? messages.join('; ') : this.intl.t(fallback);
        this._toast({ kind: 'error', text });
    }

    /**
     * Shows a toast unless the controller is already torn down: a request finishing after the page was
     * destroyed must not look up a service on a dead owner.
     *
     * @method _toast
     * @param {Object} toast
     * @private
     */
    _toast(toast) {
        if (!this.isDestroying && !this.isDestroyed) {
            this.toasts.show(toast);
        }
    }
}
