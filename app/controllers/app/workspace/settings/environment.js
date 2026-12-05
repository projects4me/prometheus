/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { action } from '@ember/object';
import AppController from 'prometheus/controllers/app';

/**
 * The controller of the Environment tab of the workspace Settings: binds and unbinds the runtime, the repositories are read only.
 *
 * @class WorkspaceSettingsEnvironmentController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends AppController
 */
export default class WorkspaceSettingsEnvironmentController extends AppController {
    @service intl;
    @service acl;
    @service mnemosyne;
    @service session;
    @service confirmPrompt;
    @service toasts;

    /**
     * The runtimes (service clients of kind runtime) the picker lists, set by the route
     *
     * @property runtimes
     * @type Serviceclient[]
     */
    @tracked runtimes = [];

    /**
     * The id of the runtime chosen in the picker
     *
     * @property selectedRuntimeId
     * @type String
     */
    @tracked selectedRuntimeId = null;

    /**
     * Gaia's refusal messages of the last save
     *
     * @property runtimeErrors
     * @type String[]
     */
    @tracked runtimeErrors = [];

    /**
     * Whether a save is running
     *
     * @property saving
     * @type Boolean
     */
    @tracked saving = false;

    /**
     * The options of the runtime picker
     *
     * @property runtimeOptions
     * @type Object[]
     */
    get runtimeOptions() {
        return this.runtimes.map((runtime) => ({ label: runtime.name, value: String(runtime.id) }));
    }

    /**
     * The picked option
     *
     * @property selectedRuntime
     * @type Object
     */
    get selectedRuntime() {
        return this.runtimeOptions.find((option) => option.value === String(this.selectedRuntimeId)) || null;
    }

    /**
     * Whether the user may change the binding: workspace.update and the right to read the service clients to pick from
     *
     * @property canBind
     * @type Boolean
     */
    get canBind() {
        return this.acl.checkAccess('workspace.update') && this.acl.checkAccess('serviceclient.read');
    }

    /**
     * Whether the workspace is bound to a runtime
     *
     * @property isBound
     * @type Boolean
     */
    get isBound() {
        return Boolean(this.boundRuntimeId);
    }

    /**
     * The id of the bound runtime, from the attribute or the relationship
     *
     * @property boundRuntimeId
     * @type String|null
     */
    get boundRuntimeId() {
        return this.model?.runtimeId || this.model?.belongsTo('runtime').id() || null;
    }

    /**
     * Whether Save is disabled: nothing picked, the pick is already bound, or a save is running
     *
     * @property saveDisabled
     * @type Boolean
     */
    get saveDisabled() {
        return this.saving || !this.selectedRuntimeId || String(this.selectedRuntimeId) === String(this.boundRuntimeId);
    }

    /**
     * Remembers the runtime picked in the picker
     *
     * @method selectRuntime
     * @param {Object} option `{ label, value }`, null when cleared
     */
    @action
    selectRuntime(option) {
        this.selectedRuntimeId = option?.value ?? null;
    }

    /**
     * Binds the workspace to the picked runtime.
     *
     * @method bind
     * @return {Promise}
     */
    @action
    bind() {
        return this.saveRuntime(this.selectedRuntimeId);
    }

    /**
     * Unbinds the runtime from the workspace.
     *
     * @method unbind
     * @return {Promise}
     */
    @action
    unbind() {
        return this.saveRuntime(null);
    }

