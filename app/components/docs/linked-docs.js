/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { LINK_TYPES } from 'prometheus/services/doc-links';

/**
 * The Linked docs panel of the doc page: the doc's outgoing links ("Links to") and its backlinks ("Linked from"), each
 * with its type and the other doc's project. A person who may update the doc (`@canEdit`, `doc.update`) adds a link
 * with the doc picker and the type, and removes an outgoing link after a confirm. A backlink belongs to the other
 * doc, so it is removed from there.
 *
 * The DocLinks service does the loading and saving; this component keeps the panel state.
 *
 * @class DocsLinkedDocsComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <Docs::LinkedDocs @docId={{this.doc.id}} @canEdit={{this.canEditLinks}} @onLoaded={{this.linksLoaded}} />
 */
export default class DocsLinkedDocsComponent extends Component {
    @service docLinks;
    @service intl;

    @tracked outgoing = [];
    @tracked backlinks = [];
    @tracked isLoading = true;
    @tracked loadFailed = false;

    /** The doc picked in the doc picker, `{ id, label, description }` */
    @tracked picked = null;

    /** The picked link type option */
    @tracked typeOption = null;

    @tracked isAdding = false;
    @tracked addError = null;

    /** The row waiting for the remove confirm */
    @tracked removing = null;

    @tracked removeError = null;

    /**
     * The type picker's options
     *
     * @property typeOptions
     * @type Object[]
     */
    get typeOptions() {
        return LINK_TYPES.map((value) => ({ value, label: this.intl.t(`components.docs.linkedDocs.types.${value}`) }));
    }

    get selectedType() {
        return this.typeOption ?? this.typeOptions[0];
    }

    get isEmpty() {
        return !this.outgoing.length && !this.backlinks.length;
    }

    get cannotAdd() {
        return !this.picked || this.isAdding;
    }

    /**
     * Loads the links and reports their count
     *
     * @method load
     */
    @action
    async load() {
        let request = (this._loadId = (this._loadId ?? 0) + 1);
        this.isLoading = true;
        this.loadFailed = false;
        let result = null;
        try {
            result = await this.docLinks.load(this.args.docId);
        } catch {
            result = null;
        }
        if (isDestroying(this) || isDestroyed(this) || request !== this._loadId) {
            return;
        }
        this.outgoing = result?.outgoing ?? [];
        this.backlinks = result?.backlinks ?? [];
        this.loadFailed = !result;
        this.args.onLoaded?.(result ? this.outgoing.length + this.backlinks.length : null);
        this.isLoading = false;
    }

    /**
     * Another doc opened in the same panel: clears the previous doc's form and confirm, then loads the new doc's links
     *
     * @method docChanged
     */
    @action
    docChanged() {
        this.picked = null;
        this.typeOption = null;
        this.addError = null;
        this.removing = null;
        this.removeError = null;
        this.load();
    }

    /**
     * Docs for the doc picker; the newest search wins
     *
     * @method search
     * @param {String} text
     * @return {Promise<Object[]>}
     */
    @action
    async search(text) {
        let request = (this._searchId = (this._searchId ?? 0) + 1);
        let found;
        try {
            found = await this.docLinks.search(text, this.args.docId);
        } catch {
            return [];
        }
        return request === this._searchId ? found : [];
    }

    @action
    pick(option) {
        this.picked = option;
        this.addError = null;
    }

    @action
    pickType(option) {
        this.typeOption = option;
        this.addError = null;
    }

    /**
     * Saves the link; Gaia's refusal (a duplicate, a deleted doc) shows under the form
     *
     * @method add
     */
    @action
    async add() {
        if (this.cannotAdd) {
            return;
        }
        this.isAdding = true;
        this.addError = null;
        try {
            await this.docLinks.add(this.args.docId, this.picked.id, this.selectedType.value);
            if (isDestroying(this) || isDestroyed(this)) {
                return;
            }
            this.picked = null;
            this.isAdding = false;
            await this.load();
        } catch (error) {
            if (isDestroying(this) || isDestroyed(this)) {
                return;
            }
            this.isAdding = false;
            this.addError = error?.errors?.[0]?.detail || this.intl.t('components.docs.linkedDocs.addFailed');
        }
    }

    @action
    askRemove(row) {
        this.removeError = null;
        this.removing = row;
    }

    @action
    closeRemove() {
        this.removing = null;
    }

    /**
     * Removes the link waiting for the confirm. The modal stays busy until it settles: it closes on success and shows
     * the error otherwise.
     *
     * @method confirmRemove
     * @return {Promise<Boolean>}
     */
    @action
    async confirmRemove() {
        if (!this.removing) {
            return false;
        }
        this.removeError = null;
        try {
            await this.docLinks.remove(this.removing.link);
        } catch {
            if (!isDestroying(this) && !isDestroyed(this)) {
                this.removeError = this.intl.t('components.docs.linkedDocs.removeFailed');
            }
            return false;
        }
        if (!isDestroying(this) && !isDestroyed(this)) {
            this.load();
        }
        return true;
    }
}
