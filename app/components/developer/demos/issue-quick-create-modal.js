/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * Component Library demo of Issue::QuickCreateModal: an Open button and the dialog with the status and milestone
 * presets of a board lane. Saving goes to the event log through @save, so the demo never reaches the API; the
 * error state fails the save like Gaia refusing it.
 *
 * @class DeveloperDemosIssueQuickCreateModal
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class DeveloperDemosIssueQuickCreateModalComponent extends Component {
	states = ['saves', 'error'];
	statuses = [{ id: 's1', name: 'new' }, { id: 's2', name: 'in_progress' }];
	issueTypes = [];
	members = [];
	message = {};
	defaults = { statusId: 's1', status: 'new', milestoneId: 'm1' };

	@tracked state = 'saves';
	@tracked isOpen = false;

	/**
	 * @method setState
	 * @param {String} state
	 */
	@action
	setState(state) {
		this.state = state;
	}

	/**
	 * @method open
	 */
	@action
	open() {
		this.isOpen = true;
	}

	/**
	 * Stand-in for the page controller's issue search.
	 *
	 * @method search
	 */
	@action
	search() {}

	/**
	 * Stand-in for the page controller's field validator.
	 *
	 * @method validateField
	 */
	@action
	validateField() {}

	/**
	 * @method selectStatic
	 * @param {Object} model
	 * @param {String} field
	 * @param {*} value
	 */
	@action
	selectStatic(model, field, value) {
		model.set(field, value);
	}

	/**
	 * @method selectRelated
	 * @param {Object} model
	 * @param {String} field
	 * @param {Object} target
	 */
	@action
	selectRelated(model, field, target) {
		model.set(field, target.value);
	}

	/**
	 * @method save
	 * @param {Object} log The entry's event log
	 * @param {String} name
	 * @param {String} modelName
	 * @param {Object} issue
	 * @return {Promise}
	 */
	@action
	async save(log, name, modelName, issue) {
		if (this.state === 'error') {
			log.log('save', 'refused');
			throw new Error('refused');
		}
		log.log('save', issue.subject ?? '');
	}

	/**
	 * @method created
	 * @param {Object} log The entry's event log
	 * @param {Object} issue
	 */
	@action
	created(log, issue) {
		log.log('created', issue.subject ?? '');
	}

	/**
	 * @method closed
	 * @param {Object} log The entry's event log
	 */
	@action
	closed(log) {
		log.log('close');
		this.isOpen = false;
	}

	/**
	 * @method reset
	 */
	@action
	reset() {
		this.state = 'saves';
		this.isOpen = false;
	}
}
