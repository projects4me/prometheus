/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { toUserTimezone } from 'prometheus/utils/date';

const KIND_KEYS = { auto: 'auto', restore: 'restore', checkpoint: 'checkpoint' };

/** The codes of a refused restore that have their own message; the others show the generic one */
const RESTORE_CODES = ['forbidden', 'doc_locked', 'not_found', 'schema_version', 'timeout'];

/**
 * The read-only preview of one version of a doc: the banner and the paper with the version's html. The version is
 * loaded with a get by id, because only a get returns the html. It has four states: loading, not found (thinned or
 * deleted, or of another doc), error with Retry and the version. Render it keyed on the version id.
 *
 * Arguments: `@docId`, `@versionId`, `@onBack`, `@onCompare` (optional, adds Compare to the banner),
 * `@canRestore` (adds Restore this version to the banner) and `@onRestored(versionId)`.
 *
 * @class DocsVersionPreviewComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class DocsVersionPreviewComponent extends Component {
    @service store;

    @service intl;

    @service docCollab;

    @service currentUser;

    @service confirmPrompt;

    @tracked restoreError = '';

    @tracked isRestoring = false;

    @tracked version = null;

    @tracked isLoading = true;

    @tracked isNotFound = false;

    @tracked hasFailed = false;

    /** Counts the loads, so only the latest one sets the state */
    request = 0;

    constructor() {
        super(...arguments);
        this.load();
    }

    /**
     * Loads the version; a missing one or one of another doc is not found, any other failure is an error.
     *
     * @method load
     */
    @action
    async load() {
        let request = ++this.request;
        this.isLoading = true;
        this.hasFailed = false;
        this.isNotFound = false;
        try {
            let version = await this.store.findRecord('docversion', this.args.versionId, { reload: true });
            if (this.isDestroying || this.isDestroyed || request !== this.request) {
                return;
            }
            if (String(version.docId) !== String(this.args.docId)) {
                this.isNotFound = true;
            } else {
                this.version = version;
            }
        } catch (error) {
            if (this.isDestroying || this.isDestroyed || request !== this.request) {
                return;
            }
            let status = String(error?.status ?? error?.errors?.[0]?.status ?? '');
            if (status === '404' || error?.errors?.some((item) => item.title === 'Not Found')) {
                this.isNotFound = true;
            } else {
                console.error('The version could not be loaded', error);
                this.hasFailed = true;
            }
        }
        this.isLoading = false;
    }

    get title() {
        let version = this.version;
        if (version?.kind === 'named' && version.name) {
            return version.name;
        }
        return this.intl.t(`views.app.docs.doc.history.kind.${KIND_KEYS[version?.kind] ?? 'auto'}`);
    }

    /**
     * Asks for confirmation, then restores the version through the collab connection. Second clicks while a
     * restore is pending are dropped; a refusal shows as a callout under the banner, a success tells `@onRestored`.
     *
     * @method restore
     */
    @action
    async restore() {
        if (this.isRestoring || !this.version) {
            return;
        }
        this.isRestoring = true;
        this.restoreError = '';
        try {
            let confirmed = await this.confirmPrompt.ask({
                message: 'components.docs.restoreVersion.message',
                messageParams: {
                    name: this.title,
                    author: this.version.createdUserName,
                    date: toUserTimezone(this.version.dateCreated, this.currentUser.user?.timezone, "DD MMM 'YY, h:mm a")
                },
                confirmLabel: 'components.docs.restoreVersion.confirm',
                closeLabel: 'global.form.cancel'
            });
            if (this.isDestroying || this.isDestroyed || !confirmed) {
                return;
            }
            let result = await this.docCollab.restore(String(this.args.versionId));
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            if (result.ok) {
                this.args.onRestored?.(result.versionId);
            } else {
                let code = RESTORE_CODES.includes(result.code) ? result.code : 'failed';
                this.restoreError = this.intl.t(`components.docs.restoreVersion.errors.${code}`);
            }
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.isRestoring = false;
            }
        }
    }

    get html() {
        return (this.version?.html ?? '').trim();
    }
}
