/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import _ from 'lodash';
import PrometheusCreateController from 'prometheus/controllers/prometheus/create';
import { workspaceCreateMetadata } from 'prometheus/utils/workspace/create-metadata';

/**
 * The controller of the Settings tab of the workspace pages: saves the workspace details and deletes an empty
 * workspace after confirmation.
 *
 * @class WorkspaceSettingsDeleteController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends PrometheusCreateController
 */
export default class WorkspaceSettingsDeleteController extends PrometheusCreateController {
    layoutName = 'edit';

    /**
     * The fields of the form and their validations
     *
     * @property metadata
     * @type Object
     * @protected
     */
    metadata = workspaceCreateMetadata();

    /**
     * The module of the form
     *
     * @property module
     * @type String
     * @protected
     */
    module = 'workspace';

    constructor() {
        super(...arguments);
        this.setupSchema();
    }

    /**
     * Saves the record. When Gaia refuses it, the error is shown on the form and the input is kept.
     *
     * @method _save
     * @param {Workspace} model
     * @param {Function} resolve
     * @param {Function} reject
     * @param {boolean} showDefaultSuccessMessage
     * @return {Promise}
     * @private
     */
    _save(model, resolve, reject, showDefaultSuccessMessage = true) {
        return model
            .save()
            .then(
                (data) => {
                    if (isDestroying(this) || isDestroyed(this)) {
                        resolve();
                        return;
                    }
                    return this._finishSave(data, showDefaultSuccessMessage)
                        .catch((error) => Logger.error('WorkspaceSettingsDeleteController::_finishSave failed', error))
                        .then(() => resolve());
                },
                (error) => {
                    if (isDestroying(this) || isDestroyed(this)) {
                        reject();
                        return;
                    }
                    this.showGaiaError(error);
                    reject();
                }
            );
    }

    /**
     * Shows Gaia's error message under the short code field, or the name field when the error names it.
     *
     * @method showGaiaError
     * @param {Object} error
     * @protected
     */
    showGaiaError(error) {
        let first = Array.isArray(error?.errors) ? (error.errors[0] ?? {}) : {};
        let detail =
            (typeof error?.errors === 'string' && error.errors.trim()) ||
            first.detail ||
            first.title ||
            this.intl.t('views.app.workspace.form.saveFailed');
        let pointer = String(first.source?.pointer ?? '');
        let field = pointer.endsWith('/name') ? 'name' : 'shortCode';
        _.set(this.message, `workspaceCreate.${field}`, detail);
        this.message = { ...this.message };
    }

    /**
     * The success message
     *
     * @method getSuccessMessage
     * @param {Workspace} model
     * @return {String}
     */
    getSuccessMessage(model) {
        return this.intl.t('views.app.workspace.form.saved', { name: model.get('name') });
    }

    /**
     * Goes to the Overview of the saved workspace
     *
     * @method navigateToSuccess
     * @param {Workspace} model
     */
    navigateToSuccess(model) {
        this.router.transitionTo('app.workspace', model.shortCode);
    }

    /**
     * Whether the user has typed anything worth confirming a cancel for
     *
     * @method hasChanged
     * @param {Workspace} model
     * @return {boolean}
     * @protected
     */
    hasChanged(model) {
        return _.size(model.changedAttributes()) > 0;
    }

    /**
     * Whether the delete confirmation is open
     *
     * @property confirmingDelete
     * @type Boolean
     */
    @tracked confirmingDelete = false;

    /**
     * The messages of Gaia's refusal to delete the workspace, empty when there is none
     *
     * @property deleteErrors
     * @type String[]
     */
    @tracked deleteErrors = [];

    /**
     * Whether the workspace has projects, which blocks deleting it
     *
     * @property hasProjects
     * @type Boolean
     */
    get hasProjects() {
        return (this.model?.projectCount ?? 0) > 0;
    }

    /**
     * Opens the delete confirmation
     *
     * @method openDelete
     */
    @action
    openDelete() {
        if (this.hasProjects) {
            return;
        }
        this.deleteErrors = [];
        this.confirmingDelete = true;
    }

    /**
     * Closes the delete confirmation
     *
     * @method closeDelete
     */
    @action
    closeDelete() {
        this.confirmingDelete = false;
    }

    /**
     * Deletes the workspace and goes to the workspaces list. When Gaia refuses, its messages are shown in the
     * confirmation, which stays open.
     *
     * @method deleteWorkspace
     * @return {Promise<Boolean>} whether it was deleted, which closes the confirmation
     */
    @action
    async deleteWorkspace() {
        let workspace = this.model;
        try {
            await workspace.destroyRecord();
        } catch (error) {
            workspace.rollbackAttributes();
            if (isDestroying(this) || isDestroyed(this)) {
                return false;
            }
            let messages = (Array.isArray(error?.errors) ? error.errors : []).map((entry) => entry?.detail).filter(Boolean);
            this.deleteErrors = messages.length ? messages : [this.intl.t('views.app.workspace.delete.failed')];
            return false;
        }
        if (isDestroying(this) || isDestroyed(this)) {
            return true;
        }
        this.confirmingDelete = false;
        this.router.transitionTo('app.workspaces');
        return true;
    }

    /**
     * Goes back to the Overview of the workspace, dropping the unsaved changes
     *
     * @method afterCancel
     * @param {Workspace} model
     * @protected
     */
    afterCancel(model) {
        let shortCode = model.shortCode;
        model.rollbackAttributes();
        this.router.transitionTo('app.workspace', shortCode);
    }
}
