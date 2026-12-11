/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The query of the search: all the chat rooms of the project the user is a member of (Gaia returns only those),
 * so the search can match them by the other person's name or a member of a group
 *
 * @method buildPeopleSearchRequest
 * @param {String} projectId
 * @returns {Object}
 */
export function buildPeopleSearchRequest(projectId) {
    return {
        query: `(Chatroom.projectId : ${projectId})`,
        rels: 'directUser,conversers',
        sort: 'Chatroom.dateModified',
        order: 'DESC',
        limit: -1
    };
}

/**
 * A plain array of a relationship, which may be a promise proxy
 *
 * @method toArray
 * @param {Object} list
 * @returns {Array}
 */
export function toArray(list) {
    let source = list?.content ?? list;
    return source?.slice?.() ?? Array.from(source ?? []);
}

function normalize(text) {
    return String(text ?? '').trim().toLowerCase();
}

function contains(text, term) {
    return normalize(text).includes(term);
}

/**
 * The threads that match the term: direct ones by the other person's name, groups by their name or a member's name
 *
 * @method matchThreads
 * @param {Array} rooms The chat rooms
 * @param {String} term
 * @returns {Array}
 */
export function matchThreads(rooms, term) {
    let needle = normalize(term);
    if (!needle) return [];
    return (rooms ?? []).filter(room => {
        if (room.isDirect) return contains(room.belongsTo('directUser').value()?.name, needle);
        if (contains(room.subject, needle)) return true;
        return toArray(room.hasMany('conversers').value()).some(member => contains(member.name, needle));
    });
}

/**
 * The people the user can start a thread with that match the term: project members without a direct thread yet, not
 * the user. Agents are filtered out here and only here, so allowing them later means removing the `isAgent` check.
 *
 * @method matchPeople
 * @param {Array} members The project members
 * @param {Array} rooms The chat rooms of the user
 * @param {String} term
 * @param {Object} options `{ currentUserId, isAgent(user) }`
 * @returns {Array}
 */
export function matchPeople(members, rooms, term, { currentUserId, isAgent }) {
    let needle = normalize(term);
    if (!needle) return [];
    let withThread = new Set((rooms ?? []).filter(room => room.isDirect).map(room => String(room.directUserId ?? room.belongsTo('directUser').id())));
    return toArray(members).filter(user => (
        String(user.id) !== String(currentUserId)
        && !withThread.has(String(user.id))
        && !isAgent(user)
        && contains(user.name, needle)
    ));
}
