/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroying, isDestroyed } from '@ember/destroyable';

/**
 * The longest credential Mnemosyne accepts.
 *
 * @property MAX_SECRET_LENGTH
 * @type Number
 */
const MAX_SECRET_LENGTH = 4096;

/**
 * The date format of the "set on" note.
 *
 * @property DATE_FORMAT
 * @type String
 */
const DATE_FORMAT = "D MMM 'YY";

/**
 * The Set / Replace credential dialog of a repository on the workspace Environment tab. The secret goes straight to
 * Mnemosyne through the mnemosyne service: it lives only in this dialog's tracked field, is cleared when the dialog
 * is closed or saved, and is never logged, put in the URL or sent to Gaia.
 * The caller passes `@repository` (`{ id, name }`), `@credential` (`{ set, updatedAt }`), `@onClose` and
 * `@onSaved` (called with the `{ updatedAt }` Mnemosyne answered).
 *
 * @class WorkspaceCredentialDialogComponent
 * @namespace Prometheus.Components.Workspace
 * @extends Component
 */
export default class WorkspaceCredentialDialogComponent extends Component {
    @service mnemosyne;
    @service intl;
    @service toasts;

    /**
     * The longest secret
     *
     * @property maxLength
     * @type Number
     */
    maxLength = MAX_SECRET_LENGTH;

    /**
     * The date format of the note
     *
     * @property dateFormat
     * @type String
     */
    dateFormat = DATE_FORMAT;

    /**
     * The secret being typed
     *
     * @property secret
     * @type String
     */
    @tracked secret = '';

    /**
     * The message of the last refusal
     *
     * @property error
     * @type String|null
     */
    @tracked error = null;

    /**
     * Whether a save is running; a second submit meanwhile is dropped
     *
     * @property saving
     * @type Boolean
     */
    saving = false;

    /**
     * Whether a credential is being replaced
     *
     * @property isReplace
     * @type Boolean
     */
    get isReplace() {
        return Boolean(this.args.credential?.set);
    }

    /**
     * Whether Save is disabled: nothing typed, or more than Mnemosyne accepts
     *
     * @property saveDisabled
     * @type Boolean
     */
    get saveDisabled() {
        let length = this.secret.trim().length;
        return length < 1 || length > MAX_SECRET_LENGTH;
    }

    /**
     * Clears the secret when the dialog goes away
     *
     * @method willDestroy
     */
    willDestroy() {
        super.willDestroy(...arguments);
        this.secret = '';
    }

    /**
     * Sends the secret to Mnemosyne. A refusal shows its message in the dialog and keeps it open.
     *
     * @method save
     * @return {Promise<Boolean>} whether it was saved, which closes the dialog
     */
    @action
    async save() {
        if (this.saving || this.saveDisabled) {
            return false;
        }
        this.saving = true;
        this.error = null;
        try {
            let { updatedAt } = await this.mnemosyne.setCredential(this.args.repository.id, this.secret.trim());
            this.secret = '';
            this.toasts.show({ kind: 'ok', text: this.intl.t('views.app.workspace.settings.environment.credential.saved', { name: this.args.repository.name }) });
            this.args.onSaved?.({ updatedAt });
            return true;
        } catch (error) {
            if (!(isDestroying(this) || isDestroyed(this))) {
                this.error = this.intl.t(`views.app.workspace.settings.environment.credential.error.${error?.code === 'forbidden' || error?.code === 'invalid' ? error.code : 'unavailable'}`);
            }
            return false;
        } finally {
            this.saving = false;
        }
    }

    /**
     * Clears the secret and tells the caller to close
     *
     * @method close
     */
    @action
    close() {
        this.secret = '';
        this.args.onClose?.();
    }
}
