/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import WorkflowGraph from 'prometheus/utils/workflow/graph';
import { waitingSteps } from 'prometheus/utils/workflow/dry-run';

/**
 * The dry-run panel: the form (source, sample, outcomes of the waiting steps) and the result of the dry run. It
 * collects the request; the editor runs it and keeps the result.
 *
 * @class WorkflowDryRunBoxComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class WorkflowDryRunBoxComponent extends Component {
    /**
     * 'draft' or the id of a version; the open version when there is one
     *
     * @property source
     * @type String
     * @public
     */
    @tracked source = this.args.initialSource ?? 'draft';

    /**
     * @property entityId
     * @type String
     * @public
     */
    @tracked entityId = '';

    /**
     * The values of a called trigger's inputs, by name
     *
     * @property inputValues
     * @type Object
     * @public
     */
    @tracked inputValues = {};

    /**
     * The port picked for a waiting step, by node id
     *
     * @property picked
     * @type Object
     * @public
     */
    @tracked picked = {};

    /**
     * The versions as source options, the draft first
     *
     * @property sourceOptions
     * @type Array
     * @public
     */
    get sourceOptions() {
        return [
            { value: 'draft', label: this.args.draftLabel },
            ...(this.args.versions ?? []).map(version => ({ value: String(version.id), label: this.args.versionLabel(version.number) }))
        ];
    }

    /**
     * @property selectedSource
     * @type Object
     * @public
     */
    get selectedSource() {
        return this.sourceOptions.find(option => option.value === this.source) ?? this.sourceOptions[0];
    }

    /**
     * The graph the chosen source runs
     *
     * @property graph
     * @type WorkflowGraph
     * @public
     */
    get graph() {
        let version = (this.args.versions ?? []).find(entry => String(entry.id) === this.source);
        return version ? WorkflowGraph.fromSnapshot(version.graph) : this.args.draftGraph;
    }

    /**
     * The waiting steps of the chosen graph with the port each takes: the pick while its port still exists, the first
     * port otherwise
     *
     * @property waiting
     * @type Array
     * @public
     */
    get waiting() {
        return waitingSteps(this.graph).map(step => {
            let options = step.ports.map(port => ({ value: port, label: port }));
            let selected = options.find(option => option.value === this.picked[step.id]) ?? options[0] ?? null;
            return { ...step, options, selected };
        });
    }

    /**
     * @property outcomes
     * @type Object
     * @public
     */
    get outcomes() {
        return Object.fromEntries(this.waiting.filter(step => step.selected).map(step => [step.id, step.selected.value]));
    }

    /**
     * The sections of the outcomes accordion
     *
     * @property outcomeSections
     * @type Object
     * @public
     */
    get outcomeSections() {
        return this.waiting.length ? { outcomes: this.waiting } : {};
    }

    /**
     * Whether the trigger is a called one, started by another workflow: its dry run takes sample inputs
     *
     * @property isCalled
     * @type Boolean
     * @public
     */
    get isCalled() {
        return (this.graph?.nodes ?? []).some(node => node.category === 'trigger' && node.kind === 'called');
    }

    /**
     * The inputs the called trigger declares
     *
     * @property calledInputs
     * @type Array
     * @public
     */
    get calledInputs() {
        let trigger = (this.graph?.nodes ?? []).find(node => node.category === 'trigger' && node.kind === 'called');
        let declared = trigger?.config?.inputs ?? [];
        return (Array.isArray(declared) ? declared : []).map(item => (typeof item === 'string' ? item : item?.name)).filter(Boolean);
    }

    /**
     * @property isMilestone
     * @type Boolean
     * @public
     */
    get isMilestone() {
        return this.args.entityType === 'Milestone';
    }

    /**
     * @property selectedMilestone
     * @type Object
     * @public
     */
    get selectedMilestone() {
        return (this.args.milestones ?? []).find(option => option.value === this.entityId) ?? null;
    }

    /**
     * Why the dry run can't start, null when it can
     *
     * @property blocker
     * @type String
     * @public
     */
    get blocker() {
        return this.source === 'draft' && this.args.hasUnsavedChanges ? 'saveFirst' : null;
    }

    /**
     * @property cannotRun
     * @type Boolean
     * @public
     */
    get cannotRun() {
        if (this.args.running || this.blocker) {
            return true;
        }
        if (this.isCalled) {
            return false;
        }
        return !String(this.entityId ?? '').trim() || (this.isMilestone && !this.selectedMilestone);
    }

    /**
     * The trace as accordion sections, keyed by position
     *
     * @property traceSections
     * @type Object
     * @public
     */
    get traceSections() {
        return Object.fromEntries((this.args.result?.steps ?? []).map((step, index) => [String(index), step]));
    }

    /**
     * @method pickSource
     * @param {Object} option
     * @public
     */
    @action pickSource(option) {
        this.source = option?.value ?? 'draft';
        this.args.onChange?.();
    }

    /**
     * @method pickMilestone
     * @param {Object} option
     * @public
     */
    @action pickMilestone(option) {
        this.entityId = option?.value ?? '';
        this.args.onChange?.();
    }

    /**
     * @method changeEntity
     * @param {Event} event
     * @public
     */
    @action changeEntity(event) {
        this.entityId = event.target.value;
        this.args.onChange?.();
    }

    /**
     * @method changeInput
     * @param {String} name
     * @param {Event} event
     * @public
     */
    @action changeInput(name, event) {
        this.inputValues = { ...this.inputValues, [name]: event.target.value };
        this.args.onChange?.();
    }

    /**
     * @method pickOutcome
     * @param {String} nodeId
     * @param {Object} option
     * @public
     */
    @action pickOutcome(nodeId, option) {
        this.picked = { ...this.picked, [nodeId]: option?.value };
        this.args.onChange?.();
    }

    /**
     * @method run
     * @public
     */
    @action run() {
        if (this.cannotRun) {
            return;
        }
        let sample = this.isCalled
            ? { inputs: Object.fromEntries(this.calledInputs.map(name => [name, this.inputValues[name] ?? ''])) }
            : { entityType: this.args.entityType, entityId: String(this.entityId).trim() };
        return this.args.onRun({ source: this.source, sample, outcomes: this.outcomes });
    }
}
