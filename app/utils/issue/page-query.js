/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The store query that reads one issue for the issue detail page, with the relations the page shows
 *
 * @method issuePageQuery
 * @namespace Prometheus.Utils
 * @module Issue
 * @param {String} projectId The project the issue belongs to
 * @param {Number|String} issueNumber The issue's number in the project
 * @returns {Object} Options for `store.query('issue', …)`
 * @public
 */
export function issuePageQuery(projectId, issueNumber) {
    return {
        query: `((Issue.issueNumber : ${issueNumber}) AND (Issue.projectId : ${projectId}))`,
        sort: 'Issue.issueNumber,comments.dateCreated',
        order: 'ASC',
        rels: 'comments,activities,parentissue,assignedTo,ownedBy,modifiedBy,reportedBy,issuetype,files,spent,estimated,conversationroom,issuemilestone,watchers',
        limit: -1,
    };
}
