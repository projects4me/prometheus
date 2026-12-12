/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import steps from '../steps';
import { click, currentURL, visit } from '@ember/test-helpers';

const BOARD_URL = '/app/project/project_1/board';

export default function (assert) {
  return steps(assert)
    .given('The remembered board rows are cleared', function () {
      Object.keys(window.localStorage)
        .filter((key) => key.startsWith('board-rows:'))
        .forEach((key) => window.localStorage.removeItem(key));
    })
    .when('User picks "$field" in the Rows picker', async function (field) {
      await click('[data-test-rows-picker] [data-test-dropdown-trigger]');
      await click(`[data-rows-choice="${field}"]`);
    })
    .when('User reloads the board', async function () {
      await visit(currentURL());
    })
    .when('User opens the board without the rows param', async function () {
      await visit('/app');
      await visit(BOARD_URL);
    })
    .when('User opens the board with rows "$field"', async function (field) {
      await visit(`${BOARD_URL}?rows=${field}`);
    })
    .then('The board has rows by "$field"', function (field) {
      assert.dom(`.task-board__pane--open [data-rows-by="${field}"]`).exists('the open milestone shows the rows');
    })
    .then('The remembered rows of the project are "$field"', function (field) {
      const keys = Object.keys(window.localStorage).filter((key) => key.startsWith('board-rows:'));
      assert.strictEqual(keys.length, 1, 'one project choice is stored');
      assert.strictEqual(window.localStorage.getItem(keys[0]), field);
    })
    .then('The board has no rows', function () {
      assert.dom('.task-board__pane--open [data-rows-by]').doesNotExist('no rows');
    })
    .then('The board URL has rows "$field"', function (field) {
      assert.strictEqual(new URL(currentURL(), 'http://localhost').searchParams.get('rows'), field);
    });
}
