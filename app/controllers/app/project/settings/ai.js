/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import ForbiddenError from 'prometheus/adapters/errors/forbidden-error';
import { objectAt } from 'prometheus/utils/array/object-at';
import AsyncResource from 'prometheus/utils/state/async-resource';
import {
    FIELD_ORDER,
    buildAgentOptions,
    diffRecordChanges,
    draftFromRecord,
    extractErrorMessages,
    isDraftDirty,
    mapProjectaiRefusal,
    validateDraft,
    validateField
} from 'prometheus/utils/project/ai-settings';

/**
 * Controller for Project Settings > AI (`app.project.settings.ai`).
 * Loads and saves the project's single Gaia `Projectai` record through a draft,
 * maps Gaia refusals into the fields, and handles stale acting agents when turning AI off.
 *
 * @class AppProjectSettingsAiController
 * @namespace Prometheus.Controllers
 * @module App.Project.Settings
 * @extends Controller
 */
export default class AppProjectSettingsAiController extends Controller {
    @service store;
    @service acl;
    @service intl;
    @service toasts;
    @service errorManager;

    /**
     * Async loader for the project's `Projectai` row and workspace agents (latest request wins).
     *
     * @property resource
     * @type AsyncResource
     * @public
     */
    resource = new AsyncResource({
        owner: this,
        load: (project) => this._fetchProjectAi(project)
    });

    /**
     * The current project record.
     *
     * @property project
     * @type Object|null
     * @public
     */
    @tracked project = null;

    /**
     * The project's saved `Projectai` record, or null when the project has none yet.
     *
     * @property record
     * @type Object|null
     * @public
     */
    @tracked record = null;

    /**
     * Agents belonging to the project's workspace.
     *
     * @property agents
     * @type Array
     * @public
     */
    @tracked agents = [];

    /**
     * Editable form values.
     *
     * @property draft
     * @type Object
     * @public
     */
    @tracked draft = draftFromRecord(null);

    /**
     * Per-field validation and Gaia refusal messages, keyed by attribute name.
     *
     * @property errors
     * @type Object
     * @public
     */
    @tracked errors = {};

    /**
     * Unmapped server error messages shown in the form-level danger callout.
     *
     * @property formErrors
     * @type Array<String>
     * @public
     */
    @tracked formErrors = [];

    /**
     * True while a create or update request is in flight for the current project session.
     *
     * @property saving
     * @type Boolean
     * @public
     */
    @tracked saving = false;

    /**
     * Focus request handed to the `focus-field` modifier when submit validation or Gaia refuses a field.
     *
     * @property focusRequest
     * @type Object|null
     * @public
     */
    @tracked focusRequest = null;

    /**
     * Monotonic counter incremented on project load and route reset so stale saves never write state.
     *
     * @property _sessionSeq
     * @type Number
     * @private
     */
    _sessionSeq = 0;

    /**
     * Monotonic counter for `focusRequest` so repeated invalid submits re-focus the same field.
     *
     * @property _focusSeq
     * @type Number
     * @private
     */
    _focusSeq = 0;

    /**
     * True while the project's AI settings are loading.
     *
     * @property isLoading
     * @type Boolean
     * @public
     */
    get isLoading() {
        return this.resource.isLoading;
    }

    /**
     * Error message when loading the project's AI settings failed.
     *
     * @property loadError
     * @type String|null
     * @public
     */
    get loadError() {
        if (!this.resource.error) {
            return null;
        }
        return extractErrorMessages(
            this.resource.error,
            this.intl.t('views.app.project.settings.ai.loadError')
        ).join(' ');
    }

    /**
     * ACL action needed to save (`create` when no Projectai row exists yet, `update` otherwise).
     *
     * @property writeAction
     * @type String
     * @public
     */
    get writeAction() {
        return this.record ? 'update' : 'create';
    }

    /**
     * Whether the current user may save AI settings for this project.
     *
     * @property canEdit
     * @type Boolean
     * @public
     */
    get canEdit() {
        return this.acl.checkAccess(`projectai.${this.writeAction}`);
    }

    /**
     * True when the user can view AI settings but cannot create or update them.
     *
     * @property isReadOnly
     * @type Boolean
     * @public
     */
    get isReadOnly() {
        return !this.canEdit;
    }

    /**
     * Workspace id of the current project, reading either the attribute or the belongsTo linkage.
     *
     * @property projectWorkspaceId
     * @type String|null
     * @public
     */
    get projectWorkspaceId() {
        let project = this.project;
        if (!project) {
            return null;
        }
        return project.workspaceId
            || (typeof project.belongsTo === 'function' ? project.belongsTo('workspace').id() : null)
            || null;
    }

    /**
     * True when the project does not belong to a workspace.
     *
     * @property hasNoWorkspace
     * @type Boolean
     * @public
     */
    get hasNoWorkspace() {
        return Boolean(this.project && !this.projectWorkspaceId);
    }

