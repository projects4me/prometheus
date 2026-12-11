/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The rows of a page of the people list
 *
 * @property PEOPLE_PAGE_SIZE
 * @type Number
 */
export const PEOPLE_PAGE_SIZE = 20;

/**
 * The query of the people list: the chat rooms of the project (Gaia returns only the ones the user is a member of),
 * newest activity first
 *
 * @method buildPeopleListRequest
 * @param {String} projectId
 * @param {Object} [values] The page
 * @returns {Object}
 */
export function buildPeopleListRequest(projectId, values = {}) {
    return {
        query: `(Chatroom.projectId : ${projectId})`,
        rels: 'directUser,conversers',
        sort: 'Chatroom.dateModified',
        order: 'DESC',
        page: values.page || 1
    };
}
