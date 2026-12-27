/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

export const INTEGRATIONS_PAGE_SIZE = 20;

/**
 * The query of one page of the connections of a workspace, newest change first
 *
 * @method buildConnectionsRequest
 * @param {String} workspaceId
 * @param {Object} values the page state, `{ page }`
 * @return {Object} the `store.query` options, without the limit
 */
export function buildConnectionsRequest(workspaceId, values = {}) {
    return {
        query: `(Integrationconnection.workspaceId : ${workspaceId})`,
        sort: 'Integrationconnection.dateModified',
        order: 'DESC',
        page: Math.max(1, Number(values.page) || 1)
    };
}

/**
 * The connector of a connection from the catalog, matched by key and version
 *
 * @method findConnector
 * @param {Object[]} connectors the catalog
 * @param {Object} connection
 * @return {Object|undefined}
 */
export function findConnector(connectors, connection) {
    return connectors.find((connector) => connector.key === connection.connectorKey && String(connector.version) === String(connection.connectorVersion));
}