    /**
     * PATCHes `runtimeId` of the workspace. Gaia validates it; a refusal restores the workspace and shows Gaia's
     * messages.
     *
     * @method saveRuntime
     * @param {String|null} runtimeId
     * @return {Promise}
     * @private
     */
    async saveRuntime(runtimeId) {
        if (this.saving) {
            return;
        }
        this.saving = true;
        this.runtimeErrors = [];
        let workspace = this.model;
        try {
            workspace.runtimeId = runtimeId ? String(runtimeId) : null;
            await workspace.save();
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            this.selectedRuntimeId = runtimeId;
        } catch (error) {
            workspace.rollbackAttributes();
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            let messages = (Array.isArray(error?.errors) ? error.errors : []).map((entry) => entry?.detail).filter(Boolean);
            this.runtimeErrors = messages.length ? messages : [this.intl.t('views.app.workspace.settings.environment.bindFailed')];
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.saving = false;
            }
        }
    }

    /**
     * The repositories of the workspace, set by the route
     *
     * @property repositories
     * @type Repository[]
     */
    @tracked repositories = [];

    /**
     * The project names by project id, set by the route
     *
     * @property projectNames
     * @type Object
     */
    @tracked projectNames = {};

    /**
     * The repositories as table rows, each with the name of its project or "Workspace" when it has none
     *
     * @property rows
     * @type Object[]
     */
    get rows() {
        let fallback = this.intl.t('views.app.workspace.settings.environment.workspace');
        return this.repositories.map((repository) => ({
            id: repository.id,
            name: repository.name,
            url: repository.url,
            baseBranch: repository.baseBranch,
            project: (repository.projectId && this.projectNames[repository.projectId]) || fallback,
            knowledge: this.knowledgeStatus.get(String(repository.id)) || null
        }));
    }

    /**
     * The state of the Mnemosyne status: idle, loading, loaded or unavailable
     *
     * @property knowledgeState
     * @type String
     */
    @tracked knowledgeState = 'idle';

    /**
     * Mnemosyne's status by repository id, as the mnemosyne service returns it
     *
     * @property knowledgeStatus
     * @type Map
     */
    @tracked knowledgeStatus = new Map();

    /**
     * Whether the Mnemosyne column shows: only when a Mnemosyne URL is configured
     *
     * @property showKnowledge
     * @type Boolean
     */
    get showKnowledge() {
        return this.mnemosyne.available;
    }

    /**
     * Loads the Mnemosyne status of the workspace's repositories, once on entry and again on Retry. Nothing is
     * requested without a Mnemosyne URL; a failure leaves the column in the unavailable state.
     *
     * @method loadKnowledge
     * @return {Promise}
     */
    @action
    async loadKnowledge() {
        let workspace = this.model;
        if (!this.showKnowledge || !workspace) {
            this.knowledgeState = 'idle';
            return;
        }
        this.knowledgeState = 'loading';
        try {
            let status = await this.mnemosyne.repositoryStatus(workspace.id);
            if (this.isDestroying || this.isDestroyed || this.model !== workspace) {
                return;
            }
            this.knowledgeStatus = status;
            this.knowledgeState = 'loaded';
        } catch (error) {
            if (this.isDestroying || this.isDestroyed || this.model !== workspace) {
                return;
            }
            if (error?.code === 'unauthorized') {
                this.session.invalidate();
                return;
            }
            this.knowledgeState = 'unavailable';
        }
    }

    /**
     * The row whose Set / Replace credential dialog is open
     *
     * @property credentialRow
     * @type Object|null
     */
    @tracked credentialRow = null;

    /**
     * Whether the user may manage credentials: Mnemosyne answers, the status is loaded and workspace.update. Mnemosyne
     * enforces who may write; this only hides the actions.
     *
     * @property canManageCredentials
     * @type Boolean
     */
    get canManageCredentials() {
        return this.showKnowledge && this.knowledgeState === 'loaded' && this.acl.checkAccess('workspace.update');
    }

    /**
     * Opens the Set / Replace credential dialog of a row
     *
     * @method openCredential
     * @param {Object} row
     */
    @action
    openCredential(row) {
        this.credentialRow = row;
    }

    /**
     * Closes the credential dialog
     *
     * @method closeCredential
     */
    @action
    closeCredential() {
        this.credentialRow = null;
    }

    /**
     * Shows a saved credential on its row without reloading the table
     *
     * @method credentialSaved
     * @param {Object} result `{ updatedAt }`
     */
    @action
    credentialSaved({ updatedAt }) {
        if (this.credentialRow) {
            this.setCredentialStatus(this.credentialRow.id, { set: true, updatedAt });
        }
    }

    /**
     * Asks to confirm and removes a repository's credential; the row then shows "No credential".
     *
     * @method removeCredential
     * @param {Object} row
     * @return {Promise}
     */
    @action
    async removeCredential(row) {
        let confirmed = await this.confirmPrompt.ask({
            message: 'views.app.workspace.settings.environment.credential.removeMessage',
            messageParams: { name: row.name },
            confirmLabel: 'views.app.workspace.settings.environment.credential.removeConfirm',
            closeLabel: 'global.form.cancel'
        });
        if (!confirmed || this.isDestroying || this.isDestroyed) {
            return;
        }
        try {
            await this.mnemosyne.removeCredential(row.id);
        } catch (error) {
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            let code = error?.code === 'forbidden' ? 'forbidden' : 'unavailable';
            this.toasts.show({ kind: 'error', text: this.intl.t(`views.app.workspace.settings.environment.credential.error.${code}`) });
            return;
        }
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.setCredentialStatus(row.id, { set: false, updatedAt: null });
        this.toasts.show({ kind: 'ok', text: this.intl.t('views.app.workspace.settings.environment.credential.removed', { name: row.name }) });
    }

    /**
     * Replaces the credential part of one repository's status
     *
     * @method setCredentialStatus
     * @param {String} repositoryId
     * @param {Object} credential `{ set, updatedAt }`
     * @private
     */
    setCredentialStatus(repositoryId, credential) {
        let status = new Map(this.knowledgeStatus);
        let current = status.get(String(repositoryId));
        let index = current?.index || { indexedAt: null, indexedCommit: null, lastBuild: null };
        status.set(String(repositoryId), { ...current, credential, index });
        this.knowledgeStatus = status;
    }

    /**
     * The name of the runtime the workspace is bound to, empty when it has none
     *
     * @property runtimeName
     * @type String
     */
    get runtimeName() {
        return this.model?.runtime?.get('name') || '';
    }

    /**
     * The kind (client) of the runtime the workspace is bound to
     *
     * @property runtimeKind
     * @type String
     */
    get runtimeKind() {
        return this.model?.runtime?.get('kind') || '';
    }

    /**
     * The columns of the Repositories table
     *
     * @property columns
     * @type Array
     */
    get columns() {
        let t = (key) => this.intl.t(`views.app.workspace.settings.environment.${key}`);
        let columns = [
            { key: 'name', label: t('name') },
            { key: 'url', label: t('url') },
            { key: 'baseBranch', label: t('baseBranch') },
            { key: 'project', label: t('project') }
        ];
        if (this.showKnowledge) {
            columns.push({ key: 'knowledge', label: t('knowledge.column'), help: t('knowledge.columnHelp') });
        }
        return columns;
    }
}
