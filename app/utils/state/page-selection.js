/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Selection from 'prometheus/utils/state/selection';

/**
 * The `Selection` interface (what `AppUi::ListToolbar` and `AppUi::DataTable` read and change) over the page-keyed
 * `selectedIds` of `PrometheusListController`, so the lists built on that controller get the shared select-all
 * and bulk bar without their selection code being rewritten. The controller stays the owner of the ids (its
 * delete, export and mass-update actions read them); this only reads and writes them through the controller.
 *
 * @class PageSelection
 * @namespace Prometheus.Utils.State
 * @extends Prometheus.Utils.State.Selection
 */
export default class PageSelection extends Selection {
	/**
	 * @method constructor
	 * @param {PrometheusListController} controller the list controller that owns `selectedIds`
	 */
	constructor(controller) {
		super();
		this.controller = controller;
	}

	/**
	 * The selected ids of every page.
	 *
	 * @property ids
	 * @type Array
	 */
	get ids() {
		return this.controller.getSelectedIds().map(String);
	}

	/**
	 * @property count
	 * @type Number
	 */
	get count() {
		return this.ids.length;
	}

	/**
	 * @method has
	 * @param {String|Number} id
	 * @return {Boolean}
	 */
	has(id) {
		return this.ids.includes(String(id));
	}

	/**
	 * Selects or deselects the ids on the controller's current page.
	 *
	 * @method set
	 * @param {Array} ids
	 * @param {Boolean} on
	 */
	set(ids, on) {
		this.controller.setRowsSelected(Array.from(ids).map(String), on);
	}

	/**
	 * Drops the selection of every page.
	 *
	 * @method clear
	 */
	clear() {
		this.controller.clearSelection();
	}
}
