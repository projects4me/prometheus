/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const ALICE = { id: 'demo-alice', name: 'Alice Moreno' };
const BILAL = { id: 'demo-bilal', name: 'Bilal Khan' };
const RELEASE = { id: 'demo-milestone', name: 'aga-calendar' };

/**
 * An issue event in the shape of `utils/calendar/events.js`, for the issue record id `demo-<number>`.
 */
function issue(number, subject, status, start, end = start, assignee = null) {
	return {
		id: `issue-demo-${number}`,
		kind: 'issue',
		number,
		subject,
		status,
		start,
		end,
		assignee,
		milestone: RELEASE,
		projectCode: 'aprom',
		readOnly: false
	};
}

/**
 * Twenty issues on Thursday 12, to show the "+N" overflow (aprom-5545).
 *
 * @property CROWDED
 * @type Array
 * @final
 * @private
 */
const CROWDED = Array.from({ length: 20 }, (_, index) =>
	issue(4900 + index, `Crowded issue ${index + 1}`, index % 2 ? 'new' : 'in_progress', '2026-11-12')
);

/**
 * The Component Library demo of AppUi::Calendar::TimeGrid: the week of 9 November 2026 with estimated, chained and
 * unestimated issues, an issue going on into the next week and a milestone due on Friday; controls switch to the
 * Day view, the "blocks" link and the estimates. Selections go to the event log.
 *
 * @class DeveloperDemosCalendarTimeGridComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class DeveloperDemosCalendarTimeGridComponent extends Component {
	@tracked dayView = false;
	@tracked chained = true;
	@tracked estimated = true;
	@tracked crowded = false;

	/**
	 * The demo's events, in date order.
	 *
	 * @property events
	 * @type Array
	 * @for DeveloperDemosCalendarTimeGridComponent
	 * @public
	 */
	get events() {
		return [
			issue(4801, 'API contract', 'done', '2026-11-09', '2026-11-10', ALICE),
			issue(4802, 'Issue form', 'in_progress', '2026-11-09', '2026-11-11', BILAL),
			issue(4803, 'Design review', 'in_review', '2026-11-10'),
			issue(4804, 'Release notes', 'new', '2026-11-10', '2026-11-10', ALICE),
			{
				id: 'milestone-demo',
				kind: 'milestone',
				number: null,
				subject: RELEASE.name,
				status: null,
				start: '2026-11-13',
				end: '2026-11-13',
				assignee: null,
				milestone: RELEASE,
				projectCode: 'aprom',
				readOnly: true
			},
			issue(4805, 'Calendar page', 'pending', '2026-11-13', '2026-11-17', BILAL),
			...(this.crowded ? CROWDED : []),
		];
	}

	/**
	 * The "blocks" links, by issue record id: #4801 blocks #4802 while the control is on.
	 *
	 * @property blocksLinks
	 * @type Array
	 * @for DeveloperDemosCalendarTimeGridComponent
	 * @public
	 */
	get blocksLinks() {
		return this.chained ? [{ sourceId: 'demo-4801', targetId: 'demo-4802' }] : [];
	}

	/**
	 * The estimates in hours, by issue record id, while the control is on.
	 *
	 * @property estimates
	 * @type Object
	 * @for DeveloperDemosCalendarTimeGridComponent
	 * @public
	 */
	get estimates() {
		return this.estimated ? { 'demo-4801': 6, 'demo-4802': 8, 'demo-4805': 12 } : {};
	}

	@action
	toggle(key) {
		this[key] = !this[key];
	}

	@action
	selectEvent(log, event) {
		log.log('selectEvent', event.id);
	}

	@action
	moveEvent(log, event, days) {
		log.log('moveEvent', event.id, days);
	}

	@action
	reset() {
		this.dayView = false;
		this.chained = true;
		this.estimated = true;
		this.crowded = false;
	}
}
