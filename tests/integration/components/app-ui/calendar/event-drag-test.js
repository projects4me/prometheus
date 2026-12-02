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
	start: '2026-11-12',
	end: '2026-11-12',
	assignee: null,
	milestone: { id: '1', name: 'aga-calendar' },
	projectCode: 'aprom',
	readOnly: true
};

const MONTH = hbs`
  <AppUi::Calendar::Month
    @date="2026-11-15"
    @today="2026-11-28"
    @events={{this.events}}
    @onSelectEvent={{this.onSelectEvent}}
    @onMoveEvent={{this.onMoveEvent}}
  />
`;

const WEEK = hbs`
  <AppUi::Calendar::TimeGrid
    @days={{7}}
    @date="2026-11-11"
    @today="2026-11-11"
    @events={{this.events}}
    @onSelectEvent={{this.onSelectEvent}}
    @onMoveEvent={{this.onMoveEvent}}
  />
`;

/** The middle of an element, in viewport coordinates. */
function pointIn(selector) {
	let rect = document.querySelector(selector).getBoundingClientRect();
	return { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
}

const POINTER = { button: 0, pointerId: 1, pointerType: 'mouse' };

/**
 * Presses on `from` and moves to `to`; the pointer stays down. The press is at the middle of `at` (default `from`):
 * the scaled test container can draw a month bar off its day cells, so a month press names the day it is on.
 */
async function dragTo(from, to, { at } = {}) {
	let start = pointIn(at ?? from);
	let end = pointIn(to);
	await triggerEvent(from, 'pointerdown', { ...POINTER, ...start });
	await triggerEvent(from, 'pointermove', { ...POINTER, clientX: start.clientX + 2, clientY: start.clientY });
	await triggerEvent(from, 'pointermove', { ...POINTER, ...end });
	return end;
}

const DAY = (date) => `[data-test-calendar-day="${date}"]`;
const BAR = (id) => `[data-test-calendar-bar="${id}"]`;

module('Integration | Component | app-ui/calendar drag', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.selected = [];
		this.moves = [];
		this.onSelectEvent = (event) => this.selected.push(event.id);
		this.onMoveEvent = (event, days) => this.moves.push([event.id, days]);
		this.events = [];
	});

	test('Month: dropping a bar on another day shifts it by the days between, with a ghost and a highlighted day', async function (assert) {
		this.events = [issue(5, '2026-11-10', '2026-11-11')];
		await render(MONTH);

		assert.dom(BAR('issue-5')).hasClass('app-ui-calendar-month__bar--movable');
		// Pressed on the bar's first day (Tue 10), dropped on Fri 13
		let end = await dragTo(BAR('issue-5'), DAY('2026-11-13'), { at: DAY('2026-11-10') });
		assert.dom('[data-test-calendar-drag-ghost]').hasText('#5 Subject 5');
		assert.dom(DAY('2026-11-13')).hasClass('app-ui-calendar-month__day--drop-target');
		assert.dom('.app-ui-calendar-month__day--drop-target').exists({ count: 1 });

		await triggerEvent(DAY('2026-11-13'), 'pointerup', { ...POINTER, ...end });
		assert.deepEqual(this.moves, [['issue-5', 3]]);
		assert.dom('[data-test-calendar-drag-ghost]').doesNotExist();
		assert.dom('.app-ui-calendar-month__day--drop-target').doesNotExist();

		// The click the browser fires on release, without a new press
		await triggerEvent(BAR('issue-5'), 'click');
		assert.deepEqual(this.selected, [], 'the click after the drop opens nothing');
	});

	test('Month: a drop on an earlier week gives a negative shift', async function (assert) {
		this.events = [issue(6, '2026-11-18')];
		await render(MONTH);

		let end = await dragTo(BAR('issue-6'), DAY('2026-11-09'), { at: DAY('2026-11-18') });
		await triggerEvent(DAY('2026-11-09'), 'pointerup', { ...POINTER, ...end });
		assert.deepEqual(this.moves, [['issue-6', -9]]);
	});

	test('Month: Esc cancels the drag and nothing moves', async function (assert) {
		this.events = [issue(5, '2026-11-10')];
		await render(MONTH);

		let end = await dragTo(BAR('issue-5'), DAY('2026-11-13'), { at: DAY('2026-11-10') });
		assert.dom('[data-test-calendar-drag-ghost]').exists();
		await triggerKeyEvent(document.body, 'keydown', 'Escape');
		assert.dom('[data-test-calendar-drag-ghost]').doesNotExist();
		assert.dom('.app-ui-calendar-month__day--drop-target').doesNotExist();

		await triggerEvent(DAY('2026-11-13'), 'pointerup', { ...POINTER, ...end });
		assert.deepEqual(this.moves, [], 'the release after Esc drops nothing');
	});

	test('Month: a drop on the same day or outside the days moves nothing', async function (assert) {
		this.events = [issue(5, '2026-11-10')];
		await render(MONTH);

		let start = await dragTo(BAR('issue-5'), DAY('2026-11-10'), { at: DAY('2026-11-10') });
		await triggerEvent(BAR('issue-5'), 'pointerup', { ...POINTER, ...start });
		await dragTo(BAR('issue-5'), DAY('2026-11-10'), { at: DAY('2026-11-10') });
		await triggerEvent(document.body, 'pointerup', { ...POINTER, clientX: -500, clientY: -500 });
		assert.deepEqual(this.moves, []);
	});

	test('Month: a short press is still a click that opens the event', async function (assert) {
		this.events = [issue(5, '2026-11-10')];
		await render(MONTH);

		let point = pointIn(BAR('issue-5'));
		await triggerEvent(BAR('issue-5'), 'pointerdown', { ...POINTER, ...point });
		await triggerEvent(BAR('issue-5'), 'pointermove', { ...POINTER, clientX: point.clientX + 1, clientY: point.clientY });
		await triggerEvent(BAR('issue-5'), 'pointerup', { ...POINTER, ...point });
		await click(BAR('issue-5'));
		assert.deepEqual(this.moves, []);
		assert.deepEqual(this.selected, ['issue-5']);
	});

	test('Month: milestones, read-only and saving issues are not dragged', async function (assert) {
		this.events = [
			{ ...MILESTONE, start: '2026-11-04', end: '2026-11-04' },
			issue(7, '2026-11-17', '2026-11-17', { readOnly: true }),
			issue(8, '2026-11-24', '2026-11-24', { saving: true })
		];
		await render(MONTH);

		for (let id of ['milestone-1', 'issue-7', 'issue-8']) {
			assert.dom(BAR(id)).doesNotHaveClass('app-ui-calendar-month__bar--movable', `${id} shows no grab cursor`);
			await dragTo(BAR(id), DAY('2026-11-27'), { at: DAY(this.events.find((e) => e.id === id).start) });
			assert.dom('[data-test-calendar-drag-ghost]').doesNotExist(`${id} has no ghost`);
			await triggerEvent(DAY('2026-11-27'), 'pointerup', { ...POINTER, ...pointIn(DAY('2026-11-27')) });
		}
		assert.dom(BAR('issue-8')).hasClass('app-ui-calendar-month__bar--saving');
		assert.deepEqual(this.moves, []);
	});

	test('Month: without @onMoveEvent nothing can be dragged', async function (assert) {
		this.events = [issue(5, '2026-11-10')];
		this.onMoveEvent = undefined;
		await render(MONTH);

		assert.dom(BAR('issue-5')).doesNotHaveClass('app-ui-calendar-month__bar--movable');
		await dragTo(BAR('issue-5'), DAY('2026-11-13'), { at: DAY('2026-11-10') });
		assert.dom('[data-test-calendar-drag-ghost]').doesNotExist();
	});

	test('Week: dropping a block on another day column shifts it by days; the height is ignored', async function (assert) {
		this.events = [issue(1, '2026-11-12'), MILESTONE];
		await render(WEEK);

		let block = '[data-test-calendar-time-grid-column="2026-11-12"] [data-test-calendar-time-grid-block="issue-1"]';
		assert.dom(block).hasClass('app-ui-calendar-time-grid__event--movable');
		let end = await dragTo(block, '[data-test-calendar-time-grid-all-day="2026-11-10"]');
		assert.dom('[data-test-calendar-time-grid-column="2026-11-10"]').hasClass('app-ui-calendar-time-grid__column--drop-target');
		assert.dom('[data-test-calendar-drag-ghost]').hasText('#1 Subject 1');
		await triggerEvent(block, 'pointerup', { ...POINTER, ...end });
		assert.deepEqual(this.moves, [['issue-1', -2]]);

		// The click the browser fires on release, without a new press
		await triggerEvent(block, 'click');
		assert.deepEqual(this.selected, [], 'the click after the drop opens nothing');
		await click(block);
		assert.deepEqual(this.selected, ['issue-1'], 'the next click opens it');
	});

	test('Week: Esc cancels and a milestone chip is not dragged', async function (assert) {
		this.events = [issue(1, '2026-11-12'), MILESTONE];
		await render(WEEK);

		let block = '[data-test-calendar-time-grid-block="issue-1"]';
		let end = await dragTo(block, '[data-test-calendar-time-grid-column="2026-11-13"]');
		await triggerKeyEvent(document.body, 'keydown', 'Escape');
		await triggerEvent(block, 'pointerup', { ...POINTER, ...end });

		let chip = '[data-test-calendar-time-grid-chip="milestone-1"]';
		assert.dom(chip).doesNotHaveClass('app-ui-calendar-time-grid__event--movable');
		end = await dragTo(chip, '[data-test-calendar-time-grid-column="2026-11-13"]');
		assert.dom('[data-test-calendar-drag-ghost]').doesNotExist();
		await triggerEvent(chip, 'pointerup', { ...POINTER, ...end });
		assert.deepEqual(this.moves, []);
	});
});
