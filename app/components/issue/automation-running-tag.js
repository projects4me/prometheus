/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';

/**
 * The "Automation running" tag of the issue head: shown while runs the issue triggered are active. One run links to
 * its page, several scroll to the Automation runs box. It floats, so its appearing does not move the head.
 *
 * @class IssueAutomationRunningTagComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <Issue::AutomationRunningTag @runs={{this.activeRuns}} />
 */
export default class IssueAutomationRunningTagComponent extends Component {
	/**
	 * The active runs, `{ id, workflowId }` each
	 *
	 * @property runs
	 * @type Array
	 */
	get runs() {
		return this.args.runs || [];
	}

	/**
	 * The only active run, null when none or several are
	 *
	 * @property single
	 * @type Object|null
	 */
	get single() {
		let runs = this.runs;
		return runs.length === 1 && runs[0].workflowId ? runs[0] : null;
	}

	/**
	 * True for one active run that has no workflow to link to
	 *
	 * @property one
	 * @type Boolean
	 */
	get one() {
		return this.runs.length === 1;
	}

	/**
	 * Scrolls to the Automation runs box
	 *
	 * @method showBox
	 */
	@action
	showBox() {
		document.querySelector('[data-test-automation-runs]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
}
