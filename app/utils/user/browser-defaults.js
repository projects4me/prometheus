/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The defaults and query params of the user browser
 *
 * @module Utils.User
 */

export const DEFAULT_PAGE = 1;
export const DEFAULT_SORT = 'User.name';
export const DEFAULT_ORDER = 'ASC';
export const DEFAULT_GROUP = 'none';
export const PAGE_SIZE = 20;

/**
 * The fields the list rows need
 *
 * @property LIST_FIELDS
 * @type String
 */
export const LIST_FIELDS = 'name,email,profilePicture,type,accountStatus,lastActivityAt,dateJoined';

/**
 * The URL state schema of the browser (see UrlState)
 *
 * @property BROWSER_PARAMS
 * @type Object
 */
export const BROWSER_PARAMS = {
    query: { default: '', type: 'string' },
    page: { default: DEFAULT_PAGE, type: 'number', resetOnChange: true },
    sort: { default: DEFAULT_SORT, type: 'string' },
    order: { default: DEFAULT_ORDER, type: 'string' },
    group: { default: DEFAULT_GROUP, type: 'string' }
};

/**
 * The browser values of the route's query params, with the defaults filled in
 *
 * @method browserValues
 * @param {Object} [params]
 * @returns {Object}
 */
export function browserValues(params = {}) {
    let page = Number(params.page);
    return {
        query: params.query || '',
        page: Number.isFinite(page) && page > 0 ? page : DEFAULT_PAGE,
        sort: params.sort || DEFAULT_SORT,
        order: params.order || DEFAULT_ORDER,
        group: params.group || DEFAULT_GROUP
    };
}
