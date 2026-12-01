/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const ALICE = { id: 'demo-alice', name: 'Alice Moreno' };
const BILAL = { id: 'demo-bilal', name: 'Bilal Khan' };

/**
 * An issue event in the shape of `utils/calendar/events.js`; editable, so its row reports the tap to the log.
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
		milestone: null,
		projectCode: 'aprom',
		readOnly: false
	};
}

/**
 * The Component Library demo of AppUi::Calendar::Agenda: November 2026 with single-day and multi-day issues (one
 * starting in October) and a milestone; controls empty the month and lengthen the subjects. Taps go to the event log.
 *
 * @class DeveloperDemosCalendarAgendaComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class DeveloperDemosCalendarAgendaComponent extends Component {
	@tracked empty = false;
	@tracked longSubjects = false;

	/**
	 * The demo's events, in date order.
	 *
	 * @property events
	 * @type Array
	 * @for DeveloperDemosCalendarAgendaComponent
	 * @public
	 */
	get events() {
		if (this.empty) {
			return [];
		}
		let long = (subject) => (this.longSubjects ? `${subject}: a subject long enough to wrap onto several lines of the row` : subject);
		return [
			issue(4700, long('Carried over'), 'in_progress', '2026-10-28', '2026-11-03', BILAL),
			issue(4715, long('Retro'), 'in_progress', '2026-11-02'),
			issue(4710, long('Gantt colours'), 'done', '2026-11-24'),
			issue(4712, long('Editor'), 'in_progress', '2026-11-27', '2026-12-02', BILAL),
			issue(4752, long('Header'), 'in_review', '2026-11-27', '2026-11-27', ALICE),
			{
				id: 'milestone-demo',
				kind: 'milestone',
				number: null,
				subject: 'aga-ui-loading',
				status: null,
				start: '2026-11-28',
				end: '2026-11-28',
				assignee: null,
				milestone: null,
				projectCode: 'aprom',
				readOnly: true
			}
		];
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
	reset() {
		this.empty = false;
		this.longSubjects = false;
	}
}
