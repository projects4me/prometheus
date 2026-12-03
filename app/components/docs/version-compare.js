/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

/** The id of the "Current content" side */
export const CURRENT = 'current';

const LIMIT = 100;

/**
 * Compare mode of the doc page: the bar with the two pickers, the legend and Close, and the diff of the two sides
 * below it. A side is a version (loaded with a get by id, because only a get returns the html) or the current content
 * (the doc's Doccontent, the last saved content). Render it keyed on the doc id and both sides: a changed side mounts it again.
 *
 * Arguments: `@docId`, `@baseId` (a version id), `@againstId` (a version id or `current`), `@onChangeBase(id)`,
 * `@onChangeAgainst(id)`, `@onClose`.
 *
 * @class DocsVersionCompareComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class DocsVersionCompareComponent extends Component {
    @service store;

    @service intl;

    @tracked versions = [];

    @tracked before = null;

    @tracked after = null;

    @tracked isLoading = true;

    @tracked hasFailed = false;

    /** Counts the loads, so only the latest one sets the state */
    request = 0;

    constructor() {
        super(...arguments);
        this.load();
    }

    /**
     * Loads the version list for the pickers and the html of both sides.
     *
     * @method load
     */
    @action
    async load() {
        let request = ++this.request;
        let { docId, baseId, againstId } = this.args;
        this.isLoading = true;
        this.hasFailed = false;
        try {
            // The list only feeds the pickers: when it fails the diff still shows
            let listing = this.store
                .query('docversion', { query: `(Docversion.docId : ${docId})`, sort: 'Docversion.dateCreated', order: 'DESC', limit: LIMIT })
                .then((list) => list.slice())
                .catch((error) => {
                    console.error('The versions could not be listed', error);
                    return [];
                });
            let [list, before, after] = await Promise.all([listing, this.loadSide(baseId), this.loadSide(againstId)]);
            if (this.isDestroying || this.isDestroyed || request !== this.request) {
                return;
            }
            this.versions = list;
            this.before = before;
            this.after = after;
        } catch (error) {
            if (this.isDestroying || this.isDestroyed || request !== this.request) {
                return;
            }
            console.error('The versions could not be compared', error);
            this.hasFailed = true;
        }
        this.isLoading = false;
    }

    /**
     * The html of one side
     *
     * @method loadSide
     * @param {String} id a version id or `current`
     * @returns {Promise<String>}
     */
    async loadSide(id) {
        if (id === CURRENT) {
            let contents = await this.store.query('doccontent', { query: `(Doccontent.docId : ${this.args.docId})`, limit: 1 });
            let content = contents.slice()[0];
            if (!content) {
                throw new Error('The doc has no saved content');
            }
            return content.html ?? '';
        }
        let version = await this.store.findRecord('docversion', id, { reload: true });
        if (String(version.docId) !== String(this.args.docId)) {
            throw new Error('The version belongs to another doc');
        }
        return version.html ?? '';
    }

    versionLabel(version) {
        if (version.kind === 'named' && version.name) {
            return version.name;
        }
        return this.intl.t(`views.app.docs.doc.history.kind.${['restore', 'checkpoint'].includes(version.kind) ? version.kind : 'auto'}`);
    }

    get versionOptions() {
        return this.versions.map((version) => ({ value: String(version.id), label: `${this.versionLabel(version)}, ${version.dateCreated}` }));
    }

    /** The versions the base picker offers: not the one on the other side */
    get baseOptions() {
        return this.versionOptions.filter((option) => option.value !== String(this.args.againstId));
    }

    /** "Current content" and the versions, but not the one on the base side */
    get againstOptions() {
        let current = { value: CURRENT, label: this.intl.t('views.app.docs.doc.compare.current') };
        return [current, ...this.versionOptions.filter((option) => option.value !== String(this.args.baseId))];
    }

    get selectedBase() {
        let id = String(this.args.baseId);
        // A version outside the listed 100 still shows as selected
        return this.baseOptions.find((option) => option.value === id) ?? { value: id, label: `#${id}` };
    }

    get selectedAgainst() {
        let id = String(this.args.againstId);
        return this.againstOptions.find((option) => option.value === id) ?? { value: id, label: `#${id}` };
    }

    get isAgainstCurrent() {
        return this.args.againstId === CURRENT;
    }

    @action
    changeBase(option) {
        if (option && String(option.value) !== String(this.args.baseId)) {
            this.args.onChangeBase(String(option.value));
        }
    }

    @action
    changeAgainst(option) {
        if (option && String(option.value) !== String(this.args.againstId)) {
            this.args.onChangeAgainst(String(option.value));
        }
    }
}
