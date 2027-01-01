/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { RETRY_KEYS, buildConfig, configFields, isBranchCount, isDuration, invalidNames, isPositiveWhole, toDraft, userTaskKeeps, lookupOf, VARIABLE_PATTERN } from 'prometheus/utils/workflow/node-config';
import {
    COMPENSATE_PORT,
    ERROR_PORTS,
    conditionalPort,
    isErrorPort,
    portLabelKey,
    portsOf,
    hasOutcomePorts,
    INTEGRATION_FLOW,
    sortOptionalPorts,
    supportsCompensation,
    supportsErrorPorts
} from 'prometheus/utils/workflow/node-catalog';
import { fillAgentDefaults, modelChoice } from 'prometheus/utils/workflow/agent-defaults';
import { service } from '@ember/service';
import { inputErrorsOf } from 'prometheus/utils/workflow/input-errors';
import { isExpression, treeError } from 'prometheus/utils/workflow/value-map';
import { defaultsFor, fillEmpty } from 'prometheus/utils/workflow/default-mapping';
import { missingInputsOf, operationOf, operationsOf, outcomesOf } from 'prometheus/utils/workflow/connector-action';

/**
 * The settings of an integration flow's Create issue step that can map values from the event
 *
 * @property MAPPABLE_SETTINGS
 * @type Array
 * @private
 */
const MAPPABLE_SETTINGS = ['priority', 'status', 'assigneeId'];

/**
 * The form of one workflow step: its name and the settings of its kind, edited as a draft and applied to the step
 * with Apply. The page is rendered once per step, so switching steps starts a fresh draft.
 *
 * @class StepForm
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {GraphNode} node the step
 * @argument {Object} mappingSource where the default mappings come from, `{ mappings, recordType }`
 * @argument {Array} payloadFields the trigger's payload paths, as [{ path, type }]
 * @argument {Array} users the user options, as [{ label, value }]
 * @argument {Array} agents the Agent records
 * @argument {Array} callables the workflows a step can call, as [{ id, name, inputs, outputs }]
 * @argument {Array} connections the workspace's Integrationconnection records
 * @argument {Array} connectors the Integrationconnector records
 * @argument {Array} issuetypes the Issuetype records a value map picks from
 * @argument {Array} priorities Gaia's issue priorities, as [{ id, label }]
 * @argument {Array} projects the workspace's projects with their issue types, as [{ id, name, issuetypes }]
 * @argument {Array} scope the ids of the projects the workflow is scoped to; none means every project
 * @argument {String} workflowKind the kind of the workflow the step belongs to
 * @argument {Boolean} locked whether the steps can't be changed
 * @argument {Function} onApply called with (node, name, config, optionalPorts, outcomes); returns the port that refuses the apply, if any
 * @argument {Function} onRemove called with (node)
 */
export default class StepFormComponent extends Component {
    /**
     * @property intl
     * @type Service
     * @private
     */
    @service intl;

    /**
     * The step's name in the draft
     *
     * @property name
     * @type String
     * @public
     */
    @tracked name = this.args.node?.name ?? '';

    /**
     * The step's settings in the draft: a deep copy, so editing a condition never touches the step until Apply
     *
     * @property config
     * @type Object
     * @public
     */
    @tracked config = toDraft(this.args.node?.category, this.args.node?.kind, this.args.node?.config);

    /**
     * The error and compensate ports the draft keeps
     *
     * @property optionalPorts
     * @type Array
     * @public
     */
    @tracked optionalPorts = [...(this.args.node?.optionalPorts ?? [])];

    /**
     * The retries section of the form: a single closed accordion section
     *
     * @property retrySections
     * @type Object
     * @public
     */
    retrySections = { retries: true };

    /**
     * The retry settings in drawing order
     *
     * @property retryFields
     * @type Array
     * @public
     */
    retryFields = RETRY_KEYS;

    /**
     * @property retryDraft
     * @type Object
     * @public
     */
    get retryDraft() {
        return this.config.retry ?? {};
    }

    /**
     * The field errors the last Apply found, by setting name
     *
     * @property fieldErrors
     * @type Object
     * @public
     */
    @tracked fieldErrors = {};

    /**
     * The inputs edited since the step was loaded; Gaia's refusal of an old value is no longer shown on them
     *
     * @property editedInputs
     * @type Array
     * @public
     */
    @tracked editedInputs = [];

