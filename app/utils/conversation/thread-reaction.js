/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { toArray } from 'prometheus/utils/array/to-array';

/**
 * Whether a thread reaction (a `vote` record of a conversation room) is an up vote. Gaia stores the reaction as a
 * boolean, so "0" and "false" are down votes.
 *
 * @method isUpVote
 * @param {Object} reaction The vote record
 * @returns {Boolean}
 * @public
 */
export function isUpVote(reaction) {
    let value = String(reaction?.vote ?? '').toLowerCase();
    return !(value === '' || value === '0' || value === 'false');
}

/**
 * The reaction of a user in a list of reactions
 *
 * @method reactionOf
 * @param {Array} reactions The vote records of the thread
 * @param {String} userId
 * @returns {Object|undefined}
 * @public
 */
export function reactionOf(reactions, userId) {
    return toArray(reactions).find((reaction) => reaction.createdUser === userId);
}

/**
 * The count shown between the up and down buttons: up votes minus down votes
 *
 * @method reactionScore
 * @param {Array} reactions The vote records of the thread
 * @returns {Number}
 * @public
 */
export function reactionScore(reactions) {
    return toArray(reactions).reduce((score, reaction) => score + (isUpVote(reaction) ? 1 : -1), 0);
}