    /**
     * Options for the Acting agent `FieldRelate` picker, including a fallback option
     * if the saved acting agent is no longer in the workspace's agent list.
     *
     * @property agentOptions
     * @type Array<Object>
     * @public
     */
    get agentOptions() {
        return buildAgentOptions(
            this.agents,
            this.record?.agent,
            this.draft.agentId,
            this.intl.t('views.app.project.settings.ai.staleAgent')
        );
    }

    /**
     * Currently selected option in the Acting agent picker.
     *
     * @property selectedAgent
     * @type Object|null
     * @public
     */
    get selectedAgent() {
        if (!this.draft.agentId) {
            return null;
        }
        return this.agentOptions.find((option) => option.value === this.draft.agentId) ?? null;
    }

    /**
     * True when the draft differs from the saved record; checked by `navigationGuard`.
     *
     * @property isDirty
     * @type Boolean
     * @public
     */
    get isDirty() {
        return !this.isLoading && !this.loadError && isDraftDirty(this.record, this.draft);
    }

    get isEnabledDisabled() {
        return this.saving || !this._canEditField('enabled');
    }

    get isAgentDisabled() {
        return this.saving || !this._canEditField('agentId');
    }

    get isUserRequestsReadOnly() {
        return this.saving || !this._canEditField('userRequestsPerHour');
    }

    get isProjectRequestsReadOnly() {
        return this.saving || !this._canEditField('projectRequestsPerHour');
    }

    get isUserBudgetReadOnly() {
        return this.saving || !this._canEditField('userBudgetUsd');
    }

    get isProjectBudgetReadOnly() {
        return this.saving || !this._canEditField('projectBudgetUsd');
    }

    /**
     * Loads the project's `Projectai` record and workspace agents. Latest request wins.
     *
     * @method loadForProject
     * @param {Object|null} project
     * @return {Promise<void>}
     * @public
     */
    async loadForProject(project) {
        let sessionSeq = ++this._sessionSeq;
        this.project = project;
        this.saving = false;
        this.errors = {};
        this.formErrors = [];
        this.focusRequest = null;

        let result = await this.resource.run(project);

        if (this.isDestroying || this.isDestroyed || sessionSeq !== this._sessionSeq) {
            return;
        }

        if (this.resource.error) {
            this.errorManager.handleLoadError(this.resource.error, { moduleName: 'projectai' });
            this.record = null;
            this.agents = [];
            this.draft = draftFromRecord(null);
            return;
        }

        this.record = result?.record ?? null;
        this.agents = result?.agents ?? [];
        this.draft = draftFromRecord(this.record);
    }

    /**
     * Retries loading the current project's AI settings.
     *
     * @method reload
     * @public
     */
    @action reload() {
        return this.loadForProject(this.project);
    }

    /**
     * Toggles AI on or off in the draft.
     *
     * @method toggleEnabled
     * @param {Event} event
     * @public
     */
    @action toggleEnabled(event) {
        let enabled = Boolean(event?.target?.checked);
        this.draft = { ...this.draft, enabled };
        this.formErrors = [];

        if (!enabled && this.errors.agentId) {
            this.errors = { ...this.errors, agentId: undefined };
        }
    }

    /**
     * Sets or clears the acting agent in the draft.
     *
     * @method selectAgent
     * @param {Object|null} selection
     * @public
     */
    @action selectAgent(selection) {
        let agentId = selection?.value ? String(selection.value) : null;
        this.draft = { ...this.draft, agentId };
        this.formErrors = [];

        if (this.errors.agentId) {
            this.validateOne('agentId');
        }
    }

    /**
     * Updates one limit field in the draft.
     *
     * @method setLimit
     * @param {String} field
     * @param {Event|String} event
     * @public
     */
    @action setLimit(field, event) {
        let value = typeof event === 'string' ? event : (event?.target?.value ?? '');
        this.draft = { ...this.draft, [field]: value };
        this.formErrors = [];

        if (this.errors[field]) {
            this.validateOne(field);
        }
    }

    /**
     * Validates a single field and updates its inline error message.
     *
     * @method validateOne
     * @param {String} field
     * @public
     */
    @action validateOne(field) {
        let reason = validateField(field, this.draft);
        this.errors = {
            ...this.errors,
            [field]: reason ? this._validationMessage(reason) : undefined
        };
    }

    /**
     * Discards unsaved edits and clears errors.
     *
     * @method cancel
     * @public
     */
    @action cancel() {
        if (this.saving) {
            return;
        }
        this.draft = draftFromRecord(this.record);
        this.errors = {};
        this.formErrors = [];
    }

