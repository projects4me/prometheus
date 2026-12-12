/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { ROW_FIELDS } from 'prometheus/utils/board/rows';

/**
 * The field a project's task board groups its rows by, remembered in the browser. The `rows` URL param wins; without
 * it the last choice stored for the project is used.
 *
 * @class RowsChoice
 * @namespace Prometheus.Utils.Board
 */

/**
 * The storage key of a project's rows choice
 *
 * @method rowsChoiceKey
 * @param {String|Number} projectId
 * @return {String}
 * @public
 */
export function rowsChoiceKey(projectId) {
	return `board-rows:${projectId}`;
}

/**
 * The value when it is a known rows field, otherwise none
 *
 * @method validRowsChoice
 * @param {*} value
 * @return {String}
 * @public
 */
export function validRowsChoice(value) {
	return ROW_FIELDS.includes(value) ? value : 'none';
}

/**
 * The stored rows choice of the project; none when nothing is stored or storage is unavailable
 *
 * @method loadRowsChoice
 * @param {String|Number} projectId
 * @return {String}
 * @public
 */
export function loadRowsChoice(projectId) {
	try {
		return validRowsChoice(window.localStorage.getItem(rowsChoiceKey(projectId)));
	} catch {
		return 'none';
	}
}

/**
 * Stores the rows choice of the project; when storage is unavailable the choice lasts until reload
 *
 * @method saveRowsChoice
 * @param {String|Number} projectId
 * @param {String} value
 * @public
 */
export function saveRowsChoice(projectId, value) {
	try {
		window.localStorage.setItem(rowsChoiceKey(projectId), validRowsChoice(value));
	} catch {
		// storage unavailable
	}
}
