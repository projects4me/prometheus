/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

const KIND_KEYS = { auto: 'auto', restore: 'restore', checkpoint: 'checkpoint' };

/**
 * The read-only preview of one version of a doc: the banner and the paper with the version's html. The version is
 * loaded with a get by id, because only a get returns the html. It has four states: loading, not found (thinned or
 * deleted, or of another doc), error with Retry and the version. Render it keyed on the version id.
 *
 * Arguments: `@docId`, `@versionId`, `@onBack`, `@onCompare` (optional, adds Compare to the banner).
 *
 * @class DocsVersionPreviewComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class DocsVersionPreviewComponent extends Component {
    @service store;

    @service intl;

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

    get html() {
        return (this.version?.html ?? '').trim();
    }
}
