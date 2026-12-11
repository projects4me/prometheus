/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Build the key of a direct thread: the two user ids sorted and joined with a colon, so the
 * same pair always gives the same key whichever user opens the thread.
 *
 * @method directKey
 * @param {String|Number} userIdA
 * @param {String|Number} userIdB
 * @return {String|null} null when either id is empty
 */
export default function directKey(userIdA, userIdB) {
	if ([userIdA, userIdB].some((id) => id === null || id === undefined || id === '')) {
		return null;
	}
	return [String(userIdA), String(userIdB)].sort().join(':');
}
