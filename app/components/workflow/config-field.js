/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { readValueMap } from 'prometheus/utils/workflow/value-map';
import { ESCALATIONS, JOIN_MODES, LOOP_MODES, MIN_JOIN_COUNT, expressionOf, isDuration, recordFieldOptions, fieldChoice } from 'prometheus/utils/workflow/node-config';
import { findConnector } from 'prometheus/utils/workspace/integrations';
import { inputNamesOf, inputsOf, operationOf, operationsOf } from 'prometheus/utils/workflow/connector-action';

/**
 * The text-like setting types; they take expressions such as `{issue.subject}` inserted from the payload picker
 *
 * @property TEXT_TYPES
 * @type Array
 * @private
 */
const TEXT_TYPES = ['text', 'longText', 'issuetype'];

/**
 * One setting of a workflow step, drawn by its type: a text or text area with an expression picker, a cron, a
 * payload field picker, an actor picker, a condition list or the cases of a switch.
 *
 * @class ConfigField
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {Object} field the setting, as { name, type, required }
 * @argument {*} value the setting's value in the draft
 * @argument {Array} payloadFields the trigger's payload paths, as [{ path, type }]
 * @argument {Array} users the user options
 * @argument {Array} agents the Agent records
 * @argument {Array} callables the workflows a step can call, as [{ id, name, inputs, outputs }]
 * @argument {Array} projects the workspace's projects with their issue types and statuses, as [{ id, name, issuetypes, issuestatuses }]
 * @argument {Array} priorities Gaia's issue priorities, as [{ id, label }]
 * @argument {Array} connections the workspace's Integrationconnection records
 * @argument {Array} connectors the Integrationconnector records
 * @argument {Object} config the step's draft, for settings that depend on another
 * @argument {String} error the message of a refused value, shown on the field
 * @argument {String} placeholder the hint an empty text setting shows
 * @argument {Boolean} locked
 * @argument {Function} onChange called with (name, value)
 */
const JOIN_LABEL_KEYS = {
    all: 'views.app.workflow.config.joinAll',
    any: 'views.app.workflow.config.joinAny',
    n: 'views.app.workflow.config.joinN'
};

export default class ConfigFieldComponent extends Component {
    @service intl;

    /**
     * The mode the user switched to; until then the saved value decides
     *
     * @property picked
     * @type String
     * @private
     */
    @tracked picked = null;

    /**
     * `map` for a saved value map, else `pick`; only a mappable setting has a mode
     *
     * @property mode
     * @type String
     * @public
     */
    get mode() {
        return this.picked ?? (readValueMap(this.args.value) ? 'map' : 'pick');
    }

    /**
     * @property isMap
     * @type Boolean
     * @public
     */
    get isMap() {
        return Boolean(this.args.field.mappable) && this.mode === 'map';
    }

    /**
     * @property modeOptions
     * @type Array
     * @public
     */
    get modeOptions() {
        return ['pick', 'map'].map(value => ({ value, label: this.intl.t(`views.app.workflow.config.settingMode_${value}`) }));
    }

    /**
     * The project the step creates its issue in, when it is a picked one and not an expression
     *
     * @property project
     * @type Object
     * @private
     */
    get project() {
        return (this.args.projects ?? []).find(entry => String(entry.id) === String(this.args.config?.projectId ?? ''));
    }

    /**
     * The right column of the value map: what the setting takes, from the step's project; empty (free text) while the
     * project is unset or an expression
     *
     * @property mapToOptions
     * @type Array
     * @public
     */
    get mapToOptions() {
        let name = this.args.field.name;
        if (this.args.field.type === 'lookupValue') {
            return this.lookupOptions;
        }
        if (name === 'priority') {
            return this.priorityOptions;
        }
        let project = this.project;
        if (!project) {
            return null;
        }
        if (name === 'status') {
            return this.projectStatusOptions;
        }
        if (name === 'typeId') {
            return (project.issuetypes ?? []).map(type => ({ label: type.name, value: String(type.id) }));
        }
        let members = (project.members ?? []).map(String);
        return (this.args.users ?? []).filter(user => members.includes(String(user.value))).map(user => ({ label: user.label, value: String(user.value) }));
    }

