import steps from '../steps';
import { click } from '@ember/test-helpers';

export default function (assert) {
    return (
        steps(assert)
            .when('User confirms the delete action', async function () {
                let confirmBtn = '[data-test-confirm-prompt] [data-btn="save"]';
                assert.dom(confirmBtn).exists('Delete confirmation action exists');
                await click(confirmBtn);
                assert.ok(true, 'User confirms the delete action');
            })
            .then('the project list toolbar has the Delete, Mass Update and Export bulk actions', async function () {
                const toolbars = document.querySelectorAll('[data-test-projects-list] .app-ui-list-toolbar__controls');
                assert.equal(toolbars.length, 1, 'Projects list has one toolbar');
                const titles = Array.from(toolbars[0].querySelectorAll('button[aria-label]'))
                    .map((button) => button.getAttribute('aria-label') || '');
                ['Delete', 'Mass Update', 'Export'].forEach((title) => {
                    assert.ok(titles.includes(title), `Toolbar includes ${title}`);
                });
                assert.notOk(titles.includes('Discuss'), 'Toolbar does not include Discuss');
                assert.notOk(titles.includes('Refresh'), 'Toolbar does not include Refresh');
            })
            .then('all projects in the list should have status $status', async function (status) {
                const statusCells = document.querySelectorAll('[data-test-projects-list] td[data-test-data-table-cell="status"]');

                assert.ok(statusCells.length > 0, 'Projects are present in the list');

                for (let i = 0; i < statusCells.length; i++) {
                    assert.equal(
                        statusCells[i].textContent.trim(),
                        status,
                        `Project ${i + 1} has correct status: ${status}`
                    );
                }
            })
            .then('the projects list should be empty', async function () {
                assert.equal(
                    server.schema.projects.all().length,
                    0,
                    'All selected projects were deleted'
                );
                assert.dom('[data-test-projects-list] tr[data-test-data-table-row]').doesNotExist(
                    'No project rows remain in the list'
                );
            })
    );
}
