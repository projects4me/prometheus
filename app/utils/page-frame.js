/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The page frame derived from the current route name: the page class on the page root and the width of the page
 * container (docs/ui/design-system.md §4.8, docs/ui/scss-architecture.md §3). Both are set in one place, the
 * page container (`AppLayouts::ApplicationContent`), so a page's styles can scope under its class and a page gets
 * its width without template changes.
 *
 * @class PageFrame
 * @namespace Prometheus.Utils
 */

/**
 * The routes whose page has no maximum width (`wide`): the board, the gantt and the calendar scroll sideways
 * inside their own region; ideas, conversations, people, docs (the list, a doc and AI usage), the project overview, the issue detail, the roles, the workspace (overview and settings), the workspaces list (not its create and edit forms), the workflow editor and the users
 * fill the width of the content area. A route matches itself and its child routes, so the issue routes are listed
 * one by one: `app.project.issue.page` is wide, while `issue.index`, `issue.create` and `issue.edit` keep the
 * default width.
 *
 * @property WIDE_ROUTES
 * @type Array
 * @final
 * @for PageFrame
 */
export const WIDE_ROUTES = [
    'app.project.board',
    'app.project.gantt',
    'app.project.calendar',
    'app.project.idea',
    'app.project.conversation',
    'app.project.people',
    'app.project.docs',
    'app.project.index',
    'app.project.issue.page',
    'app.role',
    'app.workspace',
    'app.workspaces.index',
    'app.workflow.page',
    'app.user.index',
    'app.user.page'
];

/**
 * The routes whose page is the narrow 1040px column (`narrow`): forms and settings. Screens add their route here
 * when they move onto the Phase 4 layout. A route matches itself and its child routes.
 *
 * @property NARROW_ROUTES
 * @type Array
 * @final
 * @for PageFrame
 */
export const NARROW_ROUTES = ['app.settings', 'app.project.settings'];

/**
 * The page class of a route: `page-` and the route name without the `app.` root, its dots and underscores as
 * dashes. `app.project.issue.index` → `page-project-issue-index`, `app.project.loading` →
 * `page-project-loading`, `app.index` → `page-index`. Empty without a route name.
 *
 * @method pageClass
 * @param {String} routeName The router's current route name
 * @return {String}
 * @for PageFrame
 * @public
 */
export function pageClass(routeName) {
    if (!routeName) {
        return '';
    }
    let name = routeName.replace(/^app(\.|$)/, '') || 'app';

    return `page-${name.replace(/[._]/g, '-')}`;
}

/**
 * Whether a route is one of `routes` or a child of one.
 *
 * @method matches
 * @param {String} routeName
 * @param {Array} routes
 * @return {Boolean}
 * @for PageFrame
 * @private
 */
function matches(routeName, routes) {
    return routes.some((route) => routeName === route || routeName.startsWith(`${route}.`) || routeName.startsWith(`${route}_`));
}

/**
 * The page container width of a route: `wide`, `narrow` or `default` (1360px).
 *
 * @method pageWidth
 * @param {String} routeName The router's current route name
 * @return {String}
 * @for PageFrame
 * @public
 */
export function pageWidth(routeName) {
    if (!routeName) {
        return 'default';
    }
    if (matches(routeName, WIDE_ROUTES)) {
        return 'wide';
    }
    if (matches(routeName, NARROW_ROUTES)) {
        return 'narrow';
    }

    return 'default';
}
