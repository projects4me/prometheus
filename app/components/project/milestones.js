/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { getIssuecount } from 'prometheus/helpers/get-issuecount';
import { toArray } from 'prometheus/utils/array/to-array';

/**
 * One milestone row of the project overview: the name (a link to the project's issues of that milestone), its status,
 * the progress bar, the dates and the issue count, with an edit button.
 *
 * **Arguments**
 * - `@milestone` the milestone, with its project issues attached
 * - `@projectShortcode` the project's short code, for the issue list link
 * - `@editMilestone` called with the milestone and the click event when the edit button is pressed; without it the
 *   row is read-only (no edit button)
 *
 * The counts come from the record's `issueCount` and `doneIssueCount` when it has them (a workspace milestone, which
 * groups the milestones of several projects), from its issues otherwise. Without `@projectShortcode` the name is plain
 * text, and a `projectCount` on the record shows how many projects the milestone spans.
 *
 * @class ProjectMilestonesComponent
 * @extends Component
 */
export default class ProjectMilestonesComponent extends Component {
	/**
	 * The milestone's issues.
	 *
	 * @property issues
	 * @type Array
	 * @private
	 */
	get issues() {
		return toArray(this.args.milestone.issues);
	}

	/**
	 * The number of the milestone's issues.
	 *
	 * @property totalIssues
	 * @type Number
	 */
	get totalIssues() {
		if (this.args.milestone.issueCount != null) {
			return this.args.milestone.issueCount;
		}
		return this.issues.length;
	}

	/**
	 * The number of the milestone's closed issues.
	 *
	 * @property closedIssues
	 * @type Number
	 */
	get closedIssues() {
		if (this.args.milestone.issueCount != null) {
			return this.args.milestone.doneIssueCount ?? 0;
		}
		return getIssuecount([this.issues, 'closed']);
	}

	/**
	 * Closed issues as a percentage of all of them.
	 *
	 * @property progress
	 * @type Number
	 */
	get progress() {
		return this.totalIssues
			? Math.round((this.closedIssues / this.totalIssues) * 100)
			: 0;
	}
}
