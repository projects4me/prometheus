/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PrometheusCreateController from 'prometheus/controllers/prometheus/create';
import { inject as controller } from '@ember/controller';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { scopeOptions, searchScopes } from 'prometheus/utils/agent-scopes';

/**
 * The models the agent runtime can be set to.
 *
 * @constant MODELS
 * @type Array
 */
const MODELS = ['haiku', 'sonnet', 'opus'];

/**
 * How the agent's tool calls are approved.
 *
 * @constant PERMISSION_MODES
 * @type Array
 */
const PERMISSION_MODES = ['default', 'acceptEdits', 'auto', 'plan'];

/**
 * The controller to create and edit an agent. It owns the form state: the workspace the agent belongs to (chosen
 * on create, fixed afterwards; Gaia makes the agent a member of every project of it), the model selects that read
 * and write `modelConfig`, and the access selections (roles, active) that become the agent user's role assignments
 * and status, saved after the agent itself.
 *
 * @class AppAgentCreateController
 * @namespace Prometheus.Controllers
 * @module App.Agent
 * @extends PrometheusCreateController
 */
export default class AppAgentCreateController extends PrometheusCreateController {
    /**
     * Validation rules of the form: `agentForm` on create, `agentEditForm` on edit, where the workspace can't change
     * (an agent from before workspaces may have none).
     *
     * @property metadata
     * @type Object
     */
    metadata = {
        sections: [
            {
                name: 'agentForm',
                fields: [
                    { name: 'name', validations: { default: { type: 'string', rules: [{ name: 'required' }] } } },
                    { name: 'email', validations: { default: { type: 'string', rules: [{ name: 'required' }, { name: 'email' }] } } },
                    { name: 'purpose', validations: { default: { type: 'string', rules: [] } } },
                    { name: 'workspaceId', validations: { default: { type: 'string', rules: [{ name: 'required' }] } } }
                ]
            },
            {
                name: 'agentEditForm',
                fields: [
                    { name: 'name', validations: { default: { type: 'string', rules: [{ name: 'required' }] } } },
                    { name: 'email', validations: { default: { type: 'string', rules: [{ name: 'required' }, { name: 'email' }] } } },
                    { name: 'purpose', validations: { default: { type: 'string', rules: [] } } }
                ]
            }
        ]
    };

    module = 'agent';
    showFieldInfo = true;

    /**
     * The `workspace` query param: the workspace a new agent starts in.
     *
     * @property queryParams
     * @type Array
     */
    queryParams = ['workspace'];

    /**
     * @property workspace
     * @type String
     */
    @tracked workspace = null;

    constructor() {
        super(...arguments);
        this.setupSchema();
    }

    @controller('app') appController;

    /**
     * The roles to choose from, as `{label, value}`.
     *
     * @property rolesList
     * @type Array
     */
    @tracked rolesList = [];

    /**
     * The workspaces to choose from, as `{label, value}`.
     *
     * @property workspacesList
     * @type Array
     */
    @tracked workspacesList = [];

    /**
     * The service clients that may serve the agent in place of its workspace's runtime, as `{label, value}`: the
     * active ones, and the one the agent is bound to even when it is no longer active.
     *
     * @property runtimesList
     * @type Array
     */
    @tracked runtimesList = [];

    /**
     * The roles chosen for the agent's user.
     *
     * @property selectedRoles
     * @type Array
     */
    @tracked selectedRoles = [];

    /**
     * Whether the agent's user is active.
     *
     * @property active
     * @type Boolean
     */
    @tracked active = true;

    /**
     * Whether the agent is the AI agent of every project of its workspace; written to the agent on save.
     *
     * @property aiAllProjects
     * @type Boolean
     */
    @tracked aiAllProjects = false;

    /**
     * The delegation scopes chosen for the agent, as `{label, value}`.
     *
     * @property selectedScopes
     * @type Array
     */
    @tracked selectedScopes = [];

    /**
     * The model for the three model selects.
     *
     * @property modelConfig
     * @type Object
     */
    @tracked modelConfig = {};

    /**
     * The role assignments the agent's user has already (edit only).
     *
     * @property current
     * @type Object
     */
    current = { userroles: [] };

    /**
     * Whether this form edits an existing agent.
     *
     * @property isEdit
     * @type Boolean
     */
    get isEdit() {
        return !this.model?.isNew;
    }

    /**
     * The users the sponsor can be picked from.
     *
     * @property usersList
     * @type Array
     */
    get usersList() {
        return this.appController.usersList;
    }

    /**
     * @property modelOptions
     * @type Array
     */
    get modelOptions() {
        return MODELS.map((value) => ({ label: value, value }));
    }

