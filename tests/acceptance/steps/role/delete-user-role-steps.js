import steps from '../steps';
import { click, waitUntil } from '@ember/test-helpers';

export default function (assert) {
    return steps(assert)
        .when('User delete userrole $userroleId', async function (userroleId) {
            await click(`[data-role-userrole-id="${userroleId}"] [data-btn="delete"]`);
            let confirmBtn = await waitUntil(() => document.querySelector('[data-test-toast-action]'));
            await click(confirmBtn);
            assert.ok(true, `User delete userrole ${userroleId}`);
        })
        .then('There should $count userroles exists', async function (count) {
            assert.dom('[data-role="user-userroles"] li[data-role-userrole-id]').exists({
                count: parseInt(count, 10)
            });
        });
}
