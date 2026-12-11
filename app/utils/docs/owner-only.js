/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Whether a suggestion belongs to someone else: Clio's proactive suggestions carry `ownerOnly` and only the person
 * they were made `actedFor` may accept, reject or edit them (the collab server undoes anyone else's attempt).
 * Suggestions that were asked for, and those of the current user, are not foreign.
 *
 * @method isForeignSuggestion
 * @param {Object} attrs The suggestion attributes (`ownerOnly`, `actedFor`)
 * @param {*} userId The current user's id
 * @return {Boolean}
 * @public
 */
export function isForeignSuggestion(attrs, userId) {
  if (attrs?.ownerOnly !== true || !attrs.actedFor) {
    return false;
  }
  return String(attrs.actedFor) !== String(userId ?? '');
}
