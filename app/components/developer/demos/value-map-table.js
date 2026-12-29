/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { buildValueMap } from 'prometheus/utils/workflow/value-map';

const START = buildValueMap({ source: 'issue.typeId', rows: [{ from: '1', to: 'Fehler' }, { from: '2', to: 'Aufgabe' }], fallback: 'Sonst' });

/**
 * The Workflow::ValueMapTable demo of the Component Library: a table that maps issue types, with the tree it saves.
 *
 * @class DeveloperDemosValueMapTableComponent
 * @namespace Prometheus.Components.Developer.Demos
 * @extends Glimmer.Component
 */
export default class DeveloperDemosValueMapTableComponent extends Component {
	/**
	 * The tree the table last reported.
	 *
	 * @property value
	 * @type Object
	 */
	@tracked value = START;

	/**
	 * The demo's key, changed to start the table over.
	 *
	 * @property run
	 * @type Number
	 */
	@tracked run = 0;

	payloadFields = [{ path: 'issue.typeId', type: 'string' }, { path: 'issue.subject', type: 'string' }];

	property = { name: 'description', choices: [] };

	issuetypes = [{ id: '1', name: 'Bug' }, { id: '2', name: 'Task' }];

	/**
	 * @property json
	 * @type String
	 */
	get json() {
		return JSON.stringify(this.value);
	}

	/**
	 * Logs @onChange and keeps the tree.
	 *
	 * @method change
	 * @param {Object} log the entry's event log
	 * @param {Object} value
	 */
	@action
	change(log, value) {
		log.log('onChange');
		this.value = value;
	}

	/**
	 * Brings the starting table back.
	 *
	 * @method reset
	 */
	@action
	reset() {
		this.value = START;
		this.run += 1;
	}
}
