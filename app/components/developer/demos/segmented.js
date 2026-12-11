/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * The AppUi::Segmented demo of the Component Library: two and three options.
 *
 * @class DeveloperDemosSegmentedComponent
 * @namespace Prometheus.Components.Developer.Demos
 * @extends Glimmer.Component
 */
export default class DeveloperDemosSegmentedComponent extends Component {
	options = [
		{ value: 'project', label: 'Project', icon: 'folder' },
		{ value: 'people', label: 'People', icon: 'users' }
	];

	threeOptions = [
		{ value: 'day', label: 'Day' },
		{ value: 'week', label: 'Week' },
		{ value: 'month', label: 'Month' }
	];

	@tracked value = 'project';
	@tracked range = 'week';

	/**
	 * Logs @onChange and selects the option.
	 *
	 * @method change
	 * @param {Object} log the entry's event log
	 * @param {String} property the tracked property to set
	 * @param {String} value the option chosen
	 */
	@action
	change(log, property, value) {
		log.log('onChange', value);
		this[property] = value;
	}

	/**
	 * Brings the demo back to its start.
	 *
	 * @method reset
	 */
	@action
	reset() {
		this.value = 'project';
		this.range = 'week';
	}
}
