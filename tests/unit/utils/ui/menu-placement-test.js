import { module, test } from 'qunit';
import { menuPlacement, menuPosition } from 'prometheus/utils/ui/menu-placement';

const VIEWPORT = { width: 1000, height: 800 };
const MENU = { width: 200, height: 100 };

function anchor(left, top, width = 50, height = 30) {
	return { left, top, right: left + width, bottom: top + height };
}

module('Unit | Utility | ui/menu-placement', function () {
	test('menuPlacement flips to end at the right edge and up at the bottom', function (assert) {
		assert.deepEqual(menuPlacement(anchor(10, 10), MENU, VIEWPORT), { end: false, up: false });
		assert.deepEqual(menuPlacement(anchor(900, 740), MENU, VIEWPORT), { end: true, up: true });
	});

	test('menuPosition lines up with the preferred edge when the menu fits', function (assert) {
		assert.deepEqual(menuPosition(anchor(400, 10), MENU, VIEWPORT, 'start'), { end: false, up: false, left: 400, top: 40 });
		assert.deepEqual(menuPosition(anchor(400, 10), MENU, VIEWPORT, 'end'), { end: true, up: false, left: 250, top: 40 });
		assert.deepEqual(menuPosition(anchor(400, 10), MENU, VIEWPORT), { end: false, up: false, left: 400, top: 40 }, 'auto prefers start');
	});

	test('menuPosition flips to end at the right edge', function (assert) {
		let position = menuPosition(anchor(900, 10), MENU, VIEWPORT, 'start');
		assert.true(position.end);
		assert.strictEqual(position.left, 750);
	});

	test('menuPosition flips to start at the left edge', function (assert) {
		let position = menuPosition(anchor(20, 10), MENU, VIEWPORT, 'end');
		assert.false(position.end);
		assert.strictEqual(position.left, 20);
	});

	test('menuPosition opens above when there is no room below', function (assert) {
		let position = menuPosition(anchor(10, 740), MENU, VIEWPORT);
		assert.true(position.up);
		assert.strictEqual(position.top, 640);
	});

	test('menuPosition clamps a menu that fits on neither side into the window', function (assert) {
		assert.strictEqual(menuPosition(anchor(450, 10), { width: 600, height: 100 }, VIEWPORT).left, 392);
		assert.strictEqual(menuPosition(anchor(450, 10), { width: 1200, height: 100 }, VIEWPORT).left, 8, 'wider than the window: the left margin wins');
		assert.strictEqual(menuPosition(anchor(10, 300), { width: 200, height: 900 }, VIEWPORT).top, 8, 'taller than the window');
	});
});