    /**
     * The refusals the edits were made against; a new refusal shows again
     *
     * @property editedAgainst
     * @public
     */
    editedAgainst = this.args.node?.errors;

    editedSince(input) {
        return this.editedAgainst === this.args.node?.errors && this.editedInputs.includes(input);
    }

    /**
     * The field errors to show: the last Apply's, with Gaia's refusals of the saved step placed on their inputs
     *
     * @property shownErrors
     * @type Object
     * @public
     */
    get shownErrors() {
        let refused = Object.fromEntries(
            Object.entries(inputErrorsOf(this.args.node?.errors)).filter(([input]) => !this.editedSince(input))
        );
        if (!Object.keys(refused).length) {
            return this.fieldErrors;
        }
        return { ...this.fieldErrors, inputs: { ...refused, ...(this.fieldErrors.inputs ?? {}) } };
    }

    /**
     * The settings the kind takes
     *
     * @property fields
     * @type Array
     * @public
     */
    get fields() {
        let { category, kind } = this.args.node ?? {};
        let scoped = category === 'action' && kind === 'create_issue' && this.args.workflowKind === INTEGRATION_FLOW;
        return configFields(category, kind)
            .filter(({ name }) => scoped || (name !== 'projectId' && !(kind === 'create_issue' && name === 'status')))
            .map(item => (!scoped ? item : item.name === 'projectId' ? { ...item, required: true } : item.name === 'typeId' ? { ...item, type: 'projectIssuetype', mappable: true } : item.name === 'status' ? { ...item, type: 'projectIssuestatus', mappable: true } : MAPPABLE_SETTINGS.includes(item.name) ? { ...item, mappable: true } : item))
            .map(item => (kind === 'set_field' && item.name === 'value' && lookupOf(this.config.field) ? { ...item, type: 'lookupValue', lookup: lookupOf(this.config.field), mappable: this.args.workflowKind === INTEGRATION_FLOW } : item))
            .filter(({ name }) => category !== 'flow' || kind !== 'join' || name !== 'count' || this.config.mode === 'n')
            .filter(({ name }) => kind !== 'user_task' || userTaskKeeps(name, this.config))
            .filter(({ name }) => kind !== 'loop_over' || name !== 'maxParallel' || this.config.mode === 'parallel');
    }

    /**
     * Whether the step can catch failures on error ports and override its retries
     *
     * @property hasErrorPorts
     * @type Boolean
     * @public
     */
    get hasErrorPorts() {
        let { category, kind } = this.args.node ?? {};
        return supportsErrorPorts(category, kind);
    }

    /**
     * Whether the step can be undone
     *
     * @property canUndo
     * @type Boolean
     * @public
     */
    get canUndo() {
        let { category, kind } = this.args.node ?? {};
        return supportsCompensation(category, kind);
    }

    /**
     * @property undoOn
     * @type Boolean
     * @public
     */
    get undoOn() {
        return this.optionalPorts.includes(COMPENSATE_PORT);
    }

    /**
     * The labels of the error outputs the draft offers
     *
     * @property errorOptions
     * @type Array
     * @public
     */
    get errorOptions() {
        return ERROR_PORTS.map(port => this.intl.t(portLabelKey(port)));
    }

    /**
     * The labels of the error outputs the draft has chosen
     *
     * @property selectedErrors
     * @type Array
     * @public
     */
    get selectedErrors() {
        return this.optionalPorts.filter(isErrorPort).map(port => this.intl.t(portLabelKey(port)));
    }

    /**
     * The retries accordion's header: "Default", or the attempts the draft sets
     *
     * @property retrySummary
     * @type String
     * @public
     */
    get retrySummary() {
        let attempts = String(this.config.retry?.maxAttempts ?? '').trim();
        return attempts === '' ? this.intl.t('views.app.workflow.retry.default') : this.intl.t('views.app.workflow.retry.attempts', { count: attempts });
    }

    /**
     * The hints of empty settings; the empty model shows the picked agent's own choice
     *
     * @property placeholders
     * @type Object
     * @public
     */
    get placeholders() {
        let choice = modelChoice(this.agentOf(this.config.agentId), (complexity, model) =>
            this.intl.t('views.app.workflow.config.modelChoice', {
                complexity: this.intl.t(`views.app.workflow.config.complexity${complexity === 'simple' ? 'Simple' : 'Complex'}`),
                model
            })
        );
        return choice ? { model: this.intl.t('views.app.workflow.config.modelDefault', { choice }) } : {};
    }

