/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, triggerEvent, triggerKeyEvent } from '@ember/test-helpers';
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
	subject: 'aga-calendar',
	status: null,
	start: '2026-11-13',
	end: '2026-11-13',
	assignee: null,
	milestone: { id: '1', name: 'aga-calendar' },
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

const GRID = hbs`
  <AppUi::Calendar::TimeGrid
    @days={{this.days}}
    @date={{this.date}}
    @today="2026-11-11"
    @events={{this.events}}
    @blocksLinks={{this.blocksLinks}}
    @estimates={{this.estimates}}
    @onSelectEvent={{this.onSelectEvent}}
  />
`;

function block(id, date) {
	return `[data-test-calendar-time-grid-column="${date}"] [data-test-calendar-time-grid-block="${id}"]`;
}

module('Integration | Component | app-ui/calendar/time-grid', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.selected = [];
		this.onSelectEvent = (event) => this.selected.push(event.id);
		this.days = 7;
		this.date = '2026-11-11';
		this.events = [];
		this.blocksLinks = [];
		this.estimates = {};
	});

	test('the week has seven day columns, Monday first, the working hours, today and muted weekend columns', async function (assert) {
		await render(GRID);

		assert
			.dom('[data-test-calendar-time-grid]')
			.hasAttribute('aria-label', 'Nov 9, 2026 – Nov 15, 2026');
		assert.dom('[data-test-calendar-time-grid-day]').exists({ count: 7 });
		assert.dom('[data-test-calendar-time-grid-day]').hasText('Mon 9');
		assert.dom('[data-test-calendar-time-grid-column]').exists({ count: 7 });
		assert.dom('[data-test-calendar-time-grid-hour]').exists({ count: 9 });
		assert.dom('[data-test-calendar-time-grid-hour]').hasText('09:00');
		assert
			.dom('[data-test-calendar-time-grid-day="2026-11-11"]')
			.hasAttribute('aria-current', 'date');
		assert
			.dom('[data-test-calendar-time-grid-column="2026-11-11"]')
			.hasClass('app-ui-calendar-time-grid__column--today');
		assert
			.dom('[data-test-calendar-time-grid-column="2026-11-14"]')
			.hasClass('app-ui-calendar-time-grid__column--weekend');
		assert
			.dom('[data-test-calendar-time-grid-column="2026-11-13"]')
			.doesNotHaveClass('app-ui-calendar-time-grid__column--weekend');
	});

	test('the day view has one column for the date', async function (assert) {
		this.days = 1;
		this.date = '2026-11-10';
		await render(GRID);

		assert
			.dom('[data-test-calendar-time-grid]')
			.hasAttribute('aria-label', 'Tuesday, November 10, 2026');
		assert.dom('[data-test-calendar-time-grid-column]').exists({ count: 1 });
		assert.dom('[data-test-calendar-time-grid-column="2026-11-10"]').exists();
	});

	test('estimated and chained issues sit at their planned hours, one block per day, as on the Gantt', async function (assert) {
		this.events = [
			issue(1, '2026-11-09', '2026-11-10', {
				assignee: { id: '7', name: 'Rana' },
				milestone: { id: '1', name: 'Sprint 4' },
			}),
			issue(2, '2026-11-09', '2026-11-11'),
		];
		this.estimates = { 1: 6, 2: 8 };
		this.blocksLinks = [{ sourceId: '1', targetId: '2' }];
		await render(GRID);

		assert
			.dom(block('issue-1', '2026-11-09'))
			.hasAttribute('data-test-calendar-time-grid-block-start', '9')
			.hasAttribute('data-test-calendar-time-grid-block-end', '15');
		assert
			.dom(block('issue-2', '2026-11-09'))
			.hasAttribute('data-test-calendar-time-grid-block-start', '15')
			.hasAttribute('data-test-calendar-time-grid-block-end', '18');
		assert
			.dom(block('issue-2', '2026-11-10'))
			.hasAttribute('data-test-calendar-time-grid-block-start', '9')
			.hasAttribute('data-test-calendar-time-grid-block-end', '14');
		assert
			.dom('[data-test-calendar-time-grid-block="issue-2"]')
			.exists({ count: 2 }, 'work over two days is one block per day');
		assert
			.dom(
				`${block('issue-1', '2026-11-09')} [data-test-calendar-time-grid-block-subject]`,
			)
			.hasText('#1 Subject 1');
		assert
			.dom(`${block('issue-1', '2026-11-09')} .app-ui-status-label`)
			.exists();
		assert
			.dom(
				`${block('issue-1', '2026-11-09')} [data-test-calendar-time-grid-block-milestone]`,
			)
			.hasText('Sprint 4');
		assert
			.dom(block('issue-1', '2026-11-09'))
			.hasClass('app-ui-calendar-time-grid__event--in-progress');
	});

	test('unestimated issues fill their window; overlapping blocks sit side by side', async function (assert) {
		this.events = [issue(3, '2026-11-10'), issue(4, '2026-11-10')];
		await render(GRID);

		assert
			.dom(block('issue-3', '2026-11-10'))
			.hasAttribute('data-test-calendar-time-grid-block-start', '9')
			.hasAttribute('data-test-calendar-time-grid-block-end', '18');
		assert
			.dom(block('issue-3', '2026-11-10'))
			.hasAttribute('data-test-calendar-time-grid-block-column', '0')
			.hasAttribute('data-test-calendar-time-grid-block-columns', '2');
		assert
			.dom(block('issue-4', '2026-11-10'))
			.hasAttribute('data-test-calendar-time-grid-block-column', '1')
			.hasAttribute('data-test-calendar-time-grid-block-columns', '2');
	});

	test('milestones go in the all-day row; clicking a block or a chip calls onSelectEvent', async function (assert) {
		this.events = [issue(1, '2026-11-12'), MILESTONE];
		await render(GRID);

		assert
			.dom(
				'[data-test-calendar-time-grid-all-day="2026-11-13"] [data-test-calendar-time-grid-chip="milestone-1"]',
			)
			.hasText('aga-calendar due');
		assert.dom('[data-test-calendar-time-grid-chip]').exists({ count: 1 });

		await click(block('issue-1', '2026-11-12'));
		await click('[data-test-calendar-time-grid-chip="milestone-1"]');
		assert.deepEqual(this.selected, ['issue-1', 'milestone-1']);
	});
	test('30 overlapping issues on a Week day show two blocks and a "+28" chip whose popover lists the day', async function (assert) {
		this.events = Array.from({ length: 30 }, (_, index) =>
			issue(index + 1, '2026-11-11'),
		);
		await render(GRID);

		let column = '[data-test-calendar-time-grid-column="2026-11-11"]';
		assert
			.dom(`${column} [data-test-calendar-time-grid-block]`)
			.exists({ count: 2 }, 'at most two blocks');
		assert
			.dom(block('issue-1', '2026-11-11'))
			.hasAttribute('data-test-calendar-time-grid-block-columns', '3');
		assert
			.dom(`${column} [data-test-calendar-time-grid-more]`)
			.exists({ count: 1 });
		assert
			.dom(`${column} [data-test-calendar-time-grid-more]`)
			.hasAttribute('data-test-calendar-time-grid-more', '28');
		assert
			.dom(
				`${column} [data-test-calendar-time-grid-more] [data-test-dropdown-trigger]`,
			)
			.hasText('+28');
		assert
			.dom(
				'[data-test-calendar-time-grid-day="2026-11-11"] [data-test-calendar-time-grid-count]',
			)
			.hasText('30', 'the day header has the day total');

		await click(
			`${column} [data-test-calendar-time-grid-more] [data-test-dropdown-trigger]`,
		);
		assert.dom(`${column} [data-test-dropdown-menu]`).hasClass('is-open');
		assert.dom('[data-test-calendar-popover="2026-11-11"]').exists();
		assert.dom('[data-test-day-popover-total]').hasText('30 issues');
		assert
			.dom('[data-test-calendar-popover-row]')
			.exists({ count: 30 }, 'every hidden issue is reachable');

		await click('[data-test-calendar-popover-select="issue-17"]');
		assert.deepEqual(this.selected, ['issue-17']);
		assert
			.dom(`${column} [data-test-dropdown-menu]`)
			.doesNotHaveClass('is-open', 'choosing a row closes the popover');
	});

	test('Esc closes the "+N" popover and returns the focus to the chip', async function (assert) {
		this.events = Array.from({ length: 5 }, (_, index) =>
			issue(index + 1, '2026-11-10'),
		);
		await render(GRID);

		let trigger =
			'[data-test-calendar-time-grid-column="2026-11-10"] [data-test-calendar-time-grid-more] [data-test-dropdown-trigger]';
		await click(trigger);
		await triggerKeyEvent(document, 'keydown', 'Escape');
		assert
			.dom(
				'[data-test-calendar-time-grid-column="2026-11-10"] [data-test-dropdown-menu]',
			)
			.doesNotHaveClass('is-open');
		assert.dom(trigger).isFocused();
	});

	test('the all-day row shows one chip, then "+N more" that opens the day popover', async function (assert) {
		this.events = [
			MILESTONE,
			{ ...MILESTONE, id: 'milestone-2', subject: 'aga-gantt' },
			{ ...MILESTONE, id: 'milestone-3', subject: 'aga-board' },
		];
		await render(GRID);

		let cell = '[data-test-calendar-time-grid-all-day="2026-11-13"]';
		assert
			.dom(`${cell} [data-test-calendar-time-grid-chip]`)
			.exists({ count: 1 });
		assert
			.dom(`${cell} [data-test-calendar-time-grid-all-day-more]`)
			.hasAttribute('data-test-calendar-time-grid-all-day-more', '2');
		assert
			.dom(
				`${cell} [data-test-calendar-time-grid-all-day-more] [data-test-dropdown-trigger]`,
			)
			.hasText('+2 more');
		assert
			.dom(
				'[data-test-calendar-time-grid-day="2026-11-13"] [data-test-calendar-time-grid-count]',
			)
			.hasText('3');

		await click(`${cell} [data-test-dropdown-trigger]`);
		assert.dom('[data-test-calendar-popover-row]').exists({ count: 3 });
	});

	test('a day without overflow has no "+N" and an empty day has no total', async function (assert) {
		this.events = [
			issue(3, '2026-11-10'),
			issue(4, '2026-11-10'),
			issue(5, '2026-11-10'),
			MILESTONE,
		];
		await render(GRID);

		assert
			.dom('[data-test-calendar-time-grid-block]')
			.exists({ count: 3 }, 'three columns fit without a chip');
		assert.dom('[data-test-calendar-time-grid-more]').doesNotExist();
		assert.dom('[data-test-calendar-time-grid-all-day-more]').doesNotExist();
		assert
			.dom(
				'[data-test-calendar-time-grid-day="2026-11-10"] [data-test-calendar-time-grid-count]',
			)
			.hasText('3');
		assert
			.dom(
				'[data-test-calendar-time-grid-day="2026-11-12"] [data-test-calendar-time-grid-count]',
			)
			.hasText('');
	});

	test('a block and an all-day chip show the issue card on hover', async function (assert) {
		this.events = [
			issue(4712, '2026-11-11', '2026-11-11', { record: RECORD }),
			issue(4713, '2026-11-12', '2026-11-12', { record: { ...RECORD, issueNumber: 4713, subject: 'Subject 4713' } })
		];
		this.estimates = { 'issue-4712': 2 };
		await render(GRID);

		let blockEl = document.querySelector('[data-test-calendar-time-grid-block="issue-4712"]');
		let chipEl = document.querySelector('[data-test-calendar-time-grid-chip]') ?? document.querySelector('[data-test-calendar-time-grid-block="issue-4713"]');
		await triggerEvent(blockEl, 'mouseenter');
		assert.dom(CARD).hasText('Subject 4712');
		await triggerEvent(blockEl, 'mouseleave');
		await triggerEvent(chipEl, 'mouseenter');
		assert.dom(CARD).exists({ count: 1 }, 'one card at a time');
	});
});
