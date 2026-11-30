/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The lanes of a project's task board that the user collapsed, remembered in the browser. Shared by the lanes and
 * by the board's quick view order, which skips collapsed lanes.
 *
 * @class CollapsedLanes
 * @namespace Prometheus.Utils.Board
 */

/**
 * The storage key of a project's collapsed lanes
 *
 * @method collapsedLanesKey
 * @param {String|Number} projectId
 * @return {String}
 * @public
 */
export function collapsedLanesKey(projectId) {
	return `board-collapsed-lanes:${projectId}`;
}

/**
 * The status names of the collapsed lanes; an empty list when nothing is stored or storage is unavailable
 *
 * @method loadCollapsedLanes
 * @param {String|Number} projectId
 * @return {Array<String>}
 * @public
 */
export function loadCollapsedLanes(projectId) {
	try {
		const saved = JSON.parse(window.localStorage.getItem(collapsedLanesKey(projectId)));
		return Array.isArray(saved) ? saved : [];
	} catch {
		return [];
	}
}

/**
 * Remembers the collapsed lanes; the state stays for this session only when storage is unavailable
 *
 * @method saveCollapsedLanes
 * @param {String|Number} projectId
 * @param {Array<String>} names
 * @public
 */
export function saveCollapsedLanes(projectId, names) {
	try {
		window.localStorage.setItem(collapsedLanesKey(projectId), JSON.stringify(names));
	} catch {
		// storage unavailable
	}
}
