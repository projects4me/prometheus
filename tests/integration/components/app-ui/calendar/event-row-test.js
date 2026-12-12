/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

function issue(extra = {}) {
	return { id: 'issue-1', kind: 'issue', number: 1, subject: 'Subject 1', status: 'in_progress', start: '2026-11-02', end: '2026-11-02', assignee: null, projectCode: 'aprom', readOnly: false, ...extra };
}

const ROW = hbs`<AppUi::Calendar::EventRow @event={{this.event}} @dates="Nov 2" @day={{this.day}} @projectCode="aprom" @onSelect={{this.onSelect}} />`;

module('Integration | Component | app-ui/calendar/event-row', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.selected = [];
		this.onSelect = (event) => this.selected.push(event.id);
	});

	test('a selectable row is a button that reports the event', async function (assert) {
		this.set('event', issue());
		this.set('day', 'Mon 02');
		await render(ROW);
		assert.dom('button[data-test-calendar-agenda-select="issue-1"]').exists();
		assert.dom('[data-test-calendar-agenda-day]').hasText('Mon 02');
		assert.dom('[data-test-calendar-agenda-title]').hasText('#1 Subject 1');
		assert.dom('[data-test-calendar-agenda-dates]').hasText('Nov 2');
		await click('[data-test-calendar-agenda-select="issue-1"]');
		assert.deepEqual(this.selected, ['issue-1']);
	});

	test('a selectable row without a day has no day column', async function (assert) {
		this.set('event', issue());
		await render(ROW);
		assert.dom('[data-test-calendar-agenda-day]').doesNotExist();
		assert.dom('[data-test-calendar-agenda-title]').hasText('#1 Subject 1');
	});

	test('a read-only issue links to its page, with and without a day', async function (assert) {
		this.set('event', issue({ readOnly: true }));
		this.set('day', 'Mon 02');
		await render(ROW);
		assert.dom('a[data-test-calendar-agenda-link="issue-1"]').exists();
		assert.dom('button[data-test-calendar-agenda-select]').doesNotExist();
		assert.dom('[data-test-calendar-agenda-day]').hasText('Mon 02');
		this.set('day', null);
		await settled();
		assert.dom('[data-test-calendar-agenda-day]').doesNotExist();
	});

	test('a milestone shows the flag and "<name> due"', async function (assert) {
		this.set('event', { id: 'm1', kind: 'milestone', subject: 'Beta', start: '2026-11-02', end: '2026-11-02' });
		await render(ROW);
		assert.dom('.app-ui-calendar-event-row__meta .app-ui-icon').exists();
		assert.dom('[data-test-calendar-agenda-title]').hasText('Beta due');
		assert.dom('button[data-test-calendar-agenda-select="m1"]').exists();
		await click('[data-test-calendar-agenda-select="m1"]');
		assert.deepEqual(this.selected, ['m1']);
	});

	test('a read-only issue without a project code or a number is a button', async function (assert) {
		this.set('event', issue({ readOnly: true }));
		await render(hbs`<AppUi::Calendar::EventRow @event={{this.event}} @dates="Nov 2" @onSelect={{this.onSelect}} />`);
		assert.dom('button[data-test-calendar-agenda-select="issue-1"]').exists();
		this.set('event', issue({ readOnly: true, number: null }));
		await render(ROW);
		assert.dom('button[data-test-calendar-agenda-select="issue-1"]').exists();
		assert.dom('[data-test-calendar-agenda-title]').hasText('Subject 1');
	});

	test('a button row without @onSelect does not throw on click', async function (assert) {
		this.set('event', issue());
		await render(hbs`<AppUi::Calendar::EventRow @event={{this.event}} @dates="Nov 2" />`);
		await click('[data-test-calendar-agenda-select="issue-1"]');
		assert.dom('[data-test-calendar-agenda-select="issue-1"]').exists();
	});
});