    /**
     * The projects the workflow is scoped to; every project when it has no scope
     *
     * @property scopeProjects
     * @type Array
     * @public
     */
    get scopeProjects() {
        let scope = (this.args.scope ?? []).map(String);
        let projects = this.args.projects ?? [];
        return scope.length ? projects.filter(entry => scope.includes(String(entry.id))) : projects;
    }

    /**
     * The scope projects' entries of one list (types or milestones) as options, each once; with several projects each
     * is labelled by its project
     *
     * @method scopeEntries
     * @param {String} key the project's list
     * @return {Array}
     * @private
     */
    scopeEntries(key) {
        let several = this.scopeProjects.length > 1;
        let seen = new Map();
        this.scopeProjects.forEach(project => {
            (project[key] ?? []).forEach(entry => {
                let id = String(entry.id);
                if (!seen.has(id)) {
                    seen.set(id, { value: id, label: several ? `${entry.name} (${project.name})` : entry.name });
                }
            });
        });
        return [...seen.values()];
    }

    /**
     * What a set_field step's value takes, for the lookup its field names
     *
     * @property lookupOptions
     * @type Array
     * @public
     */
    get lookupOptions() {
        let lookup = this.args.field.lookup;
        if (lookup === 'priority') {
            return this.priorityOptions;
        }
        if (lookup === 'typeId') {
            return this.scopeEntries('issuetypes');
        }
        if (lookup === 'milestoneId') {
            return this.scopeEntries('milestones');
        }
        let members = new Set(this.scopeProjects.flatMap(project => (project.members ?? []).map(String)));
        return (this.args.users ?? []).filter(user => members.has(String(user.value))).map(user => ({ label: user.label, value: String(user.value) }));
    }

    /**
     * The distinct status names of the scope projects (their own and the global ones); a status is saved by name
     *
     * @property statusNameOptions
     * @type Array
     * @public
     */
    get statusNameOptions() {
        let names = [...new Set(this.scopeProjects.flatMap(project => (project.issuestatuses ?? []).map(status => status.name)))];
        return names.map(name => ({ label: name, value: name }));
    }

    /**
     * @property selectedLookup
     * @type Object
     * @public
     */
    get selectedLookup() {
        return this.stored(this.lookupOptions);
    }

    /**
     * @property selectedStatusName
     * @type Object
     * @public
     */
    get selectedStatusName() {
        return this.stored(this.statusNameOptions);
    }

    /**
     * Gaia's issue priorities as select options, labelled from the translation list when it has the key
     *
     * @property priorityOptions
     * @type Array
     * @public
     */
    get priorityOptions() {
        return (this.args.priorities ?? []).map(priority => {
            let key = `views.app.issue.lists.priority.${priority.id}`;
            return { value: String(priority.id), label: this.intl.exists(key) ? this.intl.t(key) : priority.label };
        });
    }

    /**
     * The statuses the picked project offers (its own and the global ones), as select options; none until a project is picked
     *
     * @property projectStatusOptions
     * @type Array
     * @public
     */
    get projectStatusOptions() {
        return (this.project?.issuestatuses ?? []).map(status => ({ label: status.name, value: String(status.id) }));
    }

    /**
     * @property selectedPriority
     * @type Object
     * @public
     */
    get selectedPriority() {
        return this.stored(this.priorityOptions);
    }

    /**
     * @property selectedProjectStatus
     * @type Object
     * @public
     */
    get selectedProjectStatus() {
        return this.stored(this.projectStatusOptions);
    }

