/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

/**
 * The copyright line and the Report an issue link. Shared by the application footer and the bottom of the phone
 * drawer, so the strings and the URL live in one place.
 *
 * @class AppLayoutsFooterLegalComponent
 * @namespace Prometheus.Components
 * @extends Ember.Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class AppLayoutsFooterLegalComponent extends Component {
	/**
	 * This property returns the current year.
	 *
	 * @property currentYear
	 * @for AppLayoutsFooterLegalComponent
	 */
	get currentYear() {
		let currentYear = new Date().getFullYear();
		return currentYear;
	}
}
