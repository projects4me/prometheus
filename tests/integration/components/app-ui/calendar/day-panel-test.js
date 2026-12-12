/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { click, fillIn, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { modifier } from 'ember-modifier';

class ViewportStub extends Service {
	@tracked isPhone = false;
	@tracked isTablet = false;
}

const DAY = '2026-11-27';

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

module('Integration | Component | app-ui/calendar/day-panel', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		window.localStorage.removeItem('calendar-day');
		this.owner.register('service:viewport', ViewportStub);
		this.fixHeight = modifier((element) => {
			element.style.cssText = 'position: relative; height: 420px; width: 600px';
		});
		this.date = DAY;
		this.title = 'Fri 27 November';
		this.events = [
			issue(1, DAY, DAY, { status: 'new' }),
			issue(2, DAY, DAY),
			issue(3, DAY, DAY),
			issue(4, '2026-11-20', '2026-12-02'),
			MILESTONE
		];
		this.order = ['new', 'in_progress'];
		this.steps = [];
		this.closed = 0;
		this.selected = [];
		this.segmentsSeen = [];
		this.filtersSeen = [];
		this.onStep = (direction) => this.steps.push(direction);
		this.onClose = () => this.closed++;
		this.onSelect = (event, order) => this.selected.push([event.id, order]);
		this.onSegmentChange = (name) => this.segmentsSeen.push(name);
		this.onFilterChange = (value) => this.filtersSeen.push(value);
	});

	hooks.afterEach(function () {
		window.localStorage.removeItem('calendar-day');
	});

	const renderPanel = () =>
		render(hbs`<div class="day-panel-test-stage" {{this.fixHeight}}>
			<AppUi::Calendar::DayPanel @date={{this.date}} @title={{this.title}} @events={{this.events}} @statusOrder={{this.order}}
				@loading={{this.loading}} @error={{this.error}} @segment={{this.segment}} @filter={{this.filter}}
				@onStep={{this.onStep}} @onSelect={{this.onSelect}} @onClose={{this.onClose}}
				@onSegmentChange={{this.onSegmentChange}} @onFilterChange={{this.onFilterChange}} />
		</div>`);

	test('the header shows the day and its total, and reports previous, next and close', async function (assert) {
		await renderPanel();
		assert.dom('[data-test-day-panel-title]').hasText('Fri 27 November');
		assert.dom('[data-test-day-panel-total]').hasText('5 events');
		assert.dom('[data-test-day-panel-previous]').hasAttribute('aria-label', 'Previous day');
		assert.dom('[data-test-day-panel-next]').hasAttribute('aria-label', 'Next day');
		assert.dom('[data-test-day-panel-pin]').hasAttribute('aria-label');
		await click('[data-test-day-panel-previous]');
		await click('[data-test-day-panel-next]');
		assert.deepEqual(this.steps, [-1, 1]);
		await click('[data-test-day-panel-close]');
		assert.strictEqual(this.closed, 1);
	});

	test('segments count the day and the choice is reported up', async function (assert) {
		await renderPanel();
		assert.dom('[data-test-day-panel-segment="due"] [data-test-day-panel-segment-count]').hasText('4');
		assert.dom('[data-test-day-panel-segment="ongoing"] [data-test-day-panel-segment-count]').hasText('1');
		await click('[data-test-day-panel-segment="ongoing"]');
		assert.deepEqual(this.segmentsSeen, ['ongoing']);
		assert.dom('[data-test-day-panel-segment="ongoing"]').hasAttribute('aria-pressed', 'true');
		assert.dom('[data-test-day-panel-row="issue-4"]').exists();
	});

	test('the list is grouped by status in the given order', async function (assert) {
		await renderPanel();
		let groups = [...this.element.querySelectorAll('[data-test-day-panel-group]')].map((el) => el.dataset.testDayPanelGroup);
		assert.deepEqual(groups, ['milestones', 'new', 'in_progress']);
	});

	test('the filter narrows the list and is reported up; no match shows the empty state', async function (assert) {
		await renderPanel();
		await fillIn('.field-search__input', 'Subject 2');
		assert.deepEqual(this.filtersSeen, ['Subject 2']);
		assert.dom('[data-test-day-panel-row]').exists({ count: 1 });
		assert.dom('[data-test-day-panel-showing]').hasText('Showing 1 of 4');
		await fillIn('.field-search__input', 'zzz');
		assert.dom('[data-test-day-panel-empty]').exists();
		assert.dom('[data-test-empty-state-message]').hasText('Nothing matches the filter.');
	});

	test('a segment without events says so', async function (assert) {
		this.events = [issue(9, DAY, '2026-12-01')];
		this.segment = 'ongoing';
		await renderPanel();
		assert.dom('[data-test-empty-state-message]').hasText('Nothing here on this day.');
	});

	test('the page-kept @segment and @filter are used', async function (assert) {
		this.segment = 'ongoing';
		this.filter = 'Subject 4';
		await renderPanel();
		assert.dom('[data-test-day-panel-row]').exists({ count: 1 });
		assert.dom('[data-test-day-panel-row="issue-4"]').exists();
	});

	test('skeleton and error states replace the rows', async function (assert) {
		this.loading = true;
		await renderPanel();
		assert.dom('[data-test-day-panel-skeleton]').exists();
		assert.dom('[data-test-day-panel-row]').doesNotExist();
	});

	test('error state', async function (assert) {
		this.error = true;
		await renderPanel();
		assert.dom('[data-test-day-panel-error]').exists();
		assert.dom('[data-test-day-panel-row]').doesNotExist();
	});

	test('choosing a row reports the event and the issue ids in the shown order', async function (assert) {
		await renderPanel();
		await click('[data-test-day-panel-select="issue-2"]');
		assert.deepEqual(this.selected, [['issue-2', ['issue-1', 'issue-2', 'issue-3']]]);
	});

	test('long subjects wrap and only the list scrolls in a fixed-height panel', async function (assert) {
		this.events = [];
		for (let n = 1; n <= 40; n++) {
			this.events.push(issue(n, DAY, DAY, { subject: `A very long subject ${'word '.repeat(30)}${n}` }));
		}
		await renderPanel();
		let list = this.element.querySelector('[data-test-day-panel-list]');
		assert.ok(list.scrollHeight > list.clientHeight, 'the list scrolls');
		let panel = this.element.querySelector('[data-test-side-panel-panel]');
		assert.ok(panel.getBoundingClientRect().height <= 420, 'the panel keeps its height');
		let row = this.element.querySelector('[data-test-day-panel-row]');
		assert.ok(row.scrollWidth <= row.clientWidth + 1, 'the row does not overflow sideways');
	});

	test('the footer counts the segment and links to the issues', async function (assert) {
		await renderPanel();
		assert.dom('[data-test-day-panel-count]').hasText('4 due today');
		assert.dom('[data-test-day-panel-open-all]').includesText('Open all 4 in Issues');
	});
});
