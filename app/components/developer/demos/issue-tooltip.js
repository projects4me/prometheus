/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import IssueLinkLookup from 'prometheus/utils/gantt/issue-link-lookup';

/**
 * Component Library demo of Issue::Tooltip: the card on a stand-in issue, with the states (full, without time,
 * without links) as controls. The card is rendered in place, inside the tooltip theme's box, without a tippy.
 *
 * @class DeveloperDemosIssueTooltip
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class DeveloperDemosIssueTooltipComponent extends Component {
	states = ['full', 'without time', 'without links'];

	@tracked state = 'full';

	issue = {
		id: 'd1', issueNumber: 4752, projectId: '1', projectShortcode: 'aprom', subject: 'Fix the login page on Safari',
		status: 'in_progress', priority: 'high', issuetype: { name: 'Bug' }, assignedTo: { name: 'Ana Ahmed' },
		issuemilestone: { name: 'Sprint 1' }, startDate: '2026-12-02', endDate: '2026-12-04',
		modifiedBy: { name: 'Bilal Khan' }, dateModified: '2026-12-10 10:42:00'
	};
	blocker = {
		id: 'd2', issueNumber: 4740, projectId: '1', projectShortcode: 'aprom',
		subject: 'Upgrade the session library', status: 'new'
	};
	timeTotals = new Map([['d1', { spent: 120, estimated: 360 }]]);

	/**
	 * The issue's links: the stand-in blocker blocks it.
	 *
	 * @property links
	 * @type IssueLinkLookup
	 */
	get links() {
		let blocker = this.blocker;
		let issue = this.issue;
		let link = {
			id: 'l1', type: 'blocks',
			belongsTo: (name) => {
				let other = name === 'sourceIssue' ? blocker : issue;
				return { id: () => other.id, value: () => other };
			}
		};
		return new IssueLinkLookup([link], { projectId: '1' });
	}

	/**
	 * @property issues
	 * @type Array
	 */
	get issues() {
		return [this.issue, this.blocker];
	}

	/**
	 * @property timeTotalsArg
	 * @type Map|null
	 */
	get timeTotalsArg() {
		return this.state === 'without time' ? null : this.timeTotals;
	}

	/**
	 * @property linksArg
	 * @type IssueLinkLookup|null
	 */
	get linksArg() {
		return this.state === 'without links' ? null : this.links;
	}

	/**
	 * @method setState
	 * @param {String} state
	 */
	@action
	setState(state) {
		this.state = state;
	}

	/**
	 * @method reset
	 */
	@action
	reset() {
		this.state = 'full';
	}
}
