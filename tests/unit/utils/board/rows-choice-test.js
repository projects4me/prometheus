import { module, test } from 'qunit';
import { loadRowsChoice, saveRowsChoice, validRowsChoice } from 'prometheus/utils/board/rows-choice';

module('Unit | Utility | board/rows-choice', function (hooks) {
    hooks.afterEach(function () {
        window.localStorage.removeItem('board-rows:7');
    });

    test('an unknown value is none', function (assert) {
        assert.strictEqual(validRowsChoice('bogus'), 'none');
        assert.strictEqual(validRowsChoice(null), 'none');
        assert.strictEqual(validRowsChoice('priority'), 'priority');
    });

    test('the choice is stored per project', function (assert) {
        assert.strictEqual(loadRowsChoice(7), 'none');
        saveRowsChoice(7, 'assignee');
        assert.strictEqual(window.localStorage.getItem('board-rows:7'), 'assignee');
        assert.strictEqual(loadRowsChoice(7), 'assignee');
        assert.strictEqual(loadRowsChoice(8), 'none');
    });

    test('a stored unknown value is none', function (assert) {
        window.localStorage.setItem('board-rows:7', 'bogus');
        assert.strictEqual(loadRowsChoice(7), 'none');
    });
});
