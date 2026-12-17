/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { buildWorkspaceCreateSchema } from 'prometheus/utils/workspace/create-metadata';
import YupFormValidator from 'prometheus/utils/yup/form-validator';

/**
 * The New workspace modal dialog: renders the shared `Workspace::DetailsFields` inside an `AppUi::Modal`,
 * delegates validation to `YupFormValidator` (`workspaceCreate`), delegates draft creation, save and
 * rollback to `workspace-create`, and notifies the caller via `@onCreated(workspace)`. A failed save
 * displays the error in the dialog and preserves what was typed; Cancel, Esc and teardown roll back the
 * unsaved draft record.
 *
 * @class WorkspaceCreateDialogComponent
 * @namespace Prometheus.Components.Workspace
 * @extends Component
 */
export default class WorkspaceCreateDialogComponent extends Component {
    @service workspaceCreate;
    @service intl;

    /**
     * Whether submit validation has run at least once so untouched invalid fields show their messages.
     *
     * @property validated
     * @type Boolean
     * @public
     */
    @tracked validated = false;

    /**
     * Error messages from a failed save.
     *
     * @property errors
     * @type String[]
     * @public
     */
    @tracked errors = [];

    /**
     * Whether a submit is currently in flight; fields are disabled and a second submit meanwhile is dropped.
     *
     * @property saving
     * @type Boolean
     * @public
     */
    @tracked saving = false;

    /**
     * The new workspace record edited by the dialog.
     *
     * @property workspace
     * @type WorkspaceModel
     * @public
     */
    workspace = null;

    /**
     * Form validator for the `workspaceCreate` section.
     *
     * @property validator
     * @type YupFormValidator
     * @private
     */
    validator = null;

    /**
     * Callback registered by `Workspace::DetailsFields` to focus a named field when validation fails.
     *
     * @property focusFieldCallback
     * @type Function|null
     * @private
     */
    focusFieldCallback = null;

    constructor() {
        super(...arguments);
        this.workspace = this.workspaceCreate.createDraft();
        this.validator = new YupFormValidator('workspaceCreate', buildWorkspaceCreateSchema(), this.intl);
    }

    /**
     * Per-field validation messages exposed to `Workspace::DetailsFields`.
     *
     * @property message
     * @type Object
     * @public
     */
    get message() {
        return this.validator.message;
    }

    /**
     * Whether the component is tearing down or already destroyed.
     *
     * @property gone
     * @type Boolean
     * @private
     */
    get gone() {
        return isDestroying(this) || isDestroyed(this);
    }

    /**
     * Manager select options supplied by the caller.
     *
     * @property usersList
     * @type Object[]
     * @public
     */
    get usersList() {
        return this.args.usersList ?? [];
    }

    /**
     * Stores the field-focus callback provided by `Workspace::DetailsFields`.
     *
     * @method registerFocusField
     * @param {Function|null} callback
     * @public
     */
    @action
    registerFocusField(callback) {
        this.focusFieldCallback = callback;
    }

    /**
     * Sets the chosen manager on the workspace draft.
     *
     * @method selectManager
     * @param {Object|null} option `{ label, value }`
     * @public
     */
    @action
    selectManager(option) {
        if (this.errors.length > 0) {
            this.errors = [];
        }
        this.workspace.managerId = option?.value ?? null;
    }

    /**
     * Clears a stale save error when the user edits a field and re-validates touched or submitted fields live.
     *
     * @method onFieldInput
     * @param {String} fieldName
     * @param {Event} event
     * @public
     */
    @action
    onFieldInput(fieldName, event) {
        if (this.errors.length > 0) {
            this.errors = [];
        }
        if (this.validated || this.validator.isTouched(fieldName)) {
            this.validateField('workspaceCreate', {
                name: fieldName,
                model: { [fieldName]: event?.target?.value }
            });
        }
    }

    /**
     * Validates a single field against the `workspaceCreate` schema.
     *
     * @method validateField
     * @param {String} schemaName
     * @param {Object} field
     * @public
     */
    @action
    async validateField(schemaName, field) {
        if (schemaName !== 'workspaceCreate' || !field?.name) {
            return;
        }
        await this.validator.validateField(field.name, field.model ?? this.workspace, () => this.gone);
    }

    /**
     * Validates and saves the new workspace. Resolves `true` on success (which closes the modal) and `false` on
     * validation or save failure (keeping the modal open and typed values intact).
     *
     * @method create
     * @return {Promise<Boolean>}
     * @public
     */
    @action
    async create() {
        if (this.saving || !this.workspaceCreate.canSave(this.workspace)) {
            return false;
        }
        this.saving = true;
        this.errors = [];
        this.validated = true;

        try {
            let firstInvalid = await this.validator.validateAll(this.workspace, () => this.gone);
            if (this.gone) {
                return false;
            }
            if (firstInvalid) {
                this.focusFieldCallback?.(firstInvalid);
                return false;
            }

            let errors = await this.workspaceCreate.save(this.workspace);
            if (errors.length > 0) {
                if (this.gone) {
                    this.workspaceCreate.discardDraft(this.workspace);
                } else {
                    this.errors = errors;
                }
                return false;
            }

            if (this.gone) {
                return true;
            }

            try {
                await this.args.onCreated?.(this.workspace);
            } catch (error) {
                // The workspace is already saved; log the follow-up error and still close so a second submit cannot duplicate it.
                Logger.error('WorkspaceCreateDialogComponent::create onCreated failed', error);
            }
            return true;
        } finally {
            if (!this.gone) {
                this.saving = false;
            }
        }
    }

    /**
     * Rolls back an unsaved draft record and tells the caller the dialog closed.
     *
     * @method close
     * @public
     */
    @action
    close() {
        this.workspaceCreate.discardDraft(this.workspace);
        this.args.onClose?.();
    }

    /**
     * Ensures an unsaved draft is rolled back if the caller unmounts the dialog directly.
     *
     * @method willDestroy
     * @public
     */
    willDestroy() {
        super.willDestroy(...arguments);
        this.workspaceCreate.discardDraft(this.workspace);
    }
}
