import steps from '../steps';
import { click } from '@ember/test-helpers';

export default function (assert) {
    return steps(assert)
        .when('User opens the thread actions', async function () {
            await click('[data-thread-menu] [data-test-dropdown-trigger]');
        })
        .when('User clicks on delete in the thread actions', async function () {
            await click('[data-thread-menu] [data-test-dropdown-trigger]');
            await click('[data-thread-menu] [data-btn="delete-conversation"]');
        })
        .then('User sees Copy link in the thread actions', function () {
            assert.dom('[data-thread-menu] [data-btn="copy-thread-link"]').exists();
        })
        .then('The thread is no longer open', function () {
            assert.dom('[data-thread-box]').doesNotExist();
        });
}