    /**
     * @property permissionModeOptions
     * @type Array
     */
    get permissionModeOptions() {
        return PERMISSION_MODES.map((value) => ({ label: value, value }));
    }

    /**
     * The delegation scope suggestions.
     *
     * @property scopeOptions
     * @type Array
     */
    scopeOptions = scopeOptions();

    /**
     * Fills the form from the route's data.
     *
     * @method setupForm
     * @param {Object} options the `workspaces`, `roles` and `runtimes` to choose from
     * @param {Object} current the `userroles` the user has already
     */
    setupForm(options, current) {
        this.current = { userroles: current.userroles ?? [] };
        this.rolesList = options.roles;
        this.workspacesList = options.workspaces;
        this.runtimesList = this.toRuntimeOptions(options.runtimes ?? []);
        this.selectedRoles = this.rolesList.filter((role) => this.current.userroles.some((userrole) => userrole.roleId === role.value));
        if (this.model.isNew && !this.workspacesList.some((workspace) => workspace.value === this.model.workspaceId)) {
            this.model.workspaceId = '';
        }
        this.modelConfig = { ...this.model.config };
        this.selectedScopes = (this.model.delegationScopes ?? []).map((value) => ({ label: value, value }));
        this.active = this.model.isNew ? true : this.model.isActive;
        this.aiAllProjects = Boolean(this.model.aiAllProjects);
        this.message = {};
    }

    /**
     * The service clients as select options, sorted by name: the active ones and the agent's own. A binding the list
     * doesn't hold (it failed to load) stays as an option of its own, so the form never shows a bound agent as unbound.
     *
     * @method toRuntimeOptions
     * @param {Array} clients the service clients of kind runtime or ares
     * @return {Array} `{ label, value }` options
     */
    toRuntimeOptions(clients) {
        let boundId = this.model.runtimeId ? String(this.model.runtimeId) : null;
        let options = clients
            .filter((client) => client.status === 'active' || String(client.id) === boundId)
            .map((client) => ({ label: client.name, value: String(client.id) }))
            .sort((a, b) => (a.label ?? '').localeCompare(b.label ?? '', undefined, { sensitivity: 'base' }));
        if (boundId && !options.some((option) => option.value === boundId)) {
            options.unshift({ label: this.intl.t('views.app.agent.form.runtimeUnlisted'), value: boundId });
        }
        return options;
    }

    /**
     * Binds the agent to a service client, or to none (its workspace's runtime) when the select is cleared.
     *
     * @method selectRuntime
     * @param {Object} option the chosen option, null when cleared
     */
    @action selectRuntime(option) {
        this.model.runtimeId = option ? option.value : null;
    }

    /**
     * Sets one of the three model selects.
     *
     * @method selectModel
     * @param {String} key `simple`, `complex` or `escalation`
     * @param {Object} option the chosen option
     */
    @action selectModel(key, option) {
        this.modelConfig = { ...this.modelConfig, [key]: option.value };
    }

    /**
     * Searches the scope suggestions; the typed text is offered as an entry of its own.
     *
     * @method searchScopes
     * @param {String} term what the user typed
     * @return {Array} the options
     */
    @action searchScopes(term) {
        return searchScopes(this.scopeOptions, term);
    }

    /**
     * @method selectScopes
     * @param {Array} scopes the chosen scopes
     */
    @action selectScopes(scopes) {
        this.selectedScopes = scopes;
    }

    /**
     * @method selectRoles
     * @param {Array} roles the chosen roles
     */
    @action selectRoles(roles) {
        this.selectedRoles = roles;
    }

    /**
     * @method toggleActive
     * @param {Event} event the change event of the checkbox
     */
    @action toggleActive(event) {
        this.active = event.target.checked;
    }

    /**
     * Makes the agent the AI agent of every project of its workspace, or not; Gaia applies it when the agent is saved.
     *
     * @method toggleAiAllProjects
     * @param {Event} event the change event of the checkbox
     */
    @action toggleAiAllProjects(event) {
        this.aiAllProjects = event.target.checked;
    }

    /**
     * Writes the model config, scopes, AI for all projects and, for a new agent, the account status into the record
     * before it is saved.
     *
     * @method beforeSave
     * @param {Prometheus.Models.Agent} model the agent
     */
    beforeSave(model) {
        model.set('modelConfig', { ...this.modelConfig });
        model.set('delegationScopes', this.selectedScopes.map((scope) => scope.value));
        model.set('aiAllProjects', this.aiAllProjects);
        if (model.isNew) {
            model.set('accountStatus', this.active ? 'active' : 'inactive');
        }
    }

