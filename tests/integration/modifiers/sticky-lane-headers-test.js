/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, settled, triggerEvent } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import StickyLaneHeadersModifier from 'prometheus/modifiers/sticky-lane-headers';

// Waits for the ResizeObserver / MutationObserver callbacks and the frame the modifier coalesces them into
const nextFrames = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setTimeout(resolve, 0)),
    ),
  );

// Sizes the test board (the template lint forbids inline styles) and undoes the test container's scaling, so that
// measured widths are the CSS widths
const sizes = `
  #ember-testing { zoom: 1; transform: none; width: 100%; height: auto; }
  [data-test-board] { width: 400px; }
  [data-test-lane="New"] { flex: 0 0 300px; width: 300px; }
  [data-test-lane="Done"] { flex: 0 0 250px; width: 250px; }
  [data-test-lane="Closed"] { flex: 0 0 200px; width: 200px; }
  [data-test-lane].test-narrow { flex: 0 0 40px; width: 40px; }
`;

// A board narrower than its three lanes, so it scrolls sideways
const board = hbs`
	<div class="task-board__milestone" data-test-board>
		<div class="task-board__head-strip" data-test-strip {{sticky-lane-headers}}>
			<div class="task-board__head-row">
				<div class="task-board__head" data-lane-head="New" data-test-head="New"></div>
				<div class="task-board__head" data-lane-head="Done" data-test-head="Done"></div>
				<div class="task-board__head" data-lane-head="Closed" data-test-head="Closed"></div>
			</div>
		</div>
		<div class="task-board__lanes" data-test-lanes>
			<div class="task-board__lane" data-lane-name="New" data-test-lane="New">x</div>
			<div class="task-board__lane" data-lane-name="Done" data-test-lane="Done">x</div>
			<div class="task-board__lane" data-lane-name="Closed" data-test-lane="Closed">x</div>
		</div>
	</div>
`;

module('Integration | Modifier | sticky-lane-headers', function (hooks) {
  setupRenderingTest(hooks);

  let scrollTimeline, style;
  hooks.beforeEach(function () {
    scrollTimeline = StickyLaneHeadersModifier.scrollTimeline;
    style = document.createElement('style');
    style.textContent = sizes;
    document.head.appendChild(style);
  });
  hooks.afterEach(function () {
    StickyLaneHeadersModifier.scrollTimeline = scrollTimeline;
    style.remove();
  });

  test('copies each lane width onto its head and follows width changes', async function (assert) {
    await render(board);

    assert.dom('[data-test-head="New"]').hasStyle({ width: '300px' });
    assert.dom('[data-test-head="Done"]').hasStyle({ width: '250px' });
    assert.dom('[data-test-head="Closed"]').hasStyle({ width: '200px' });

    const lane = document.querySelector('[data-test-lane="Done"]');
    lane.classList.add('test-narrow');
    await nextFrames();
    await settled();

    assert
      .dom('[data-test-head="Done"]')
      .hasStyle({ width: '40px' }, 'a collapsed lane narrows its head');
  });

  test('mirrors the peek and droppable lane classes onto the heads', async function (assert) {
    await render(board);

    document
      .querySelector('[data-test-lane="New"]')
      .classList.add('task-board__lane--peek');
    document
      .querySelector('[data-test-lane="Done"]')
      .classList.add('task-board__lane--droppable');
    await nextFrames();
    await settled();

    assert.dom('[data-test-head="New"]').hasClass('task-board__lane--peek');
    assert
      .dom('[data-test-head="Done"]')
      .hasClass('task-board__lane--droppable');

    document
      .querySelector('[data-test-lane="New"]')
      .classList.remove('task-board__lane--peek');
    await nextFrames();
    await settled();

    assert
      .dom('[data-test-head="New"]')
      .doesNotHaveClass('task-board__lane--peek');
  });

  test('sets the strip top from the navbar height', async function (assert) {
    const navbar = document.createElement('div');
    navbar.className = 'main-header';
    navbar.style.height = '57px';
    document.body.appendChild(navbar);
    try {
      await render(board);
      assert.dom('[data-test-strip]').hasStyle({ top: '57px' });
    } finally {
      navbar.remove();
    }
  });

  test('with scroll timelines, CSS moves the row and the modifier keeps the scroll range', async function (assert) {
    StickyLaneHeadersModifier.scrollTimeline = true;
    await render(board);

    const lanes = document.querySelector('[data-test-lanes]');
    const range = lanes.scrollWidth - lanes.clientWidth;
    assert.ok(range > 0, 'the lanes scroll sideways');
    assert
      .dom('[data-test-strip]')
      .hasClass('task-board__head-strip--timeline');
    assert.strictEqual(
      document
        .querySelector('[data-test-strip]')
        .style.getPropertyValue('--task-board-scroll-range'),
      `${range}px`,
    );

    lanes.scrollLeft = 50;
    await triggerEvent(lanes, 'scroll');

    assert.strictEqual(
      document.querySelector('.task-board__head-row').style.transform,
      '',
      'no transform set from the scroll event',
    );
  });

  test('without scroll timelines, the row follows the scroll event', async function (assert) {
    StickyLaneHeadersModifier.scrollTimeline = false;
    await render(board);

    assert
      .dom('[data-test-strip]')
      .doesNotHaveClass('task-board__head-strip--timeline');

    const lanes = document.querySelector('[data-test-lanes]');
    lanes.scrollLeft = 50;
    await triggerEvent(lanes, 'scroll');

    assert.strictEqual(
      document.querySelector('.task-board__head-row').style.transform,
      'translate3d(-50px, 0px, 0px)',
    );

    lanes.scrollLeft = 0;
    await triggerEvent(lanes, 'scroll');

    assert.strictEqual(
      document.querySelector('.task-board__head-row').style.transform,
      '',
    );
  });
});
