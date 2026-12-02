/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const ALICE = { id: 'demo-alice', name: 'Alice Moreno' };
const BILAL = { id: 'demo-bilal', name: 'Bilal Khan' };
const RELEASE = { id: 'demo-milestone', name: 'aga-ui-loading' };

/**
 * An issue event in the shape of `utils/calendar/events.js`.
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
 * The Component Library demo of AppUi::Calendar::Month: November 2026 with single-day, multi-day and week-crossing
 * bars, a milestone due date and today on Saturday 28; controls add a crowded day ("+N more") and long subjects.
 * Selections go to the event log.
 *
 * @class DeveloperDemosCalendarMonthComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class DeveloperDemosCalendarMonthComponent extends Component {
	@tracked crowded = true;
	@tracked longSubjects = false;

	/**
	 * The demo's events, in date order.
	 *
	 * @property events
	 * @type Array
	 * @for DeveloperDemosCalendarMonthComponent
	 * @public
	 */
	get events() {
		let long = (subject) =>
			this.longSubjects ? `${subject}: a subject long enough to be cut off with an ellipsis in its bar` : subject;
		let events = [
			issue(4715, long('Retro'), 'in_progress', '2026-11-02'),
			issue(4720, long('Sprint planning'), 'new', '2026-11-10', '2026-11-12', ALICE),
			issue(4710, long('Gantt colours'), 'done', '2026-11-24'),
			issue(4712, long('Editor'), 'in_progress', '2026-11-27', '2026-12-02', BILAL),
			issue(4752, long('Header'), 'in_review', '2026-11-27'),
			{
				id: 'milestone-demo',
				kind: 'milestone',
				number: null,
				subject: RELEASE.name,
				status: null,
				start: '2026-11-28',
				end: '2026-11-28',
				assignee: null,
				milestone: RELEASE,
				projectCode: 'aprom',
				readOnly: true
			},
			issue(4716, long('Board error'), 'feedback', '2026-11-30')
		];
		if (this.crowded) {
			events.push(
				issue(4760, long('Release notes'), 'pending', '2026-11-27', '2026-11-27', ALICE),
				issue(4761, long('Docs links'), 'new', '2026-11-27')
			);
		}
		return events.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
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
	selectDay(log, date) {
		log.log('selectDay', date);
	}

	@action
	moveEvent(log, event, days) {
		log.log('moveEvent', event.id, days);
	}

	@action
	reset() {
		this.crowded = true;
		this.longSubjects = false;
	}
}
