/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { DEFAULT_PAGE, DEFAULT_SORT, DEFAULT_ORDER, LIST_FIELDS } from 'prometheus/utils/user/browser-defaults';

/**
 * The Gaia requests of the user browser, as pure functions of the browser's query params
 *
 * @module Utils.User
 */

/**
 * The options of the user list query (without the limit, which the ListLoader adds). Grouping by account status only
 * regroups the loaded page, so it does not change the request.
 *
 * @method buildUserListRequest
 * @param {Object} [values] The query, page, sort and order params of the browser
 * @returns {Object}
 */
export function buildUserListRequest({ query, page, sort, order } = {}) {
    let request = {
        fields: LIST_FIELDS,
        sort: sort || DEFAULT_SORT,
        order: order || DEFAULT_ORDER,
        page: page || DEFAULT_PAGE
    };
    if (query) {
        request.query = `(${query})`;
    }
    return request;
}
