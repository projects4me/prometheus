/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The tabs of the workspace pages, in order, with the route each opens and, for a tab that needs one, the extra ACL context. The Settings tab is the delete route.
 *
 * @property WORKSPACE_TABS
 * @type Object[]
 */
export const WORKSPACE_TABS = [
    { name: 'overview', route: 'app.workspace.index' },
    { name: 'projects', route: 'app.workspace.settings.projects' },
    { name: 'environment', route: 'app.workspace.settings.environment' },
    { name: 'agents', route: 'app.workspace.settings.agents' },
    { name: 'integrations', route: 'app.workspace.settings.integrations', acl: 'integrationconnection.read' },
    { name: 'runs', route: 'app.workspace.runs' },
    { name: 'settings', route: 'app.workspace.settings.delete' }
];

/**
 * Tells which tab a route belongs to. The settings index route (which redirects to Projects and members) counts as
 * the Settings tab, and so does any route not listed.
 *
 * @method workspaceTabFor
 * @param {String} routeName
 * @return {String} the tab name, empty when the route is not a workspace page
 */
export function workspaceTabFor(routeName) {
    let name = routeName ?? '';
    let tab = WORKSPACE_TABS.find((entry) => entry.route === name);
    if (tab) {
        return tab.name;
    }
    return name.startsWith('app.workspace.settings') ? 'settings' : '';
}

/**
 * Tells the route a tab opens.
 *
 * @method workspaceTabRoute
 * @param {String} tabName
 * @return {String|undefined}
 */
export function workspaceTabRoute(tabName) {
    return WORKSPACE_TABS.find((entry) => entry.name === tabName)?.route;
}
