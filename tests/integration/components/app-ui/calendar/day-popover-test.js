/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, fillIn, focus, render, triggerEvent, triggerKeyEvent } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

const DAY = '2026-11-27';
const POPOVER = `[data-test-calendar-popover="${DAY}"]`;
const TRIGGER = `[data-test-calendar-day="${DAY}"] [data-test-dropdown-trigger]`;
const MENU = `[data-test-calendar-day="${DAY}"] [data-test-dropdown-menu]`;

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

const MILESTONE = {
	id: 'milestone-1',
	kind: 'milestone',
	number: null,
	subject: 'aga-ui-loading',
	status: null,
	start: DAY,
	end: DAY,
	assignee: null,
	milestone: { id: '1', name: 'aga-ui-loading' },
	projectCode: 'aprom',
	readOnly: true
};

function crowded() {
	let events = [];
	for (let n = 1; n <= 60; n++) {
		events.push(issue(n, DAY, DAY, { status: n % 2 ? 'new' : 'in_progress' }));
	}
	events.push(issue(100, '2026-11-20', '2026-12-02', { subject: 'Long running' }));
	events.push(issue(101, DAY, '2026-12-01', { subject: 'Starts here' }));
	events.push(MILESTONE);
	return events;
}

const MONTH = hbs`
  <AppUi::Calendar::Month
    @date="2026-11-15"
    @today="2026-11-28"
    @events={{this.events}}
    @statusOrder={{this.order}}
    @onSelectEvent={{this.onSelectEvent}}
  />
`;

module('Integration | Component | app-ui/calendar/day-popover', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.selected = [];
		this.onSelectEvent = (event) => this.selected.push(event.id);
		this.events = [];
		this.order = ['new', 'in_progress', 'done'];
	});

	test('it opens on Due today and the counts add up to the total', async function (assert) {
		this.events = crowded();
		await render(MONTH);
		await click(TRIGGER);

		assert.dom(`${POPOVER} [data-test-day-popover-title]`).hasText('Fri, November 27');
		assert.dom(`${POPOVER} [data-test-day-popover-total]`).hasText('63 issues');
		assert.dom(`${POPOVER} [data-test-day-popover-segment="due"]`).hasAttribute('aria-pressed', 'true').hasText('Due today 61');
		assert.dom(`${POPOVER} [data-test-day-popover-segment="starts"]`).hasText('Starts today 1');
		assert.dom(`${POPOVER} [data-test-day-popover-segment="ongoing"]`).hasText('Ongoing 1');
		assert.dom(`${POPOVER} [data-test-calendar-popover-row]`).exists({ count: 61 });
		assert.dom(`${POPOVER} [data-test-day-popover-group="milestones"]`).exists('milestones are under Due today');
		assert.dom(`${POPOVER} [data-test-day-popover-showing]`).hasText('');
	});

	test('the segments switch the list', async function (assert) {
		this.events = crowded();
		await render(MONTH);
		await click(TRIGGER);

		await click(`${POPOVER} [data-test-day-popover-segment="starts"]`);
		assert.dom(`${POPOVER} [data-test-calendar-popover-row]`).exists({ count: 1 });
		assert.dom(`${POPOVER} [data-test-calendar-popover-select="issue-101"]`).exists();
		assert.dom(`${POPOVER} [data-test-day-popover-segment="starts"]`).hasAttribute('aria-pressed', 'true');
		assert.dom(`${POPOVER} [data-test-day-popover-segment="due"]`).hasAttribute('aria-pressed', 'false');

		await click(`${POPOVER} [data-test-day-popover-segment="ongoing"]`);
		assert.dom(`${POPOVER} [data-test-calendar-popover-select="issue-100"]`).exists();
	});

	test('when Due today is empty it opens on the first segment with events', async function (assert) {
		this.events = [issue(100, '2026-11-20', '2026-12-02'), issue(101, DAY, '2026-12-01')];
		await render(MONTH);
		await click(TRIGGER);

		assert.dom(`${POPOVER} [data-test-day-popover-segment="starts"]`).hasAttribute('aria-pressed', 'true');
		assert.dom(`${POPOVER} [data-test-calendar-popover-select="issue-101"]`).exists();
	});

	test('the list is grouped by status in the project order', async function (assert) {
		this.events = [issue(1, DAY, DAY, { status: 'done' }), issue(2, DAY, DAY, { status: 'new' }), issue(3, DAY, DAY, { status: 'new' })];
		await render(MONTH);
		await click(TRIGGER);

		let keys = [...document.querySelectorAll(`${POPOVER} [data-test-day-popover-group]`)].map((el) => el.dataset.testDayPopoverGroup);
		assert.deepEqual(keys, ['new', 'done']);
		assert.dom(`${POPOVER} [data-test-day-popover-group="new"] h3`).includesText('· 2');
	});

	test('the filter narrows by number or subject and the footer says how many', async function (assert) {
		this.events = crowded();
		await render(MONTH);
		await click(TRIGGER);

		await fillIn(`${POPOVER} .field-search__input`, '#42');
		assert.dom(`${POPOVER} [data-test-calendar-popover-row]`).exists({ count: 1 });
		assert.dom(`${POPOVER} [data-test-day-popover-showing]`).hasText('Showing 1 of 61');
		assert.dom(`${POPOVER} [data-test-day-popover-segment="due"]`).hasText('Due today 61', 'counts ignore the filter');

		await fillIn(`${POPOVER} .field-search__input`, 'nothing like this');
		assert.dom(`${POPOVER} [data-test-day-popover-empty]`).exists();
		assert.dom(`${POPOVER} [data-test-day-popover-showing]`).hasText('Showing 0 of 61');

		await fillIn(`${POPOVER} .field-search__input`, '');
		assert.dom(`${POPOVER} [data-test-day-popover-showing]`).hasText('');
	});

	test('an empty segment shows the empty state', async function (assert) {
		this.events = [issue(1, DAY, DAY)];
		await render(MONTH);
		await click(TRIGGER);
		await click(`${POPOVER} [data-test-day-popover-segment="ongoing"]`);

		assert.dom(`${POPOVER} [data-test-day-popover-empty]`).exists();
		assert.dom(`${POPOVER} [data-test-day-popover-segment="ongoing"]`).hasText('Ongoing 0');
	});

	test('only the list scrolls', async function (assert) {
		this.events = crowded();
		await render(MONTH);
		await click(TRIGGER);

		let list = document.querySelector(`${POPOVER} [data-test-day-popover-list]`);
		assert.strictEqual(getComputedStyle(list).overflowY, 'auto');
		assert.true(list.scrollHeight > list.clientHeight, 'a long list scrolls inside the popover');
		assert.notStrictEqual(getComputedStyle(document.querySelector(POPOVER)).overflowY, 'auto');
	});

	test('arrow keys move through the rows and Esc closes and returns the focus', async function (assert) {
		this.events = [issue(1, DAY, DAY), issue(2, DAY, DAY), issue(3, DAY, DAY), issue(4, DAY, DAY)];
		await render(MONTH);
		await click(TRIGGER);

		let rows = [...document.querySelectorAll(`${POPOVER} [data-test-calendar-popover-select]`)];
		assert.strictEqual(rows.length, 4);
		await focus(rows[0]);
		await triggerKeyEvent(rows[0], 'keydown', 'ArrowDown');
		assert.strictEqual(document.activeElement, rows[1], 'Down moves to the next row');
		await triggerKeyEvent(rows[1], 'keydown', 'ArrowUp');
		assert.strictEqual(document.activeElement, rows[0], 'Up moves back');

		await triggerKeyEvent(document, 'keydown', 'Escape');
		assert.dom(MENU).doesNotHaveClass('is-open');
		assert.dom(TRIGGER).isFocused();
	});

	test('the close button closes it and a row selects the event', async function (assert) {
		this.events = [issue(1, DAY, DAY), issue(2, DAY, DAY), issue(3, DAY, DAY), issue(4, DAY, DAY)];
		await render(MONTH);
		await click(TRIGGER);
		await click(`${POPOVER} [data-test-day-popover-close]`);
		assert.dom(MENU).doesNotHaveClass('is-open');

		await click(TRIGGER);
		await click(`${POPOVER} [data-test-calendar-popover-select="issue-2"]`);
		assert.deepEqual(this.selected, ['issue-2']);
		assert.dom(MENU).doesNotHaveClass('is-open');
	});

	test('the open-all link counts the issues of the day, not its milestones', async function (assert) {
		this.events = [issue(1, DAY, DAY), issue(2, DAY, DAY), MILESTONE];
		await render(MONTH);
		await click(TRIGGER);
		assert.dom(`${POPOVER} [data-test-day-popover-open-all]`).includesText('2');

		this.set('events', [MILESTONE]);
		assert.dom(`${POPOVER} [data-test-day-popover-open-all]`).doesNotExist('a day of milestones only has no link');
	});
});