    /**
     * Whether a lookup setting holds a raw template string such as `{event.issue.fields.priority.name}`, which Gaia
     * refuses because it is not one of the setting's values
     *
     * @property hasRawTemplate
     * @type Boolean
     * @public
     */
    get hasRawTemplate() {
        return typeof this.args.value === 'string' && /\{[^}]*\}/.test(this.args.value);
    }

    /**
     * The left column is typed unless the source field lists remote choices: the event's values are not ours to list
     *
     * @property noOptions
     * @type Array
     * @public
     */
    noOptions = [];

    /**
     * Whether the right column needs a project to list from: the priorities don't
     *
     * @property needsProject
     * @type Boolean
     * @public
     */
    get needsProject() {
        return this.args.field.type !== 'lookupValue' && this.args.field.name !== 'priority' && !this.project;
    }

    /**
     * Switching modes clears the setting
     *
     * @method pickMode
     * @param {String} mode
     * @public
     */
    @action pickMode(mode) {
        if (this.args.locked || mode === this.mode) {
            return;
        }
        this.picked = mode;
        this.args.onChange(this.args.field.name, '');
    }

    /**
     * The message of a duration setting: the refused apply's error, else the format error of the typed value
     *
     * @property durationMessage
     * @type String
     * @public
     */
    get durationMessage() {
        if (this.args.error) {
            return this.args.error;
        }
        return this.text.trim() !== '' && !isDuration(this.text)
            ? this.intl.t('views.app.workflow.config.durationInvalid')
            : '';
    }

    /**
     * The text the input shows, for text-like settings
     *
     * @property text
     * @type String
     * @public
     */
    get text() {
        return typeof this.args.value === 'string' ? this.args.value : '';
    }

    /**
     * The inputs bind two-way to the text; the draft is the source, so a typed value goes to it
     *
     * @property text
     * @type String
     * @public
     */
    set text(value) {
        this.args.onChange(this.args.field.name, value);
    }

    /**
     * @property type
     * @type String
     * @public
     */
    get type() {
        return this.args.field.type;
    }

    /**
     * Whether the setting is typed as text and takes expressions
     *
     * @property isText
     * @type Boolean
     * @public
     */
    get isText() {
        return TEXT_TYPES.includes(this.type);
    }

    /**
     * Whether the setting picks a user or an agent
     *
     * @property isActor
     * @type Boolean
     * @public
     */
    get isActor() {
        return this.type === 'user' || this.type === 'agent';
    }

    /**
     * The translation key of the setting's label; its info text uses the same key with `Info`
     *
     * @property labelKey
     * @type String
     * @public
     */
    get labelKey() {
        return `views.app.workflow.config.${this.args.field.label ?? this.args.field.name}`;
    }

    /**
     * The payload paths as select options
     *
     * @property pathOptions
     * @type Array
     * @public
     */
    get pathOptions() {
        return (this.args.payloadFields ?? []).map(fieldChoice);
    }

    /**
     * The selected payload path, for a field setting
     *
     * @property selectedPath
     * @type Object
     * @public
     */
    get selectedPath() {
        return this.pathOptions.find(option => option.value === this.args.value) ?? null;
    }

    /**
     * The options of a join's Wait for switch
     *
     * @property joinOptions
     * @type Array
     * @public
     */
    get joinOptions() {
        return JOIN_MODES.map(mode => ({ value: mode, label: this.intl.t(JOIN_LABEL_KEYS[mode]) }));
    }

    /**
     * The smallest number a number setting takes
     *
     * @property minNumber
     * @type Number
     * @public
     */
    get minNumber() {
        return this.args.field.name === 'maxParallel' ? 1 : MIN_JOIN_COUNT;
    }

    /**
     * The workflows a step can call, as select options
     *
     * @property callableOptions
     * @type Array
     * @public
     */
    get callableOptions() {
        return (this.args.callables ?? []).map(callable => ({ label: callable.name, value: callable.id }));
    }

    /**
     * The picked workflow: its option, or, for one that no longer qualifies, its id as a stand-in
     *
     * @property selectedCallable
     * @type Object
     * @public
     */
    get selectedCallable() {
        let id = String(this.args.value ?? '');
        if (id === '') {
            return null;
        }
        return this.callableOptions.find(option => option.value === id)
            ?? { label: this.intl.t('views.app.workflow.config.workflowGone', { id }), value: id };
    }

    /**
     * The names a sub-process passes: the inputs the picked workflow declares, else the names already saved
     *
     * @property inputNames
     * @type Array
     * @public
     */
    get inputNames() {
        if (this.args.field.label === 'operationInputs') {
            let operation = operationOf(this.args.connections, this.args.connectors, this.args.config);
            return operation ? inputNamesOf(operation) : Object.keys(this.args.value ?? {});
        }
        let id = String(this.args.config?.workflowId ?? '');
        let callable = (this.args.callables ?? []).find(entry => entry.id === id);
        return callable ? callable.inputs : Object.keys(this.args.value ?? {});
    }

    /**
     * The picked operation's input properties; empty while no operation is picked
     *
     * @property operationInputs
     * @type Array
     * @public
     */
    get operationInputs() {
        return inputsOf(operationOf(this.args.connections, this.args.connectors, this.args.config));
    }

    /**
     * Sets one input of a connector action
     *
     * @method setInput
     * @param {String} name
     * @param {String} value
     * @public
     */
    @action setInput(name, value) {
        this.change({ ...(this.args.value ?? {}), [name]: value });
    }

    /**
     * The options of a loop's mode switch
     *
     * @property loopOptions
     * @type Array
     * @public
     */
    get loopOptions() {
        return LOOP_MODES.map(mode => ({ value: mode, label: this.intl.t(`views.app.workflow.config.loop_${mode}`) }));
    }

    /**
     * The workspace's connections by name, as select options
     *
     * @property connectionOptions
     * @type Array
     * @public
     */
    get connectionOptions() {
        return (this.args.connections ?? []).map(connection => ({ label: connection.name, value: connection.name }));
    }

    /**
     * The picked Integrationconnection record, if it still exists
     *
     * @property pickedConnection
     * @type Integrationconnection
     * @public
     */
    get pickedConnection() {
        return (this.args.connections ?? []).find(entry => entry.name === this.args.config?.connection);
    }

    /**
     * The picked connection: its option, or, for one that is gone, its name as a stand-in
     *
     * @property selectedConnection
     * @type Object
     * @public
     */
    get selectedConnection() {
        return this.stored(this.connectionOptions);
    }

    /**
     * The event types the picked connection's connector declares as triggers
     *
     * @property eventTypeOptions
     * @type Array
     * @public
     */
    get eventTypeOptions() {
        let connection = (this.args.connections ?? []).find(entry => entry.name === this.args.config?.connection);
        let connector = connection ? findConnector(this.args.connectors ?? [], connection) : null;
        return (Array.isArray(connector?.triggers) ? connector.triggers : []).map(trigger => ({ label: trigger.eventType, value: trigger.eventType }));
    }

    /**
     * The operations the picked connection's connector declares
     *
     * @property operationOptions
     * @type Array
     * @public
     */
    get operationOptions() {
        return operationsOf(this.args.connections, this.args.connectors, this.args.config?.connection)
            .map(operation => ({ label: operation.name, value: operation.name }));
    }

    /**
     * @property selectedOperation
     * @type Object
     * @public
     */
    get selectedOperation() {
        return this.stored(this.operationOptions);
    }

    /**
     * The workspace's projects, as select options
     *
     * @property projectOptions
     * @type Array
     * @public
     */
    get projectOptions() {
        return (this.args.projects ?? []).map(project => ({ label: project.name, value: String(project.id) }));
    }

    /**
     * @property selectedProject
     * @type Object
     * @public
     */
    get selectedProject() {
        return this.stored(this.projectOptions);
    }

    /**
     * The issue types the picked project supports, as select options; none until a project is picked
     *
     * @property projectTypeOptions
     * @type Array
     * @public
     */
    get projectTypeOptions() {
        let project = (this.args.projects ?? []).find(entry => String(entry.id) === String(this.args.config?.projectId ?? ''));
        return (project?.issuetypes ?? []).map(type => ({ label: type.name, value: String(type.id) }));
    }

    /**
     * @property selectedProjectType
     * @type Object
     * @public
     */
    get selectedProjectType() {
        return this.stored(this.projectTypeOptions);
    }

    /**
     * @property selectedEventType
     * @type Object
     * @public
     */
    get selectedEventType() {
        return this.stored(this.eventTypeOptions);
    }

    /**
     * The option of the stored value, or the value itself as a stand-in when it is not among the options
     *
     * @method stored
     * @param {Array} options
     * @return {Object}
     * @private
     */
    stored(options) {
        if (this.args.value && typeof this.args.value === 'object') {
            return null;
        }
        let value = String(this.args.value ?? '');
        return value === '' ? null : options.find(option => option.value === value) ?? { label: value, value };
    }

    /**
     * @method pickOption
     * @param {Object} option
     * @public
     */
    @action pickOption(option) {
        this.change(option?.value ?? '');
    }

    /**
     * Sets the value of one input of a sub-process
     *
     * @method inputValue
     * @param {String} name
     * @param {Event} event
     * @public
     */
    @action inputValue(name, event) {
        this.change({ ...(this.args.value ?? {}), [name]: event.target.value });
    }

    /**
     * @method pickRowName
     * @param {Function} set the row's setter
     * @param {Event} event
     * @public
     */
    @action pickRowName(set, event) {
        set('name', event.target.value);
    }

    /**
     * @method pickRowTree
     * @param {Function} set the row's setter
     * @param {*} tree the edited expression tree
     * @public
     */
    @action pickRowTree(set, tree) {
        set('expr', tree);
    }

    /**
     * The payload paths, and the computed values (`vars.*`), an expression may read
     *
     * @property expressionPaths
     * @type Array
     * @public
     */
    get expressionPaths() {
        return (this.args.payloadFields ?? []).map(({ path }) => path);
    }

    /**
     * @method pickRowValue
     * @param {Function} set the row's setter
     * @param {Event} event
     * @public
     */
    @action pickRowValue(set, event) {
        set('value', event.target.value);
    }

    /**
     * The record fields a user task can ask for, as select options
     *
     * @property recordFields
     * @type Array
     * @public
     */
    get recordFields() {
        return recordFieldOptions(this.args.payloadFields);
    }

    /**
     * The options of a user task's When late switch
     *
     * @property escalationOptions
     * @type Array
     * @public
     */
    get escalationOptions() {
        return ESCALATIONS.map(value => ({ value, label: this.intl.t(`views.app.workflow.config.escalation_${value}`) }));
    }

    /**
     * The users as labels, for a list of users
     *
     * @property userLabels
     * @type Array
     * @public
     */
    get userLabels() {
        return (this.args.users ?? []).map(user => user.label);
    }

    /**
     * The labels of the users in the list setting
     *
     * @property selectedUserLabels
     * @type Array
     * @public
     */
    get selectedUserLabels() {
        let ids = (Array.isArray(this.args.value) ? this.args.value : []).map(String);
        return (this.args.users ?? []).filter(user => ids.includes(String(user.value))).map(user => user.label);
    }

    /**
     * Sets the list of users from the picked labels
     *
     * @method pickUsers
     * @param {Array} labels
     * @public
     */
    @action pickUsers(labels) {
        let users = this.args.users ?? [];
        let known = users.map(user => String(user.value));
        let kept = (Array.isArray(this.args.value) ? this.args.value : []).map(String).filter(id => !known.includes(id));
        let picked = users.filter(user => (labels ?? []).includes(user.label));
        this.change([...kept, ...picked.map(user => String(user.value))]);
    }

    /**
     * The option of a record field for a form row
     *
     * @method fieldOption
     * @param {String} name
     * @return {Object}
     * @public
     */
    @action fieldOption(name) {
        return this.recordFields.find(option => option.value === name) ?? (name ? { label: name, value: name } : null);
    }

    /**
     * @method pickRowField
     * @param {Function} set the row's setter
     * @param {Object} option the picked record field
     * @public
     */
    @action pickRowField(set, option) {
        set('field', option?.value ?? '');
    }

    /**
     * @method toggleRowRequired
     * @param {Function} set the row's setter
     * @param {Event} event
     * @public
     */
    @action toggleRowRequired(set, event) {
        set('required', event.target.checked);
    }

    /**
     * @method input
     * @param {Event} event
     * @public
     */
    @action input(event) {
        this.args.onChange(this.args.field.name, event.target.value);
    }

    /**
     * Appends an expression naming the picked payload path to the text
     *
     * @method insertExpression
     * @param {Object} option the picked path
     * @public
     */
    @action insertExpression(option) {
        if (!option?.value) {
            return;
        }
        let separator = this.text === '' || /\s$/.test(this.text) ? '' : ' ';
        this.args.onChange(this.args.field.name, `${this.text}${separator}${expressionOf(option.value)}`);
    }

    /**
     * @method pickPath
     * @param {Object} option
     * @public
     */
    @action pickPath(option) {
        this.args.onChange(this.args.field.name, option?.value ?? '');
    }

    /**
     * @method change
     * @param {*} value
     * @public
     */
    @action change(value) {
        if (this.args.locked) {
            return;
        }
        this.args.onChange(this.args.field.name, value);
    }
}
