/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const DAY = '2026-11-27';

function issue(number, subject, status, start = DAY, end = start) {
	return {
		id: `issue-demo-${number}`,
		kind: 'issue',
		number,
		subject,
		status,
		start,
		end,
		assignee: null,
		milestone: null,
		projectCode: 'aprom',
		readOnly: false
	};
}

/**
 * Component Library demo of AppUi::Calendar::DayPanel: a day over a stand-in page, with controls for the loading,
 * error and empty states. Steps, selections and close go to the event log.
 *
 * @class DeveloperDemosCalendarDayPanelComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class DeveloperDemosCalendarDayPanelComponent extends Component {
	@tracked open = true;
	@tracked loading = false;
	@tracked error = false;
	@tracked empty = false;

	/**
	 * The demo's day.
	 *
	 * @property events
	 * @type Array
	 * @for DeveloperDemosCalendarDayPanelComponent
	 * @public
	 */
	get events() {
		if (this.empty) {
			return [];
		}
		return [
			issue(4712, 'Editor', 'in_progress', DAY, '2026-12-02'),
			issue(4752, 'Header: a subject long enough to wrap onto a second line in the panel', 'in_review'),
			issue(4760, 'Release notes', 'new'),
			issue(4761, 'Docs links', 'new'),
			issue(4710, 'Gantt colours', 'in_progress', '2026-11-20', '2026-12-02')
		];
	}

	@action
	toggle(key) {
		this[key] = !this[key];
	}

	@action
	reopen() {
		this.open = true;
	}

	@action
	step(log, direction) {
		log.log('step', String(direction));
	}

	@action
	select(log, event, order) {
		log.log('select', event.id, order.join(','));
	}

	@action
	closed(log) {
		log.log('close');
		this.open = false;
	}

	@action
	reset() {
		this.open = true;
		this.loading = false;
		this.error = false;
		this.empty = false;
	}
}
