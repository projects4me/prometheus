/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';

/** The link types Gaia accepts (Docs D-018), in the order the type picker lists them */
export const LINK_TYPES = ['references', 'relates'];

/** How many links of one direction the panel loads */
const LINK_LIMIT = 200;

/** How many docs the doc picker offers for a search */
const SEARCH_LIMIT = 20;

/**
 * The links of a doc (Gaia `Doclink`, Docs D-018): its outgoing links and its backlinks, the doc picker's search
 * across the projects the person can see, and adding and removing a link. Application layer: the Linked docs panel
 * asks this service and never queries the store for links.
 *
 * A row is `{ id, link, type, doc: { id, title }, project: { id, name, shortCode } }`: for an outgoing link `doc` is
 * the target doc, for a backlink the source doc. Gaia lists only links whose two docs are both in the reader's scope.
 *
 * @class DocLinksService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class DocLinksService extends Service {
    @service store;

    /**
     * The links out of the doc and into it, each sorted by the other doc's title
     *
     * @method load
     * @param {String} docId
     * @return {Promise<Object>} `{ outgoing, backlinks }`, each an array of rows
     */
    async load(docId) {
        let [outgoing, backlinks] = await Promise.all([
            this.store.query('doclink', { query: `(Doclink.sourceDocId : ${docId})`, rels: 'targetDoc,targetProject', limit: LINK_LIMIT }),
            this.store.query('doclink', { query: `(Doclink.targetDocId : ${docId})`, rels: 'sourceDoc,project', limit: LINK_LIMIT })
        ]);
        return {
            outgoing: this._rows(outgoing, 'targetDoc', 'targetProject'),
            backlinks: this._rows(backlinks, 'sourceDoc', 'project')
        };
    }

    /**
     * Docs whose title contains the text, across the projects the person can see, without the doc itself. Each
     * option is `{ id, label, description }`: the title and the doc's project name.
     *
     * @method search
     * @param {String} text
     * @param {String} docId the doc the link starts from, left out of the results
     * @return {Promise<Object[]>}
     */
    async search(text, docId) {
        let term = String(text ?? '').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
        if (!term) {
            return [];
        }
        let docs = await this.store.query('doc', { query: `(Doc.title CONTAINS ${term})`, sort: 'Doc.title', order: 'ASC', limit: SEARCH_LIMIT });
        let found = docs.filter((doc) => String(doc.id) !== String(docId));
        let projects = await this._projects(found.map((doc) => doc.projectId));
        return found.map((doc) => ({ id: String(doc.id), label: doc.title, description: projects.get(String(doc.projectId))?.name ?? '' }));
    }

    /**
     * Links the doc to another doc. Gaia refuses an unknown type, a self link, a missing doc and a duplicate (422).
     *
     * @method add
     * @param {String} sourceDocId
     * @param {String} targetDocId
     * @param {String} type one of LINK_TYPES
     * @return {Promise<Doclink>}
     */
    add(sourceDocId, targetDocId, type) {
        let link = this.store.createRecord('doclink', { sourceDocId: String(sourceDocId), targetDocId: String(targetDocId), type });
        return link.save().catch((error) => {
            // a refused new record is dropped from the store
            link.rollbackAttributes();
            throw error;
        });
    }

    /**
     * Removes a link
     *
     * @method remove
     * @param {Doclink} link
     * @return {Promise}
     */
    remove(link) {
        return link.destroyRecord().catch((error) => {
            link.rollbackAttributes();
            throw error;
        });
    }

    /**
     * Rows for the links, with the other doc and its project from the included records
     *
     * @method _rows
     * @private
     */
    _rows(links, docKey, projectKey) {
        return links
            .map((link) => {
                let doc = link.belongsTo(docKey).value();
                let project = link.belongsTo(projectKey).value();
                return {
                    id: String(link.id),
                    link,
                    type: link.type,
                    doc: { id: String(doc?.id ?? link[`${docKey}Id`]), title: doc?.title ?? '' },
                    project: { id: String(project?.id ?? ''), name: project?.name ?? '', shortCode: project?.shortCode ?? '' }
                };
            })
            .sort((a, b) => a.doc.title.localeCompare(b.doc.title));
    }

    /**
     * The projects with the given ids, from the store or loaded one by one; a project that cannot be loaded is left out
     *
     * @method _projects
     * @private
     * @return {Promise<Map>} id → Project
     */
    async _projects(ids) {
        let unique = [...new Set(ids.filter(Boolean).map(String))];
        let projects = await Promise.all(unique.map((id) => this.store.peekRecord('project', id) ?? this.store.findRecord('project', id).catch(() => null)));
        return new Map(projects.filter(Boolean).map((project) => [String(project.id), project]));
    }
}
