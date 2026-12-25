/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The reasons a run needs attention, the first is the default view
 *
 * @property STUCK_VIEWS
 * @type String[]
 */
export const STUCK_VIEWS = ['failed', 'overdue'];

export const STUCK_PAGE_SIZE = 20;

/**
 * The query of one page of the stuck runs of a workspace, oldest first
 *
 * @method buildStuckRequest
 * @param {String} workspaceId
 * @param {Object} values the page state, `{ view, page }`
 * @return {Object} the `store.query` options, without the limit
 */
export function buildStuckRequest(workspaceId, values = {}) {
    let view = STUCK_VIEWS.includes(values.view) ? values.view : STUCK_VIEWS[0];
    return {
        query: `((Runattention.workspaceId : ${workspaceId}) AND (Runattention.reason : ${view}))`,
        sort: 'Runattention.since',
        order: 'ASC',
        page: Math.max(1, Number(values.page) || 1)
    };
}

/**
 * The query that reads the records with these ids in one request
 *
 * @method anyOfIds
 * @param {String} entity the Gaia entity, such as `Workflowrun`
 * @param {Array} ids
 * @return {Object|null} the `store.query` options, null when there is no id
 */
export function anyOfIds(entity, ids) {
    let unique = [...new Set(ids.filter(Boolean).map(String))];
    if (!unique.length) {
        return null;
    }
    return { query: `(${unique.map((id) => `(${entity}.id : ${id})`).join(' OR ')})`, limit: -1 };
}