    /**
     * Saves what lives on the agent's user: its status and role assignments. Its project memberships come from
     * its workspace, in Gaia. When a step fails it rejects with the names of the failed steps in `failedSteps` and the first failure in `cause`.
     *
     * @method afterSave
     * @param {Prometheus.Models.Agent} agent the saved agent
     * @return {Promise}
     */
    async afterSave(agent) {
        let userId = agent.userId;
        let status = this.active ? 'active' : 'inactive';
        let steps = {};

        if (agent.user && agent.user.accountStatus !== status) {
            agent.user.set('accountStatus', status);
            steps.status = [agent.user.save()];
        }
        steps.roles = this.syncMembers('userrole', 'roleId', this.selectedRoles, this.current.userroles, userId);

        let names = Object.keys(steps);
        let results = await Promise.all(names.map((name) => Promise.allSettled(steps[name])));
        let failedSteps = names.filter((name, index) => results[index].some((result) => result.status === 'rejected'));

        if (failedSteps.length) {
            let cause = results.flat().find((result) => result.status === 'rejected').reason;
            throw Object.assign(new Error('afterSave failed'), { failedSteps, cause });
        }
    }

    /**
     * Makes the user's records of one kind match the selection: creates the added ones, deletes the removed ones.
     *
     * @method syncMembers
     * @param {String} modelName `userrole`
     * @param {String} field the attribute holding the chosen id
     * @param {Array} selected the chosen options
     * @param {Array} existing the records the user has
     * @param {String} userId the agent's user
     * @return {Array<Promise>}
     */
    syncMembers(modelName, field, selected, existing, userId) {
        let chosen = selected.map((option) => option.value);
        let added = chosen.filter((id) => !existing.some((record) => record[field] === id));
        let removed = existing.filter((record) => !chosen.includes(record[field]));

        return [
            ...added.map((id) => this.store.createRecord(modelName, { userId, [field]: id }).save()),
            ...removed.map((record) => record.destroyRecord())
        ];
    }

    /**
     * Saves the agent; when Gaia refuses it (no workspace, a workspace the user may not add agents to) the refusal
     * is shown, since the base save reports nothing.
     *
     * @method _save
     * @param {Prometheus.Models.Agent} model the agent
     * @param {Function} resolve resolves the save
     * @param {Function} reject rejects the save
     * @param {Boolean} showDefaultSuccessMessage whether to show the success message
     * @return {Promise}
     * @private
     */
    _save(model, resolve, reject, showDefaultSuccessMessage = true) {
        return super._save(model, resolve, (error) => {
            this.toasts.show({ text: this.saveErrorMessage(error), kind: 'error', duration: 5000 });
            reject(error);
        }, showDefaultSuccessMessage);
    }

    /**
     * Gaia's reason for refusing the save: a 403 carries it as text, a 422 as the detail of its first error.
     *
     * @method saveErrorMessage
     * @param {Object} error the adapter error
     * @return {String}
     */
    saveErrorMessage(error) {
        if (typeof error?.errors === 'string' && error.errors) {
            return error.errors;
        }
        let detail = Array.isArray(error?.errors) ? error.errors[0]?.detail : null;
        return typeof detail === 'string' && detail ? detail : this.intl.t('views.app.agent.saveFailed');
    }

    /**
     * @method getSuccessMessage
     * @param {Prometheus.Models.Agent} agent the saved agent
     * @return {String}
     */
    getSuccessMessage(agent) {
        return this.intl.t('views.app.agent.saved', { name: agent.name, htmlSafe: true });
    }

    /**
     * @method getAfterSaveErrorMessage
     * @param {Prometheus.Models.Agent} agent the saved agent
     * @param {Object} error the error with the `failedSteps` of `afterSave`
     * @return {String}
     */
    getAfterSaveErrorMessage(agent, error) {
        let failedSteps = error?.failedSteps ?? [];
        if (!failedSteps.length) {
            return super.getAfterSaveErrorMessage(agent, error);
        }
        let steps = failedSteps.map((step) => this.intl.t(`views.app.agent.saveStep.${step}`)).join(', ');
        return this.intl.t('views.app.agent.savedWithErrors', { name: agent.name, steps });
    }

    /**
     * @method navigateToSuccess
     * @param {Prometheus.Models.Agent} agent the saved agent
     */
    navigateToSuccess(agent) {
        this.router.transitionTo('app.agent.page', agent.id);
    }

    /**
     * @method afterCancel
     */
    afterCancel() {
        if (this.isEdit) {
            this.router.transitionTo('app.agent.page', this.model.id);
        } else {
            this.router.transitionTo('app.agent.index');
        }
    }
}
