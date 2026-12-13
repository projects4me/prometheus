/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller from '@ember/controller';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import ListLoader from 'prometheus/utils/state/list-loader';

/**
 * The most docs the Pages list loads: it is a flat list without paging, and search is how to find a doc
 */
const PAGE_SIZE = 500;

/**
 * The controller of the Docs area. It loads the docs of the project (rows only, never the content), last
 * modified first, and filters them by title on the client.
 *
 * @class Docs
 * @namespace Prometheus.Controllers
 * @module App.Project
 * @extends Controller
 */
export default class AppProjectDocsController extends Controller {
    /**
     * @property store
     * @type Ember.Service
     * @public
     */
    @service store;

    /**
     * @property router
     * @type Ember.Service
     * @public
     */
    @service router;

    /**
     * @property trackedProject
     * @type Ember.Service
     * @public
     */
    @service trackedProject;

    /**
     * @property hermes
     * @type Ember.Service
     * @public
     */
    @service hermes;

    /**
     * The text of the Find a doc field
     *
     * @property search
     * @type String
     * @public
     */
    @tracked search = '';

    /**
     * Whether the New doc dialog is open
     *
     * @property showNewDoc
     * @type Boolean
     * @public
     */
    @tracked showNewDoc = false;

    /**
     * The loader of the docs of the project
     *
     * @property loader
     * @type ListLoader
     * @public
     */
    loader = new ListLoader({
        store: this.store,
        modelName: 'doc',
        pageSize: PAGE_SIZE,
        owner: this,
        buildRequest: () => ({
            query: `((Doc.projectId : ${this.trackedProject.getProjectId()}))`,
            sort: 'Doc.dateModified',
            order: 'DESC'
        })
    });

    /**
     * The docs of the project, last modified first
     *
     * @property docs
     * @type Array
     * @readOnly
     */
    get docs() {
        return this.loader.items;
    }

    /**
     * The docs whose title contains the search text, in the same order
     *
     * @property filteredDocs
     * @type Array
     * @readOnly
     */
    get filteredDocs() {
        let text = this.search.trim().toLowerCase();
        if (!text) {
            return this.docs;
        }
        return this.docs.filter(doc => (doc.title || '').toLowerCase().includes(text));
    }

    /**
     * Whether the first load is still running, so the list shows skeleton rows
     *
     * @property isLoading
     * @type Boolean
     * @readOnly
     */
    get isLoading() {
        return this.loader.isLoading && !this.docs.length;
    }

    /**
     * Whether the load failed
     *
     * @property hasError
     * @type Boolean
     * @readOnly
     */
    get hasError() {
        return Boolean(this.loader.error) && !this.loader.isLoading;
    }

    /**
     * Whether a load finished and the project has no docs at all
     *
     * @property isEmpty
     * @type Boolean
     * @readOnly
     */
    get isEmpty() {
        return this.loader.params !== undefined && !this.loader.isLoading && !this.loader.error && !this.docs.length;
    }

    /**
     * Whether the search filters out every doc
     *
     * @property hasNoMatch
     * @type Boolean
     * @readOnly
     */
    get hasNoMatch() {
        return this.docs.length > 0 && !this.filteredDocs.length;
    }

    /**
     * The id of the doc that is open, from the doc route's params, null while none is
     *
     * @property activeDocId
     * @type String
     * @readOnly
     */
    get activeDocId() {
        let route = this.router.currentRoute;
        while (route) {
            if (route.params?.doc_id) {
                return route.params.doc_id;
            }
            route = route.parent;
        }
        return null;
    }

    /**
     * The title of the doc that is open, for the doc pane's head; null on the index and AI usage pages, or while the
     * doc isn't loaded. The loaded doc records are the ones the doc page edits, so a rename shows at once.
     *
     * @property activeDocTitle
     * @type String
     * @readOnly
     */
    get activeDocTitle() {
        let id = this.activeDocId;
        if (!id) {
            return null;
        }
        let doc = this.docs.find((candidate) => String(candidate.id) === String(id)) ?? this.store.peekRecord('doc', id);
        return doc?.title || null;
    }

    /**
     * Loads the docs of the project again. Also the entry point for the issues that change docs.
     *
     * @method reload
     * @returns {Promise}
     */
    @action
    reload() {
        return this.loader.run({});
    }

    /**
     * Opens the AI usage of the project
     *
     * @method openUsage
     */
    @action
    openUsage() {
        this.router.transitionTo('app.project.docs.usage');
    }

    /**
     * Opens the New doc dialog
     *
     * @method openNewDoc
     */
    @action
    openNewDoc() {
        this.showNewDoc = true;
    }

    /**
     * Closes the New doc dialog
     *
     * @method closeNewDoc
     */
    @action
    closeNewDoc() {
        this.showNewDoc = false;
    }

    /**
     * A doc was created: reloads the list (the new doc is on top) and opens it
     *
     * @method docCreated
     * @param {Doc} doc
     * @returns {Promise}
     */
    @action
    async docCreated(doc) {
        try {
            await this.reload();
        } catch {
            // the list stays as it was; the doc still opens
        }
        await this.router.transitionTo('app.project.docs.doc', doc.id);
    }

    /**
     * Sets the search text
     *
     * @method setSearch
     * @param {String} value
     */
    @action
    setSearch(value) {
        this.search = value ?? '';
    }

    /**
     * Registers for the doc events of the project. The events are hints: each one reloads the list, and the
     * loader keeps only the latest request.
     *
     * @method registerHermesIntents
     * @param {String} projectId
     */
    registerHermesIntents(projectId) {
        this.unregisterHermesIntents();
        if (!projectId) {
            return;
        }
        let refresh = () => this.reload().catch(() => {});
        this.hermesDisposer = this.hermes.register(this, projectId, {
            'doc.created': refresh,
            'doc.updated': refresh,
            'doc.deleted': refresh
        });
    }

    /**
     * Disposes the Hermes registration
     *
     * @method unregisterHermesIntents
     */
    unregisterHermesIntents() {
        this.hermesDisposer?.();
        this.hermesDisposer = null;
    }

    /**
     * Drops the loaded docs and the search
     *
     * @method resetList
     */
    resetList() {
        this.unregisterHermesIntents();
        this.loader.reset();
        this.search = '';
    }
}
