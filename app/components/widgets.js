/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import _ from 'lodash';
import { service } from '@ember/service';

/**
 * The order the dashboard boxes show in; a widget not listed follows them.
 *
 * @property ORDER
 * @type Array
 */
const ORDER = ['recentIssues', 'weeklyIssueTimelogs', 'weeklyConversations', 'activeMilestones', 'weeklyActivities'];

/**
 * The widgets that span the full width of the dashboard grid.
 *
 * @property FULL_WIDTH
 * @type Array
 */
const FULL_WIDTH = ['weeklyActivities'];

/**
 * Base component for all widget components in the application.
 * Provides common functionality for widget components, such as field translation.
 *
 * @class WidgetsComponent
 * @extends Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class WidgetsComponent extends Component {
	/**
	 * The internationalization service for handling translations
	 * @property intl
	 * @type {Prometheus.Services.intl}
	 * @private
	 */
	@service intl;

	/**
     * This is the store service which is used to interact with the data API.
     *
     * @property store
     * @type Ember.Service
     * @for App
     * @protected
     */
	@service store;

	/**
	 * The current user service
	 * @property currentUser
	 * @type {Prometheus.Services.currentUser}
	 * for App
	 * @protected
	 */
	@service currentUser;

	/**
	 * The widgets of the dashboard grid (`<Widgets>`), in the order of the screen spec
	 * (docs/ui/screens/home/dashboard.md).
	 *
	 * @property items
	 * @type {Array}
	 * @public
	 */
	get items() {
		let keys = Object.keys(this.args.widgets ?? {});
		let rank = (key) => (ORDER.includes(key) ? ORDER.indexOf(key) : ORDER.length);
		return keys
			.map((key, index) => ({ key, index }))
			.sort((a, b) => rank(a.key) - rank(b.key) || a.index - b.index)
			.map(({ key }) => ({ key, isFullWidth: FULL_WIDTH.includes(key) }));
	}

	/**
	 * Returns a deep clone of the widget's options from widgetSettings.
	 * Use this as the starting point for any store query to avoid mutating
	 * the shared settings object across calls.
	 *
	 * @method baseOptions
	 * @returns {Object} - A deep-cloned copy of widgetSettings.options
	 * @public
	 */
	baseOptions() {
		return _.cloneDeep(this.args.widgetSettings.options);
	}

	/**
	 * Processes and formats the fields configuration from widgetSettings
	 * Translates field labels using the provided translationKey
	 *
	 * @property fields
	 * @type {Array}
	 * @public
	 * @returns {Array} Array of field objects with translated labels and value keys
	 */
	get fields() {
		let widgetSettings = this.args.widgetSettings;
		let translationKey = widgetSettings.translationKey;
		let fields = [];
		widgetSettings.fields.forEach((field) => {
			if (field.label) {
				fields.push({
					label: this.intl.t(`${translationKey}.${field.label}`),
					valueKey: field.valueKey
				});
			} else {
				fields.push({
					label: this.intl.t(`${translationKey}.${field}`),
					valueKey: field
				});
			}
		});
		return fields;
	}
}