    /**
     * The output ports the draft gives the step, such as one per switch case
     *
     * @property ports
     * @type Array
     * @public
     */
    get ports() {
        let { category, kind } = this.args.node ?? {};
        return portsOf(category, kind, buildConfig(category, kind, this.config), this.outcomes);
    }

    /**
     * The business outcomes of the operation the draft calls, one port each. An operation the catalog can't show
     * (a connection or connector that can't be read) keeps the outcomes the step has.
     *
     * @property outcomes
     * @type Array
     * @public
     */
    get outcomes() {
        let { category, kind } = this.args.node ?? {};
        if (!hasOutcomePorts(category, kind)) {
            return [];
        }
        let operation = operationOf(this.args.connections, this.args.connectors, this.config);
        if (operation) {
            return outcomesOf(operation);
        }
        // a readable connector without the operation (none picked, or gone) has no outcomes
        let readable = operationsOf(this.args.connections, this.args.connectors, this.config.connection).length > 0;
        return readable ? [] : this.args.node.outcomes ?? [];
    }

    /**
     * @method changeName
     * @param {Event} event
     * @public
     */
    @action changeName(event) {
        this.name = event.target.value;
    }

    /**
     * Sets one setting of the draft
     *
     * @method changeSetting
     * @param {String} name
     * @param {*} value
     * @public
     */
    @action changeSetting(name, value) {
        this.filledCount = null;
        let config = { ...this.config, [name]: value };
        if (name === 'field' && this.args.node?.kind === 'set_field' && value !== this.config.field) {
            config.value = '';
        }
        if (name === 'workflowId' && this.args.node?.kind === 'sub_process' && value !== this.config.workflowId) {
            config.inputs = {};
        }
        if (name === 'connection' && this.args.node?.kind === 'inbound_webhook' && value !== this.config.connection) {
            config.eventType = '';
        }
        if (this.args.node?.kind === 'connector_action') {
            if (name === 'connection' && value !== this.config.connection) {
                config.operation = '';
            }
            if ((name === 'connection' || name === 'operation') && value !== this.config[name]) {
                config.inputs = {};
            }
            if (name === 'operation' && value !== this.config.operation) {
                let defaults = defaultsFor(this.args.mappingSource, 'connector_action', config, this.args.connections, this.args.connectors);
                config = fillEmpty(config, defaults).config;
            }
        }
        if (name === 'projectId' && this.args.node?.kind === 'create_issue' && String(value ?? '') !== String(this.config.projectId ?? '')) {
            let project = (this.args.projects ?? []).find(entry => String(entry.id) === String(value ?? ''));
            let isExpression = (typeof config.typeId === 'object' && config.typeId !== null) || String(config.typeId ?? '').includes('{');
            if (!isExpression && !(project?.issuetypes ?? []).some(type => String(type.id) === String(config.typeId ?? ''))) {
                config.typeId = '';
            }
            let statusIsExpression = (typeof config.status === 'object' && config.status !== null) || String(config.status ?? '').includes('{');
            if (!statusIsExpression && !(project?.issuestatuses ?? []).some(status => String(status.id) === String(config.status ?? ''))) {
                config.status = '';
            }
        }
        if (name === 'agentId' && this.args.node?.kind === 'run_agent') {
            config = fillAgentDefaults(config, this.agentOf(this.config.agentId), this.agentOf(value));
        }
        if (name === 'inputs') {
            let before = this.config.inputs ?? {};
            let after = value ?? {};
            let changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
                input => JSON.stringify(before[input]) !== JSON.stringify(after[input])
            );
            let same = this.editedAgainst === this.args.node?.errors;
            this.editedAgainst = this.args.node?.errors;
            this.editedInputs = [...new Set([...(same ? this.editedInputs : []), ...changed])];
        }
        this.config = config;
        if (name === 'inputs' && this.fieldErrors.inputs) {
            let missing = this.connectorInputErrors().inputs ?? {};
            let left = Object.fromEntries(Object.entries(this.fieldErrors.inputs).filter(([input]) => missing[input]));
            this.fieldErrors = { ...this.fieldErrors, inputs: Object.keys(left).length ? left : undefined };
        } else if (this.fieldErrors[name]) {
            this.fieldErrors = { ...this.fieldErrors, [name]: undefined };
        }
    }

    /**
     * How many fields the last Apply default mapping filled; null before it ran
     *
     * @property filledCount
     * @type Number
     * @public
     */
    @tracked filledCount = null;

    /**
     * The connector's default mappings for this step, for the kinds that take them
     *
     * @property defaults
     * @type Object
     * @public
     */
    get defaults() {
        let { kind } = this.args.node ?? {};
        if (kind !== 'create_issue' && kind !== 'connector_action') {
            return {};
        }
        return defaultsFor(this.args.mappingSource, kind, this.config, this.args.connections, this.args.connectors);
    }

    /**
     * @property hasDefaults
     * @type Boolean
     * @public
     */
    get hasDefaults() {
        return Object.keys(this.defaults).length > 0;
    }

    /**
     * What the feedback next to Apply default mapping says
     *
     * @property filledMessage
     * @type String
     * @public
     */
    get filledMessage() {
        return this.filledCount === null ? '' : this.intl.t('views.app.workflow.defaultMapping.filled', { count: this.filledCount });
    }

    /**
     * Fills the step's empty fields from the connector's default mappings, in the draft; Apply then stores them
     *
     * @method applyDefaults
     * @public
     */
    @action applyDefaults() {
        let { config, count } = fillEmpty(this.config, this.defaults);
        this.config = config;
        this.filledCount = count;
    }

    /**
     * The required inputs of a connector action's operation that are still empty, by input name
     *
     * @method connectorInputErrors
     * @return {Object} { inputs: { name: message } }, or empty
     * @private
     */
    connectorInputErrors() {
        if (this.args.node?.kind !== 'connector_action') {
            return {};
        }
        let operation = operationOf(this.args.connections, this.args.connectors, this.config);
        let missing = missingInputsOf(operation, this.config.inputs);
        let errors = Object.fromEntries(missing.map(name => [name, this.intl.t('views.app.workflow.config.inputRequired')]));
        Object.entries(this.config.inputs ?? {}).forEach(([name, value]) => {
            let refused = isExpression(value) ? treeError(value) : null;
            if (refused) {
                errors[name] = refused;
            }
        });
        return Object.keys(errors).length ? { inputs: errors } : {};
    }

    /**
     * Sets the error outputs of the draft from the picked labels
     *
     * @method changeErrors
     * @param {Array} labels
     * @public
     */
    @action changeErrors(labels) {
        if (this.args.locked) {
            return;
        }
        let options = this.errorOptions;
        let ports = ERROR_PORTS.filter((port, index) => (labels ?? []).includes(options[index]));
        this.optionalPorts = sortOptionalPorts([...ports, ...this.optionalPorts.filter(port => !isErrorPort(port))]);
        this.fieldErrors = { ...this.fieldErrors, errorOutputs: undefined };
    }

    /**
     * Turns the undo path of the step on or off in the draft
     *
     * @method changeUndo
     * @param {Event} event
     * @public
     */
    @action changeUndo(event) {
        let rest = this.optionalPorts.filter(port => port !== COMPENSATE_PORT);
        this.optionalPorts = sortOptionalPorts(event.target.checked ? [...rest, COMPENSATE_PORT] : rest);
        this.fieldErrors = { ...this.fieldErrors, undo: undefined };
    }

    /**
     * Sets one retry setting of the draft
     *
     * @method changeRetry
     * @param {String} key
     * @param {Event} event
     * @public
     */
    @action changeRetry(key, event) {
        this.config = { ...this.config, retry: { ...this.config.retry, [key]: event.target.value } };
        this.fieldErrors = { ...this.fieldErrors, [`retry.${key}`]: undefined };
    }

    /**
     * The format errors of the draft's retry settings, by `retry.<key>`
     *
     * @method retryErrors
     * @return {Object}
     * @private
     */
    retryErrors() {
        let errors = {};
        RETRY_KEYS.forEach(key => {
            let value = String(this.config.retry?.[key] ?? '').trim();
            if (value !== '' && !isPositiveWhole(value)) {
                errors[`retry.${key}`] = this.intl.t('views.app.workflow.retry.invalid');
            }
        });
        return errors;
    }

    /**
     * The format errors of the draft's duration settings, by setting name
     *
     * @method durationErrors
     * @return {Object}
     * @private
     */
    durationErrors() {
        let errors = {};
        this.fields.filter(({ type }) => type === 'duration').forEach(({ name }) => {
            let value = String(this.config[name] ?? '').trim();
            if (value !== '' && !isDuration(value)) {
                errors[name] = this.intl.t('views.app.workflow.config.durationInvalid');
            }
        });
        if (this.args.node?.kind === 'user_task' && !(this.config.formFields ?? []).some(row => String(row?.field ?? '').trim() !== '')) {
            errors.formFields = this.intl.t('views.app.workflow.config.formFieldsRequired');
        }
        if (this.args.node?.kind === 'join' && this.config.mode === 'n' && !isBranchCount(this.config.count)) {
            errors.count = this.intl.t('views.app.workflow.config.countInvalid');
        }
        let { kind } = this.args.node ?? {};
        if (this.fields.some(({ name, required }) => name === 'projectId' && required) && String(this.config.projectId ?? '').trim() === '') {
            errors.projectId = this.intl.t('views.app.workflow.config.projectRequired');
        }
        if (kind === 'called') {
            ['inputs', 'outputs'].filter(name => invalidNames(this.config[name])).forEach(name => {
                errors[name] = this.intl.t('views.app.workflow.config.namesInvalid');
            });
        }
        if (kind === 'transform') {
            let rows = this.config.outputs ?? [];
            if (!rows.some(row => String(row?.name ?? '').trim() !== '')) {
                errors.outputs = this.intl.t('views.app.workflow.config.transformOutputsRequired');
            } else if (invalidNames(rows, VARIABLE_PATTERN)) {
                errors.outputs = this.intl.t('views.app.workflow.config.variableNamesInvalid');
            } else {
                let refused = rows
                    .filter(row => String(row?.name ?? '').trim() !== '')
                    .map(row => (isExpression({ expr: row.expr }) ? treeError({ expr: row.expr }) : this.intl.t('views.app.workflow.config.transformExpressionRequired')))
                    .find(Boolean);
                if (refused) {
                    errors.outputs = refused;
                }
            }
        }
        if (kind === 'loop_over' && this.config.mode === 'parallel' && String(this.config.maxParallel ?? '').trim() !== '' && !isPositiveWhole(this.config.maxParallel)) {
            errors.maxParallel = this.intl.t('views.app.workflow.config.maxParallelInvalid');
        }
        return errors;
    }

    /**
     * The label of a port: the optional ports have one, every other port shows its name
     *
     * @method portLabel
     * @param {String} port
     * @return {String}
     * @public
     */
    portLabel(port) {
        let key = portLabelKey(port);
        return key ? this.intl.t(key) : port;
    }

    /**
     * @method agentOf
     * @param {String} id
     * @return {Agent} the Agent record with the id; nothing for an expression or an unknown id
     * @private
     */
    agentOf(id) {
        return (this.args.agents ?? []).find(agent => String(agent.id) === String(id));
    }

    /**
     * Applies the draft to the step; Save then stores it
     *
     * @method apply
     * @public
     */
    @action apply() {
        let { node } = this.args;
        let errors = { ...this.durationErrors(), ...this.connectorInputErrors(), ...(this.hasErrorPorts ? this.retryErrors() : {}) };
        if (Object.keys(errors).length) {
            this.fieldErrors = errors;
            return;
        }
        let ports = this.optionalPorts.filter(port => (node.optionalPorts ?? []).includes(port) || (isErrorPort(port) ? this.hasErrorPorts : this.canUndo));
        let refused = this.args.onApply(node, this.name.trim(), buildConfig(node.category, node.kind, this.config), ports, this.outcomes);
        let conditional = conditionalPort(node.category, node.kind);
        let message = refused ? this.intl.t('views.app.workflow.config.removeEdgeFirst', { port: this.portLabel(refused) }) : '';
        if (!refused) {
            this.fieldErrors = {};
        } else if (isErrorPort(refused)) {
            this.fieldErrors = { errorOutputs: message };
        } else if (refused === COMPENSATE_PORT) {
            this.fieldErrors = { undo: message };
        } else {
            let late = conditional?.requires && String(this.config[conditional.setting] ?? '').trim() !== '';
            this.fieldErrors = conditional ? { [late ? Object.keys(conditional.requires)[0] : conditional.setting]: message } : {};
        }
    }
}
