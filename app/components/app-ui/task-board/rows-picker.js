/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { ROW_FIELDS } from 'prometheus/utils/board/rows';

/**
 * The "Rows: <choice>" picker above the task board lanes (none, assignee, type, priority).
 *
 * @class TaskBoardRowsPicker
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class TaskBoardRowsPickerComponent extends Component {
	/**
	 * The current rows field; none when @rowsBy is not a known one
	 *
	 * @property rowsBy
	 * @type String
	 * @public
	 */
	get rowsBy() {
		return ROW_FIELDS.includes(this.args.rowsBy) ? this.args.rowsBy : 'none';
	}

	/**
	 * The choices, the current one marked
	 *
	 * @property rowsChoices
	 * @type Array
	 * @public
	 */
	get rowsChoices() {
		return ROW_FIELDS.map((value) => ({
			value,
			label: `views.app.board.rows.by.${value}`,
			active: value === this.rowsBy
		}));
	}

	/**
	 * True when the board has rows (the picker is highlighted)
	 *
	 * @property rowsActive
	 * @type Boolean
	 * @public
	 */
	get rowsActive() {
		return this.rowsBy !== 'none';
	}

	/**
	 * The translation key of the current choice
	 *
	 * @property rowsLabelKey
	 * @type String
	 * @public
	 */
	get rowsLabelKey() {
		return `views.app.board.rows.by.${this.rowsBy}`;
	}

	/**
	 * Picks a rows field and closes the menu
	 *
	 * @method pickRows
	 * @param {String} value
	 * @param {Function} close closes the dropdown
	 * @public
	 */
	@action
	pickRows(value, close) {
		close?.();
		this.args.onRowsChange?.(value);
	}
}
