/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import steps from '../steps';
import { click } from '@ember/test-helpers';

/**
 * #UNCOMMON steps for issue-list-toolbar.feature only.
 * Do not add these to tests/acceptance/steps/steps.js — they load via
 * tests/acceptance/steps/issue/issue-list-toolbar-steps.js (ember-cli-yadda).
 *
 * @module tests/acceptance/steps/issue/issue-list-toolbar-steps
 */
export default function (assert) {
    return (
        steps(assert)
            .when('User confirms the delete action', async function () {
                let confirmBtn = '[data-test-confirm-prompt] [data-btn="save"]';
                assert.dom(confirmBtn).exists('Delete confirmation action exists');
                await click(confirmBtn);
                assert.ok(true, 'User confirms the delete action');
            })
            .then('the selection bar offers Move, Priority, Milestone and Delete', async function () {
                ['bulk-status', 'bulk-priority', 'bulk-milestone', 'delete-issues'].forEach((name) => {
                    assert.dom(`[data-test-list-toolbar-selection-bar] button[data-btn="${name}"]`).exists(`${name} is offered`);
                });
            })
            .then('the issues list should be empty', async function () {
                assert.equal(
                    server.schema.issues.all().length,
                    0,
                    'All selected issues were deleted'
                );
                assert.dom('[data-test-issue-list] [data-test-data-table-row]').doesNotExist(
                    'No issue rows remain in the list'
                );
            })
    );
}
