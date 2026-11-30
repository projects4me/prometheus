/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

/**
 * The rows of an AppUi::Table, drawn by AppUi::DataTable. The caller describes a column as `{ label, valueKey, role }`
 * and may draw the cells itself in the `<:cell as |record column|>` block; without it each cell shows the record's
 * `valueKey` value.
 *
 * @class AppUiTableTableContentComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class AppUiTableTableContentComponent extends Component {
	/**
	 * The columns as DataTable descriptors: `key` is the column's `valueKey`.
	 *
	 * @property columns
	 * @type Array
	 */
	get columns() {
		return (this.args.columns || []).map((column) => ({
			...column,
			key: column.key ?? column.valueKey,
		}));
	}
}
