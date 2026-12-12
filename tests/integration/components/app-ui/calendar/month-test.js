/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, focus, render, triggerEvent, triggerKeyEvent } from '@ember/test-helpers';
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

const MILESTONE = {
	id: 'milestone-1',
	kind: 'milestone',
	number: null,
	subject: 'aga-ui-loading',
	status: null,
	start: '2026-11-28',
	end: '2026-11-28',
	assignee: null,
	milestone: { id: '1', name: 'aga-ui-loading' },
	projectCode: 'aprom',
	readOnly: true
};


const RECORD = {
	id: '4712',
	issueNumber: 4712,
	projectShortcode: 'APROM',
	subject: 'Subject 4712',
	status: 'in_progress',
	priority: 'high',
	assignedTo: { id: '7', name: 'Alice Moreno' }
};

const CARD = '.tippy-box [data-test-gantt-tooltip-subject]';

const MONTH = hbs`
  <AppUi::Calendar::Month
    @date="2026-11-15"
    @today="2026-11-28"
    @events={{this.events}}
    @onSelectEvent={{this.onSelectEvent}}
    @onSelectDay={{this.onSelectDay}}
  />
`;

function bar(id) {
	return document.querySelectorAll(`[data-test-calendar-bar="${id}"]`);
}

module('Integration | Component | app-ui/calendar/month', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.selected = [];
		this.days = [];
		this.onSelectEvent = (event) => this.selected.push(event.id);
		this.onSelectDay = (date) => this.days.push(date);
		this.events = [];
	});

	test('it draws six weeks of seven days, Monday first, with the month, outside days and today', async function (assert) {
		await render(MONTH);

		assert.dom('[data-test-calendar-month]').hasAttribute('role', 'grid').hasAttribute('aria-label', 'November 2026');
		assert.dom('[data-test-calendar-weekday]').exists({ count: 7 });
		assert.dom('[data-test-calendar-weekday]').hasText('Mon');
		assert.dom('[data-test-calendar-week]').exists({ count: 6 });
		assert.dom('[role="gridcell"]').exists({ count: 42 });
		assert.dom('[data-test-calendar-day="2026-10-26"]').hasClass('app-ui-calendar-month__day--outside');
		assert.dom('[data-test-calendar-day="2026-11-02"]').doesNotHaveClass('app-ui-calendar-month__day--outside');
		assert.dom('[data-test-calendar-day="2026-11-28"]').hasClass('app-ui-calendar-month__day--today').hasAttribute('aria-current', 'date');
		assert.dom('[data-test-calendar-day="2026-11-28"]').hasAttribute('tabindex', '0', 'today holds the tab stop');
		assert.dom('[tabindex="0"]').exists({ count: 1 });
	});

	test('bars run from start to end, continue on the next week row and show their text', async function (assert) {
		this.events = [issue(4710, '2026-11-24'), issue(4712, '2026-11-27', '2026-12-02'), MILESTONE];
		await render(MONTH);

		assert.strictEqual(bar('issue-4710').length, 1);
		assert.dom(bar('issue-4710')[0]).hasText('#4710 Subject 4710').hasAttribute('data-test-calendar-bar-span', '1');
		assert.dom(bar('issue-4710')[0]).hasClass('app-ui-calendar-month__bar--in-progress');

		let crossing = bar('issue-4712');
		assert.strictEqual(crossing.length, 2, 'the week-crossing bar has a segment on each row');
		assert.dom(crossing[0]).hasAttribute('data-test-calendar-bar-start', '5').hasAttribute('data-test-calendar-bar-span', '3');
		assert.dom(crossing[0]).hasClass('app-ui-calendar-month__bar--continues-after');
		assert.dom(crossing[1]).hasAttribute('data-test-calendar-bar-start', '1').hasAttribute('data-test-calendar-bar-span', '3');
		assert.dom(crossing[1]).hasClass('app-ui-calendar-month__bar--continues-before');

		assert.dom(bar('milestone-1')[0]).hasText('aga-ui-loading due').hasClass('app-ui-calendar-month__bar--milestone');
	});

	test('each day sits under its weekday in one of seven equal columns and each bar spans its days (aprom-5250)', async function (assert) {
		this.events = [issue(4710, '2026-11-24'), issue(4712, '2026-11-27', '2026-12-02'), issue(4714, '2026-11-10', '2026-11-12'), MILESTONE];
		await render(MONTH);

		let box = (selector) => document.querySelector(selector).getBoundingClientRect();
		let near = (a, b) => Math.abs(a - b) <= 1;
		let headers = Array.from(document.querySelectorAll('[data-test-calendar-weekday]')).map((el) => el.getBoundingClientRect());
		let width = headers[0].width;
		assert.ok(width > 0, 'the weekday columns have a width');
		headers.forEach((header, index) => assert.ok(near(header.width, width), `weekday ${index + 1} is as wide as the first`));
		assert.ok(document.querySelectorAll('[data-test-calendar-week="2026-11-09"] [data-test-calendar-bar]').length > 0, 'a week has bars');

		document.querySelectorAll('[data-test-calendar-week]').forEach((week) => {
			week.querySelectorAll('[data-test-calendar-day]').forEach((day) => {
				let column = Number(day.dataset.calendarColumn);
				let rect = day.getBoundingClientRect();
				assert.ok(near(rect.left, headers[column - 1].left), `${day.dataset.testCalendarDay} is under its weekday`);
				assert.ok(near(rect.width, width), `${day.dataset.testCalendarDay} is as wide as its weekday`);
				assert.ok(near(rect.top, week.getBoundingClientRect().top), `${day.dataset.testCalendarDay} starts at the top of its row`);
			});
		});

		document.querySelectorAll('[data-test-calendar-bar]').forEach((el) => {
			let start = Number(el.dataset.testCalendarBarStart);
			let span = Number(el.dataset.testCalendarBarSpan);
			let rect = el.getBoundingClientRect();
			// Within half a column of its edges: a bar one column off fails, its inset margin does not
			assert.ok(Math.abs(rect.left - headers[start - 1].left) < width / 2, `${el.dataset.testCalendarBar} starts in column ${start}`);
			assert.ok(Math.abs(rect.right - headers[start + span - 2].right) < width / 2, `${el.dataset.testCalendarBar} ends in column ${start + span - 1}`);
		});

		let weekRow = box('[data-test-calendar-week="2026-11-09"]');
		let lane = box('[data-test-calendar-bar="issue-4714"]');
		assert.ok(lane.top >= weekRow.top - 1, 'the bar starts inside its week row');
		assert.ok(lane.bottom <= weekRow.bottom + 1, 'the bar ends inside its week row');
		assert.ok(lane.top >= box('[data-test-calendar-day="2026-11-10"] [data-test-calendar-day-number]').bottom - 1, 'the bar is in a lane below the day number');
	});

	test('clicking a bar selects its event; clicking an empty day selects the day', async function (assert) {
		this.events = [issue(4710, '2026-11-24')];
		await render(MONTH);

		await click(bar('issue-4710')[0]);
		assert.deepEqual(this.selected, ['issue-4710']);

		await click('[data-test-calendar-day="2026-11-25"]');
		assert.deepEqual(this.days, ['2026-11-25']);
	});

	test('a crowded day shows two lanes and "+N more", whose popover lists the day', async function (assert) {
		this.events = [
			issue(1, '2026-11-27'),
			issue(2, '2026-11-27', '2026-11-27', { assignee: { id: '7', name: 'Alice Moreno' } }),
			issue(3, '2026-11-27'),
			issue(4, '2026-11-27')
		];
		await render(MONTH);

		let day = '[data-test-calendar-day="2026-11-27"]';
		assert.dom(`${day} [data-test-calendar-more]`).hasAttribute('data-test-calendar-more', '2');
		assert.dom(`${day} [data-test-dropdown-trigger]`).hasText('+2 more');
		assert.strictEqual(document.querySelectorAll('[data-test-calendar-bar]').length, 2, 'two of the four show as bars');

		await click(`${day} [data-test-dropdown-trigger]`);
		assert.dom(`${day} [data-test-dropdown-menu]`).hasClass('is-open');
		assert.dom('[data-test-calendar-popover-row]').exists({ count: 4 });
		assert.dom('[data-test-calendar-popover-row="issue-2"] .app-ui-status-label').exists();
		assert.dom('[data-test-calendar-popover-row="issue-2"] [data-test-avatar]').exists();

		await click('[data-test-calendar-popover-select="issue-3"]');
		assert.deepEqual(this.selected, ['issue-3']);
		assert.dom(`${day} [data-test-dropdown-menu]`).doesNotHaveClass('is-open', 'choosing a row closes the popover');
	});

	test('Esc closes the popover and returns the focus to "+N more"', async function (assert) {
		this.events = [issue(1, '2026-11-27'), issue(2, '2026-11-27'), issue(3, '2026-11-27'), issue(4, '2026-11-27')];
		await render(MONTH);

		let trigger = '[data-test-calendar-day="2026-11-27"] [data-test-dropdown-trigger]';
		await click(trigger);
		await triggerKeyEvent(document, 'keydown', 'Escape');
		assert.dom('[data-test-calendar-day="2026-11-27"] [data-test-dropdown-menu]').doesNotHaveClass('is-open');
		assert.dom(trigger).isFocused();
	});

	test('arrow keys, Home and End move the focus between days', async function (assert) {
		await render(MONTH);

		await focus('[data-test-calendar-day="2026-11-28"]');
		await triggerKeyEvent('[data-test-calendar-day="2026-11-28"]', 'keydown', 'ArrowRight');
		assert.dom('[data-test-calendar-day="2026-11-29"]').isFocused().hasAttribute('tabindex', '0');
		assert.dom('[data-test-calendar-day="2026-11-28"]').hasAttribute('tabindex', '-1');

		await triggerKeyEvent('[data-test-calendar-day="2026-11-29"]', 'keydown', 'ArrowDown');
		assert.dom('[data-test-calendar-day="2026-12-06"]').isFocused('down moves a week, into the next month');

		await triggerKeyEvent('[data-test-calendar-day="2026-12-06"]', 'keydown', 'ArrowDown');
		assert.dom('[data-test-calendar-day="2026-12-06"]').isFocused('past the last row the focus stays');

		await triggerKeyEvent('[data-test-calendar-day="2026-12-06"]', 'keydown', 'Home');
		assert.dom('[data-test-calendar-day="2026-11-30"]').isFocused();
		await triggerKeyEvent('[data-test-calendar-day="2026-11-30"]', 'keydown', 'ArrowUp');
		await triggerKeyEvent('[data-test-calendar-day="2026-11-23"]', 'keydown', 'ArrowLeft');
		assert.dom('[data-test-calendar-day="2026-11-22"]').isFocused();
		await triggerKeyEvent('[data-test-calendar-day="2026-11-22"]', 'keydown', 'End');
		assert.dom('[data-test-calendar-day="2026-11-22"]').isFocused('Sunday is the end of its row');
	});

	test('Enter opens the popover of a day with events and selects a day without', async function (assert) {
		this.events = [issue(4710, '2026-11-24')];
		await render(MONTH);

		await triggerKeyEvent('[data-test-calendar-day="2026-11-25"]', 'keydown', 'Enter');
		assert.deepEqual(this.days, ['2026-11-25']);

		let day = '[data-test-calendar-day="2026-11-24"]';
		assert.dom(`${day} [data-test-calendar-more]`).hasClass('app-ui-calendar-month__more--quiet', 'no "+N more" when all events show');
		await triggerKeyEvent(day, 'keydown', 'Enter');
		assert.dom(`${day} [data-test-dropdown-menu]`).hasClass('is-open');
		assert.dom('[data-test-calendar-popover-select="issue-4710"]').isFocused('the focus goes to the first row');

		await click('[data-test-calendar-popover-select="issue-4710"]');
		assert.deepEqual(this.selected, ['issue-4710']);
	});

	test('an issue bar shows the issue card on hover', async function (assert) {
		this.events = [
			issue(4712, '2026-11-27', '2026-11-29', { assignee: { id: '7', name: 'Alice Moreno' }, record: RECORD }),
			MILESTONE
		];
		await render(MONTH);

		let segment = bar('issue-4712')[0];
		assert.dom(segment).hasAttribute('aria-hidden', 'true');
		assert.dom(`[data-test-calendar-bar="issue-4712"] [data-test-avatar]`).exists('a bar of two days or more shows the assignee');
		await triggerEvent(segment, 'mouseenter');
		assert.dom(CARD).hasText('Subject 4712');
		assert.dom('.tippy-box [data-test-gantt-tooltip-assignee]').includesText('Alice Moreno');
		assert.dom('.tippy-box [data-test-gantt-tooltip-number]').hasText('#4712');
	});

	test('a milestone bar keeps its plain tooltip', async function (assert) {
		this.events = [MILESTONE];
		await render(MONTH);

		let tippy = bar('milestone-1')[0]._tippy;
		assert.strictEqual(tippy.props.content, 'aga-ui-loading due');
		assert.false(tippy.props.interactive);
		await triggerEvent(bar('milestone-1')[0], 'mouseenter');
		assert.dom(CARD).doesNotExist('a milestone has no card');
	});
	test("a shared calendar's issue is faint, reads with its project code and can't be dragged", async function (assert) {
		this.events = [issue(7, '2026-11-10', '2026-11-11', { projectCode: 'AGAIA', projectName: 'Gaia', shared: true, readOnly: true })];
		this.onMoveEvent = () => {};
		await render(hbs`<AppUi::Calendar::Month @date="2026-11-15" @events={{this.events}} @onSelectEvent={{this.onSelectEvent}} @onMoveEvent={{this.onMoveEvent}} />`);

		let [segment] = bar('issue-7');
		assert.dom(segment).hasClass('app-ui-calendar-month__bar--shared');
		assert.dom(segment).doesNotHaveClass('app-ui-calendar-month__bar--movable');
		assert.dom(segment).includesText('AGAIA-7 Subject 7');
		await click(segment);
		assert.deepEqual(this.selected, ['issue-7']);
	});
	test('every week has the same height and the number row does not change when the + shows (aprom-5251)', async function (assert) {
		this.onAddIssue = () => {};
		this.events = [
			issue(1, '2026-11-10'),
			issue(2, '2026-11-10'),
			issue(3, '2026-11-10'),
			issue(4, '2026-11-10'),
			issue(5, '2026-11-10')
		];
		await render(hbs`
      <AppUi::Calendar::Month
        @date="2026-11-15"
        @today="2026-11-28"
        @events={{this.events}}
        @onSelectEvent={{this.onSelectEvent}}
        @onSelectDay={{this.onSelectDay}}
        @onAddIssue={{this.onAddIssue}}
      />
    `);

		// offsetHeight: the test container is scaled, getBoundingClientRect would report scaled pixels
		let height = (selector) => document.querySelector(selector).offsetHeight;
		let empty = height('[data-test-calendar-week="2026-11-16"]');
		let full = height('[data-test-calendar-week="2026-11-09"]');
		assert.ok(empty >= 118, 'a week is at least 118px high');
		assert.ok(Math.abs(empty - full) <= 1, `a full week (${full}) is as high as an empty one (${empty})`);

		let number = '[data-test-calendar-day="2026-11-10"] [data-test-calendar-day-number]';
		let before = height(number);
		let add = document.querySelector('[data-test-calendar-add="2026-11-10"]');
		assert.strictEqual(getComputedStyle(add).position, 'absolute', 'the + is laid over the cell');
		await focus(add);
		assert.ok(Math.abs(height(number) - before) <= 1, 'the number row keeps its height');
		assert.ok(Math.abs(height('[data-test-calendar-week="2026-11-09"]') - full) <= 1, 'the week keeps its height');
	});

	test('each day shows its total, an issue counts on every day it spans, and the label carries it (aprom-5252)', async function (assert) {
		this.events = [issue(1, '2026-11-10', '2026-11-12'), issue(2, '2026-11-11'), MILESTONE];
		await render(MONTH);
		let count = (date) => document.querySelector(`[data-test-calendar-day="${date}"] [data-test-calendar-day-count]`);
		assert.strictEqual(count('2026-11-10').textContent.trim(), '1');
		assert.strictEqual(count('2026-11-11').textContent.trim(), '2');
		assert.strictEqual(count('2026-11-12').textContent.trim(), '1');
		assert.strictEqual(count('2026-11-28').textContent.trim(), '1', 'a milestone counts');
		assert.strictEqual(count('2026-11-13').textContent.trim(), '', 'a day without events shows no number');
		assert.ok(document.querySelector('[data-test-calendar-day="2026-11-11"]').getAttribute('aria-label').includes('2 events'));
	});
});