module('Integration | Component | app-ui/calendar/day-popover layout', function (hooks) {
	setupRenderingTest(hooks);

	test('a day of 40 long events scrolls only the list; rows stay inside the popover, left-aligned', async function (assert) {
		this.order = ['new', 'in_progress', 'done'];
		this.onSelectEvent = () => {};
		this.events = Array.from({ length: 40 }, (_, i) => issue(i + 1, DAY, DAY, { subject: 'x'.repeat(200) }));
		await render(MONTH);
		await click(TRIGGER);

		let popover = document.querySelector(POPOVER);
		let list = popover.querySelector('[data-test-day-popover-list]');
		assert.ok(list.scrollHeight > list.clientHeight, 'the list scrolls');
		assert.strictEqual(getComputedStyle(list).overflowY, 'auto');
		let head = popover.querySelector('[data-test-day-popover-title]').getBoundingClientRect();
		let footer = popover.querySelector('[data-test-day-popover-footer]').getBoundingClientRect();
		list.scrollTop = list.scrollHeight;
		assert.strictEqual(popover.querySelector('[data-test-day-popover-title]').getBoundingClientRect().top, head.top, 'the header stays');
		assert.strictEqual(popover.querySelector('[data-test-day-popover-footer]').getBoundingClientRect().top, footer.top, 'the footer stays');

		let box = popover.getBoundingClientRect();
		for (let row of popover.querySelectorAll('[data-test-calendar-popover-row]')) {
			let r = row.getBoundingClientRect();
			assert.ok(r.width <= box.width, 'no row is wider than the popover');
			assert.notStrictEqual(getComputedStyle(row).textAlign, 'center', 'not centred');
		}
		assert.dom(`${POPOVER} [data-test-day-popover-count]`).hasText('40 due today');
	});

	test('a popover row shows the issue card on hover', async function (assert) {
		this.events = [issue(100, DAY, DAY, { record: { id: '100', issueNumber: 100, projectShortcode: 'APROM', subject: 'Popover subject', status: 'new' } })];
		await render(MONTH);
		await click(TRIGGER);

		await triggerEvent(`${POPOVER} [data-test-calendar-popover-row="issue-100"]`, 'mouseenter');
		assert.dom('.tippy-box [data-test-gantt-tooltip-subject]').hasText('Popover subject');
	});
});
