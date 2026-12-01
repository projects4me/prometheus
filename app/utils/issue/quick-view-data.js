/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { toArray } from 'prometheus/utils/array/to-array';

/**
 * The belongsTo relationships the quick view reads. Links and comments load with their own queries, never
 * through rels (docs/ui/patterns/issue-quick-view.md, "Data").
 *
 * @property ISSUE_RELS
 * @type String
 * @public
 */
export const ISSUE_RELS = 'assignedTo,issuetype,issuemilestone,issuestatus';

/**
 * How many comments the quick view shows.
 *
 * @property COMMENT_LIMIT
 * @type Number
 * @public
 */
export const COMMENT_LIMIT = 3;

/**
 * How many links the quick view lists before "N more".
 *
 * @property LINK_LIMIT
 * @type Number
 * @public
 */
export const LINK_LIMIT = 5;

/**
 * The relations the quick view lists, in order, with the side of the link the open issue is on.
 *
 * @property LINK_GROUPS
 * @type Array<String>
 * @public
 */
export const LINK_GROUPS = ['blockedBy', 'blocks', 'parent', 'children', 'splitFrom', 'splitInto', 'relates'];

/**
 * Loads what Issue::QuickView shows: the issue (when only its id is known), the project's statuses, the issue's
 * links and its latest comments. Each load is its own query; the component decides when to drop stale results.
 *
 * @class QuickViewData
 * @namespace Prometheus.Utils.Issue
 * @module Issue
 */
export default class QuickViewData {
    /**
     * The statuses per project id, so walking through issues of one project loads them once
     *
     * @property statusCache
     * @type Map
     * @private
     */
    statusCache = new Map();

    /**
     * @method constructor
     * @param {Object} store The ember-data store
     * @param {Object} issueRelations The issue-relations service
     * @public
     */
    constructor(store, issueRelations) {
        this.store = store;
        this.issueRelations = issueRelations;
    }

    /**
     * The issue with the given id and its belongsTo rels, or null when it does not exist (deleted)
     *
     * @method loadIssue
     * @param {String} id The issue id
     * @return {Promise<Object|null>}
     * @public
     */
    async loadIssue(id) {
        if (!/^[\w-]+$/.test(String(id ?? ''))) {
            return null;
        }
        let result = await this.store.query('issue', { query: `(Issue.id : ${id})`, rels: ISSUE_RELS, limit: 1 });
        return toArray(result)[0] ?? null;
    }

    /**
     * The statuses of the project, or the system statuses when the project has none of its own
     *
     * @method loadStatuses
     * @param {String} projectId
     * @return {Promise<Array>}
     * @public
     */
    async loadStatuses(projectId) {
        if (!projectId) {
            return [];
        }
        if (!this.statusCache.has(projectId)) {
            this.statusCache.set(projectId, this._queryStatuses(projectId).catch((error) => {
                this.statusCache.delete(projectId);
                throw error;
            }));
        }
        return this.statusCache.get(projectId);
    }

    /**
     * @method _queryStatuses
     * @param {String} projectId
     * @return {Promise<Array>}
     * @private
     */
    async _queryStatuses(projectId) {
        let projects = await this.store.query('project', {
            query: `(Project.id : ${projectId})`, rels: 'issuestatuses', limit: 1
        });
        let statuses = toArray(toArray(projects)[0]?.issuestatuses);
        if (statuses.length === 0) {
            statuses = toArray(await this.store.query('issuestatus', { query: '(Issuestatus.system : 1)', limit: -1 }));
        }
        return statuses;
    }

    /**
     * The issue's links as rows `{ relation, issue }`, in LINK_GROUPS order
     *
     * @method loadLinks
     * @param {Object} issue
     * @return {Promise<Array>}
     * @public
     */
    async loadLinks(issue) {
        let groups = await this.issueRelations.load(issue);
        let rows = [];
        LINK_GROUPS.forEach((relation) => {
            toArray(groups?.[relation]).filter((row) => !row.depth || row.depth === 1).forEach((row) => {
                if (row.issue) {
                    rows.push({ relation, issue: row.issue });
                }
            });
        });
        return rows;
    }

    /**
     * The latest comments on the issue (COMMENT_LIMIT unless a limit is given), newest first, with the total count when the API gives it
     *
     * @method loadComments
     * @param {Object} issue
     * @param {Number} [limit] How many to load; -1 loads them all
     * @return {Promise<{ comments: Array, total: Number }>}
     * @public
     */
    async loadComments(issue, limit = COMMENT_LIMIT) {
        let roomId = issue?.conversationRoomId;
        if (!roomId) {
            return { comments: [], total: 0 };
        }
        let result = await this.store.query('comment', {
            query: `((Comment.relatedId : ${roomId}) AND (Comment.relatedTo : conversationrooms))`,
            sort: 'Comment.dateCreated',
            order: 'DESC',
            limit
        });
        let comments = toArray(result);
        let total = Number(result?.meta?.page?.total ?? result?.meta?.total ?? comments.length) || comments.length;
        return { comments, total };
    }
}
