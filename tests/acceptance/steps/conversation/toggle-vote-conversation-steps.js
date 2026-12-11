import steps from '../steps';
import { click } from '@ember/test-helpers';
import { Response } from 'miragejs';

const box = () => document.querySelector('[data-thread-box]');

export default function (assert) {
    return (
        steps(assert)
            .when('User clicks the thread "$direction" vote', async function (direction) {
                let btn = box()?.querySelector(`[data-btn="vote-${direction}"]`);
                assert.ok(btn, `The ${direction} vote button is present`);
                await click(btn);
            })
            .when('Gaia refuses thread votes', function () {
                server.post('/vote', () => new Response(500, {}, { errors: [{ status: '500', title: 'Refused' }] }));
                assert.ok(true, 'Gaia refuses votes');
            })
            .then('the thread shows the "$direction" vote pressed with a count of $count', function (direction, count) {
                let other = direction === 'up' ? 'down' : 'up';
                assert.equal(box().querySelector(`[data-btn="vote-${direction}"]`).getAttribute('aria-pressed'), 'true', `${direction} is pressed`);
                assert.equal(box().querySelector(`[data-btn="vote-${other}"]`).getAttribute('aria-pressed'), 'false', `${other} is not pressed`);
                assert.equal(box().querySelector('[data-thread-vote-count]').textContent.trim(), String(count), 'the count');
            })
            .then('the thread shows no vote pressed with a count of $count', function (count) {
                assert.equal(box().querySelectorAll('[data-btn^="vote-"][aria-pressed="true"]').length, 0, 'no vote is pressed');
                assert.equal(box().querySelector('[data-thread-vote-count]').textContent.trim(), String(count), 'the count');
            })
    );
}
