/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import Sortable from 'sortablejs';
import InitializeSortable from 'prometheus/modifiers/initialize-sortable';

/**
 * Reads a getter of the modifier against a stand-in instance, so no Ember owner is needed.
 *
 * @method read
 * @param {String} name
 * @param {Object} fake
 * @return {*}
 */
function read(name, fake) {
    return Object.getOwnPropertyDescriptor(InitializeSortable.prototype, name).get.call(fake);
}

module('Unit | Modifier | initialize-sortable', function () {
    test('Sortable is disabled on phones', function (assert) {
        let fake = { phoneQuery: { matches: true }, named: {} };
        fake.isPhone = read('isPhone', fake);
        assert.true(read('disableSortable', fake));
    });

    test('Sortable stays enabled on desktop', function (assert) {
        let fake = { phoneQuery: { matches: false }, named: {} };
        fake.isPhone = read('isPhone', fake);
        assert.false(read('disableSortable', fake));
    });

    test('the disableSortable argument still disables it on desktop', function (assert) {
        let fake = { phoneQuery: { matches: false }, named: { disableSortable: true } };
        fake.isPhone = read('isPhone', fake);
        assert.true(read('disableSortable', fake));
    });

    test('crossing the breakpoint updates the Sortable disabled option', function (assert) {
        let lane = document.createElement('div');
        lane.className = 'task-board__cards';
        document.body.appendChild(lane);
        let sortable = new Sortable(lane, { disabled: false });
        let fake = { phoneQuery: { matches: true }, named: {} };
        fake.isPhone = true;
        Object.defineProperty(fake, 'disableSortable', { get: () => read('disableSortable', fake) });
        InitializeSortable.prototype._applyDisabled.call(fake);
        assert.true(sortable.option('disabled'), 'disabled below the breakpoint');
        fake.phoneQuery.matches = false;
        fake.isPhone = false;
        InitializeSortable.prototype._applyDisabled.call(fake);
        assert.false(sortable.option('disabled'), 'enabled again on desktop');
        sortable.destroy();
        lane.remove();
    });

    test('drag start starts the lane peek', function (assert) {
        let from = document.createElement('div');
        let started = 0;
        let fake = {
            selectDropzones: () => {},
            lanePeek: { start: () => started++ }
        };
        InitializeSortable.prototype._onStart.call(fake, { from });
        assert.strictEqual(started, 1);
    });

    test('a drop in a peeked lane card area saves its status and the lane collapses again', function (assert) {
        let lane = document.createElement('div');
        lane.className = 'task-board__lane task-board__lane--collapsed task-board__lane--peek';
        let laneBody = document.createElement('div');
        laneBody.className = 'task-board__cards';
        lane.appendChild(laneBody);
        let fromLane = document.createElement('div');
        let from = document.createElement('div');
        from.className = 'task-board__cards';
        fromLane.appendChild(from);
        let item = document.createElement('div');
        laneBody.appendChild(item);
        let calls = [];
        let stopped = 0;
        let fake = {
            updateIssue: (...args) => calls.push(args),
            unSelectDropzones: () => {},
            lanePeek: {
                stop: () => {
                    stopped++;
                    lane.classList.remove('task-board__lane--peek');
                }
            }
        };
        InitializeSortable.prototype._onEnd.call(fake, { to: laneBody, from, item });
        assert.deepEqual(calls, [[item, laneBody, from]], 'saved through updateIssue with the lane card area');
        assert.strictEqual(item.parentElement, from, 'the card is put back; the saved issue decides where it renders');
        assert.strictEqual(stopped, 1, 'the peek stops on drag end');
        assert.false(lane.classList.contains('task-board__lane--peek'));
        assert.true(lane.classList.contains('task-board__lane--collapsed'), 'the lane is collapsed again');
    });

    test('a card dropped in another row goes back to its place among the cards, after the Add button', function (assert) {
        let from = document.createElement('div');
        let add = document.createElement('button');
        from.appendChild(add);
        let cards = [0, 1, 2].map(() => {
            let card = document.createElement('div');
            card.className = 'task-card';
            from.appendChild(card);
            return card;
        });
        let toRow = document.createElement('div');
        let to = document.createElement('div');
        toRow.appendChild(to);
        to.appendChild(cards[1]);
        let fake = { updateIssue: () => {}, unSelectDropzones: () => {}, lanePeek: { stop: () => {} } };
        InitializeSortable.prototype._onEnd.call(fake, {
            to,
            from,
            item: cards[1],
            oldIndex: 2,
            oldDraggableIndex: 1
        });
        assert.deepEqual(Array.from(from.children), [add, cards[0], cards[1], cards[2]], 'back in its original slot');

        to.appendChild(cards[2]);
        InitializeSortable.prototype._onEnd.call(fake, { to, from, item: cards[2], oldIndex: 3, oldDraggableIndex: 2 });
        assert.deepEqual(Array.from(from.children), [add, cards[0], cards[1], cards[2]], 'the last card goes back last');
    });

    test('drag end stops the lane peek even when the card is put back', function (assert) {
        let from = document.createElement('div');
        let stopped = 0;
        let fake = { unSelectDropzones: () => {}, lanePeek: { stop: () => stopped++ } };
        InitializeSortable.prototype._onEnd.call(fake, { to: from, from, item: document.createElement('div') });
        assert.strictEqual(stopped, 1);
    });

    test('collapsed lanes keep their card area Sortable for the peek drop', function (assert) {
        let board = document.createElement('div');
        board.innerHTML = '<div class="task-board__lane task-board__lane--collapsed"><div class="task-board__cards"></div></div>';
        document.body.appendChild(board);
        let fake = {
            element: board,
            getSortableOptions: () => ({}),
            _setupMilestoneTabsAsSortable: () => {}
        };
        InitializeSortable.prototype._attachSortableToLanes.call(fake);
        let body = board.querySelector('.task-board__cards');
        assert.ok(Sortable.get(body), 'the hidden card area has its Sortable');
        Sortable.get(body).destroy();
        board.remove();
    });

    test('only task cards drag, not the empty message or the lane-add button', function (assert) {
        // The lane's other children (empty message, lane-add button) must not be picked up,
        // so the draggable selector is the task card class used in task-board/milestones.hbs.
        let options = InitializeSortable.prototype.getSortableOptions.call({});
        assert.strictEqual(options.draggable, '.task-card', 'cards are the only draggable items');
    });

    test('every milestone tab but the open one is a drop target, and the drop zones follow the open tab', function (assert) {
        let board = document.createElement('div');
        board.innerHTML = ['backlog', '5', '6'].map((id) =>
            `<li data-milestone-tab data-milestone-id="${id}"><a></a><div class="task-board__drop-zone"></div></li>`).join('');
        document.body.appendChild(board);
        let fake = { element: board, named: { activeMilestoneId: '5' } };
        Object.defineProperty(fake, 'activeMilestoneId', { get: () => read('activeMilestoneId', fake) });
        fake._isActiveTab = InitializeSortable.prototype._isActiveTab;
        let zone = (id) => board.querySelector(`[data-milestone-id="${id}"] .task-board__drop-zone`);

        InitializeSortable.prototype._setupMilestoneTabsAsSortable.call(fake);
        assert.notOk(zone('5').sortable, 'the open tab is not a drop target');
        assert.ok(zone('backlog').sortable, 'the backlog tab is a drop target');
        assert.ok(zone('6').sortable, 'the other milestone tab is one');

        fake.named = { activeMilestoneId: 'backlog' };
        InitializeSortable.prototype._setupMilestoneTabsAsSortable.call(fake);
        assert.notOk(zone('backlog').sortable, 'the newly open tab stops being a drop target');
        assert.ok(zone('5').sortable, 'the previously open tab becomes one');

        ['backlog', '5', '6'].forEach((id) => zone(id).sortable?.destroy());
        board.remove();
    });
});