    /**
     * Validates the draft and creates or updates the project's single `Projectai` record.
     *
     * @method save
     * @return {Promise<void>}
     * @public
     */
    @action async save() {
        if (this.saving || !this.canEdit || !this.project) {
            return;
        }

        let { valid, errors: rawErrors, values } = validateDraft(this.draft);
        if (!valid) {
            let translated = Object.fromEntries(
                Object.entries(rawErrors).map(([field, reason]) => [field, this._validationMessage(reason)])
            );
            this.errors = translated;
            this.formErrors = [];
            this._requestFocusFirstInvalid(translated);
            return;
        }

        let saveSeq = this._sessionSeq;
        let targetRecord = this.record;
        let changes = targetRecord ? diffRecordChanges(targetRecord, values) : null;
        if (targetRecord && Object.keys(changes).length === 0) {
            this.draft = draftFromRecord(targetRecord);
            this.errors = {};
            this.formErrors = [];
            return;
        }

        this.saving = true;
        this.errors = {};
        this.formErrors = [];

        try {
            if (targetRecord) {
                for (let [key, value] of Object.entries(changes)) {
                    targetRecord[key] = value;
                }
                await targetRecord.save();

                if (this.isDestroying || this.isDestroyed || saveSeq !== this._sessionSeq) {
                    return;
                }

                this.draft = draftFromRecord(targetRecord);
            } else {
                let created = this.store.createRecord('projectai', {
                    projectId: String(this.project.id),
                    ...values
                });

                try {
                    await created.save();
                } catch (saveError) {
                    if (!created.isDestroying && !created.isDestroyed) {
                        created.unloadRecord();
                    }
                    throw saveError;
                }

                if (this.isDestroying || this.isDestroyed || saveSeq !== this._sessionSeq) {
                    return;
                }

                this.record = created;
                this.draft = draftFromRecord(created);
            }

            this.toasts.show({ kind: 'success', text: this.intl.t('views.app.project.settings.ai.saved') });
        } catch (error) {
            if (targetRecord && !targetRecord.isDestroying && !targetRecord.isDestroyed && targetRecord.hasDirtyAttributes) {
                targetRecord.rollbackAttributes();
            }

            if (this.isDestroying || this.isDestroyed || saveSeq !== this._sessionSeq) {
                return;
            }

            let mapped = mapProjectaiRefusal(error, this.intl.t('views.app.project.settings.ai.saveFailed'));
            this.errors = mapped.fields;
            this.formErrors = mapped.general;

            if (Object.keys(mapped.fields).length > 0) {
                this._requestFocusFirstInvalid(mapped.fields);
            }

            this.toasts.show({
                kind: 'error',
                text: mapped.general[0] ?? this.intl.t('views.app.project.settings.ai.saveFailed')
            });
        } finally {
            if (!this.isDestroying && !this.isDestroyed && saveSeq === this._sessionSeq) {
                this.saving = false;
            }
        }
    }

    /**
     * Clears state when leaving the route so stale requests and unsaved drafts never leak.
     *
     * @method resetPage
     * @public
     */
    resetPage() {
        ++this._sessionSeq;
        this.resource.reset();
        this.project = null;
        this.record = null;
        this.agents = [];
        this.draft = draftFromRecord(null);
        this.errors = {};
        this.formErrors = [];
        this.focusRequest = null;
        this.saving = false;
    }

    /**
     * Fetches the project's single `Projectai` record and (when permitted) its workspace's agents.
     *
     * @method _fetchProjectAi
     * @param {Object|null} project
     * @return {Promise<{record: Object|null, agents: Array}>}
     * @private
     */
    async _fetchProjectAi(project) {
        if (!project?.id) {
            return { record: null, agents: [] };
        }

        let projectaiPromise = this.store.query('projectai', {
            query: `((Projectai.projectId : ${project.id}))`,
            rels: 'agent',
            limit: 1
        });

        let workspaceId = project.workspaceId
            || (typeof project.belongsTo === 'function' ? project.belongsTo('workspace').id() : null)
            || null;

        let agentsPromise = workspaceId && this.acl.checkAccess('agent.read')
            ? this.store.query('agent', {
                query: `((Agent.workspaceId : ${workspaceId}))`,
                rels: 'user,sponsor',
                sort: 'Agent.name',
                order: 'asc',
                limit: 200
            }).then((rows) => rows.slice()).catch((error) => {
                if (error instanceof ForbiddenError) {
                    return [];
                }
                throw error;
            })
            : Promise.resolve([]);

        let [projectais, agents] = await Promise.all([projectaiPromise, agentsPromise]);

        return {
            record: objectAt(projectais, 0) ?? null,
            agents
        };
    }

    /**
     * Checks module write permission plus field-level ACL for one attribute.
     *
     * @method _canEditField
     * @param {String} field
     * @return {Boolean}
     * @private
     */
    _canEditField(field) {
        return this.canEdit && this.acl.canField('projectai', field, this.writeAction);
    }

    /**
     * Translates a client validation reason key into its user-facing error message.
     *
     * @method _validationMessage
     * @param {String} reason
     * @return {String}
     * @private
     */
    _validationMessage(reason) {
        return this.intl.t(`views.app.project.settings.ai.validation.${reason}`);
    }

    /**
     * Schedules focus on the first invalid control via the `focus-field` template modifier.
     *
     * @method _requestFocusFirstInvalid
     * @param {Object} errors
     * @private
     */
    _requestFocusFirstInvalid(errors) {
        let firstField = FIELD_ORDER.find((field) => Boolean(errors[field]));
        if (!firstField) {
            return;
        }
        this.focusRequest = {
            field: `projectai.${firstField}`,
            seq: ++this._focusSeq
        };
    }
}
