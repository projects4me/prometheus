/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const PEOPLE = ['Ana', 'Bilal'];

/**
 * The AppUi::DottedAddButton demo of the Component Library: the button on its own and next to a list it adds to.
 *
 * @class DeveloperDemosDottedAddButtonComponent
 * @namespace Prometheus.Components.Developer.Demos
 * @extends Glimmer.Component
 */
export default class DeveloperDemosDottedAddButtonComponent extends Component {
	/**
	 * The demo list the second button adds to.
	 *
	 * @property people
	 * @type Array
	 */
	@tracked people = PEOPLE;

	/**
	 * Logs @onClick and adds a name to the demo list.
	 *
	 * @method add
	 * @param {Object} log the entry's event log
	 */
	@action
	add(log) {
		log.log('onClick');
		this.people = [...this.people, `Person ${this.people.length + 1}`];
	}

	/**
	 * Brings the demo list back.
	 *
	 * @method reset
	 */
	@action
	reset() {
		this.people = PEOPLE;
	}
}
