/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';

/**
 * Manages the store lifecycle of creating a workspace for `Workspace::CreateDialog`: creates a draft record,
 * normalizes and saves it through Ember Data, translates Gaia's refusal messages, and rolls back unsaved
 * drafts safely.
 *
 * @class WorkspaceCreateService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class WorkspaceCreateService extends Service {
    @service store;
    @service intl;

    /**
     * Creates a new unsaved workspace draft in the store.
     *
     * @method createDraft
     * @return {Workspace}
     */
    createDraft() {
        return this.store.createRecord('workspace');
    }

    /**
     * Whether a workspace draft is still eligible to be saved.
     *
     * @method canSave
     * @param {Workspace|null} workspace
     * @return {Boolean}
     */
    canSave(workspace) {
        return Boolean(
            workspace &&
            workspace.isNew &&
            !workspace.isSaving &&
            !workspace.isDeleted &&
            !workspace.isDestroying &&
            !workspace.isDestroyed
        );
    }

    /**
     * Trims leading/trailing whitespace on Name and Short code and saves the workspace draft through the store.
     *
     * @method save
     * @param {Workspace} workspace
     * @return {Promise<String[]>} Gaia's refusal messages, empty when the workspace was saved
     */
    async save(workspace) {
        if (typeof workspace.name === 'string') {
            workspace.name = workspace.name.trim();
        }
        if (typeof workspace.shortCode === 'string') {
            workspace.shortCode = workspace.shortCode.trim();
        }

        try {
            await workspace.save();
        } catch (error) {
            return this.messagesOf(error);
        }
        return [];
    }

    /**
     * Rolls back an unsaved workspace draft if it is not currently in flight or already torn down.
     *
     * @method discardDraft
     * @param {Workspace|null} workspace
     */
    discardDraft(workspace) {
        if (this.canSave(workspace)) {
            workspace.rollbackAttributes();
        }
    }

    /**
     * Extracts user-facing error messages from a rejected save error, handling both JSON:API error arrays
     * and string `error.errors` payloads (e.g. 403 ForbiddenError), while filtering out Ember Data's generic
     * adapter failure detail so callers show the localized fallback instead.
     *
     * @method messagesOf
     * @param {Error} error
     * @return {String[]}
     */
    messagesOf(error) {
        if (typeof error?.errors === 'string' && error.errors && error.errors !== 'Adapter operation failed') {
            return [error.errors];
        }

        let entries = Array.isArray(error?.errors) ? error.errors : [];
        let messages = entries
            .map((entry) => entry?.detail)
            .filter((detail) => Boolean(detail) && detail !== 'Adapter operation failed');
        return messages.length ? messages : [this.intl.t('views.app.workspace.form.saveFailed')];
    }
}
