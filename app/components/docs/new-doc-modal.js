/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import AppComponent from '../app';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';

const MAX_TITLE = 255;

/**
 * The New doc dialog of the Docs module: one required Title field in an AppUi::Modal. Create saves a doc of the
 * current project owned by the current user, then calls @onCreated with it and closes. When Gaia refuses, the new
 * record is unloaded and Gaia's message is shown in the dialog, which stays open. The modal drops a second submit
 * while one is pending.
 *
 * @class DocsNewDocModalComponent
 * @namespace Prometheus.Components
 * @extends AppComponent
 *
 * @example
 * <Docs::NewDocModal @onCreated={{this.created}} @onClose={{this.close}} />
 */
export default class DocsNewDocModalComponent extends AppComponent {
    @service store;
    @service currentUser;

    /**
     * The text of the Title field
     *
     * @property title
     * @type String
     * @public
     */
    @tracked title = '';

    /**
     * Whether Create was pressed once, so the validation message may show
     *
     * @property submitted
     * @type Boolean
     * @private
     */
    @tracked submitted = false;

    /**
     * Gaia's error text of the last failed save
     *
     * @property error
     * @type String
     * @public
     */
    @tracked error = '';

    /**
     * Puts the focus in the Title field and shows its validation message
     *
     * @method focusTitle
     * @private
     */
    focusTitle() {
        let input = document.querySelector('dialog[open] [data-field="doc.title"] input');
        if (input) {
            input.focus();
            input.dispatchEvent(new Event('focusout', { bubbles: true }));
        }
    }

    /**
     * The validation message of the Title field, empty while valid or before the first submit
     *
     * @property titleMessage
     * @type String
     * @readOnly
     */
    get titleMessage() {
        if (!this.submitted) {
            return '';
        }
        let length = this.title.trim().length;
        if (!length) {
            return this.intl.t('views.app.docs.new.required');
        }
        return length > MAX_TITLE ? this.intl.t('views.app.docs.new.tooLong', { max: MAX_TITLE }) : '';
    }

    /**
     * Forgets Gaia's error once the user edits the title
     *
     * @method clearError
     * @public
     */
    @action
    clearError() {
        this.error = '';
    }

    /**
     * The modal's confirm: validates, saves and reports. Resolves true (the modal closes) on success and false
     * (it stays open) on a validation or save failure.
     *
     * @method create
     * @returns {Promise<Boolean>}
     * @public
     */
    @action
    async create() {
        this.submitted = true;
        if (this.titleMessage) {
            this.focusTitle();
            return false;
        }
        this.error = '';
        let doc = this.store.createRecord('doc', {
            projectId: this.trackedProject.getProjectId(),
            title: this.title.trim(),
            ownerId: this.currentUser.user.id
        });
        try {
            await doc.save();
        } catch (error) {
            doc.unloadRecord();
            if (!isDestroying(this) && !isDestroyed(this)) {
                this.error = this.errorText(error);
            }
            return false;
        }
        // The doc is saved: whatever the follow-up does, the modal must close so a second submit cannot duplicate it
        try {
            await this.args.onCreated?.(doc);
        } catch {
            // the follow-up (reload, transition) failed; the doc exists and shows on the next list load
        }
        return true;
    }

    /**
     * The text to show for a failed save: Gaia's own message, or a generic one
     *
     * @method errorText
     * @param {Object} error
     * @returns {String}
     * @private
     */
    errorText(error) {
        return error?.errors?.[0]?.detail || this.intl.t('views.app.docs.new.error');
    }
}
