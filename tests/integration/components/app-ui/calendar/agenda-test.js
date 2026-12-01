/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

function issue(number, start, end = start, extra = {}) {
	return {
		id: `issue-${number}`,
		kind: 'issue',
		number,
		subject: `Subject ${number}`,
		status: 'in_progress',
		start,
		end,
		assignee: null,
		milestone: null,
		projectCode: 'aprom',
		readOnly: false,
		...extra
	};
}

const AGENDA = hbs`<AppUi::Calendar::Agenda @date="2026-11-15" @events={{this.events}} @onSelectEvent={{this.onSelectEvent}} />`;

function rowIds() {
	return Array.from(document.querySelectorAll('[data-test-calendar-agenda-row]')).map((row) => row.dataset.testCalendarAgendaRow);
}

module('Integration | Component | app-ui/calendar/agenda', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.selected = [];
		this.onSelectEvent = (event) => this.selected.push(event.id);
	});

	test('it lists one row per event in date order with the day and the title', async function (assert) {
		this.set('events', [issue(1, '2026-11-02'), issue(2, '2026-11-24'), issue(3, '2026-11-27')]);
		await render(AGENDA);
		assert.deepEqual(rowIds(), ['issue-1', 'issue-2', 'issue-3']);
		assert.dom('[data-test-calendar-agenda-row="issue-1"] [data-test-calendar-agenda-day]').hasText('Mon 02');
		assert.dom('[data-test-calendar-agenda-row="issue-1"] [data-test-calendar-agenda-title]').hasText('#1 Subject 1');
		assert.dom('[data-test-calendar-agenda-row="issue-1"] .app-ui-status-label').exists();
	});

	test('a multi-day issue shows once, on its first day of the month', async function (assert) {
		this.set('events', [
			issue(1, '2026-10-28', '2026-11-03'),
			issue(2, '2026-11-02'),
			issue(3, '2026-11-27', '2026-12-02'),
			issue(4, '2026-12-05')
		]);
		await render(AGENDA);
		assert.deepEqual(rowIds(), ['issue-1', 'issue-2', 'issue-3']);
		assert.dom('[data-test-calendar-agenda-row="issue-1"] [data-test-calendar-agenda-day]').hasText('Sun 01');
		assert.dom('[data-test-calendar-agenda-row="issue-3"] [data-test-calendar-agenda-dates]').hasText('Nov 27 – Dec 2');
	});

	test('it shows the empty state for a month without events', async function (assert) {
		this.set('events', [issue(1, '2026-12-05')]);
		await render(AGENDA);
		assert.dom('[data-test-calendar-agenda-row]').doesNotExist();
		assert.dom('[data-test-calendar-agenda-empty]').includesText('Nothing scheduled this month.');
	});

	test('tapping a row selects its event', async function (assert) {
		this.set('events', [issue(1, '2026-11-02'), issue(2, '2026-11-03')]);
		await render(AGENDA);
		await click('[data-test-calendar-agenda-select="issue-2"]');
		assert.deepEqual(this.selected, ['issue-2']);
	});

	test('a read-only issue links to its page instead', async function (assert) {
		this.set('events', [issue(1, '2026-11-02', '2026-11-02', { readOnly: true })]);
		await render(AGENDA);
		assert.dom('[data-test-calendar-agenda-link="issue-1"]').exists();
		assert.dom('[data-test-calendar-agenda-select]').doesNotExist();
	});

	test('a milestone row reads "<name> due" and issues show their assignee', async function (assert) {
		this.set('events', [
			issue(1, '2026-11-02', '2026-11-02', { assignee: { id: '7', name: 'Alice Moreno' } }),
			{
				id: 'milestone-1',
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
		]);
		await render(AGENDA);
		assert.dom('[data-test-calendar-agenda-row="issue-1"] [data-test-user-chip-name]').hasText('Alice Moreno');
		assert.dom('[data-test-calendar-agenda-row="milestone-1"] [data-test-calendar-agenda-title]').hasText('aga-ui-loading due');
		await click('[data-test-calendar-agenda-select="milestone-1"]');
		assert.deepEqual(this.selected, ['milestone-1']);
	});
});
