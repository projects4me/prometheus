import workspaceOverviewSteps from '../workspace/workspace-overview-steps';
import { click, getContext } from '@ember/test-helpers';

export default function (assert) {
    const row = (code) => [...document.querySelectorAll('[data-test-projects-list] tr[data-test-data-table-row]')]
        .find((tr) => tr.querySelector('[data-test-project-name] .projects-list__code')?.textContent.trim() === code);

    return workspaceOverviewSteps(assert)
        .then('The projects list shows $count projects', async function (count) {
            let rows = document.querySelectorAll('[data-test-projects-list] tr[data-test-data-table-row]');
            assert.equal(rows.length, parseInt(count, 10), `${count} projects are listed`);
        })
        .then('The project $code shows workspace $name workspace', async function (code, name) {
            let cell = row(code)?.querySelector('td[data-test-data-table-cell="workspace"]');
            assert.ok(cell?.textContent.includes(`${name} workspace`), `${code} shows ${name} workspace`);
        })
        .then('The project $code is flagged as only project', async function (code) {
            let cell = row(code)?.querySelector('td[data-test-data-table-cell="workspace"]');
            assert.ok(cell?.querySelector('em'), `${code} is flagged as only project`);
        })
        .when('User filters the projects list by workspace $code', async function (code) {
            let name = server.schema.workspaces.findBy({ shortCode: code }).id;
            await click(`[data-workspace-filter="${name}"]`);
        })
        .given('The screen is a small phone', async function () {
            getContext().owner.lookup('service:viewport').isSmallPhone = true;
        })
        .when('User filters the projects list by workspace $code from the phone dropdown', async function (code) {
            let id = server.schema.workspaces.findBy({ shortCode: code }).id;
            await click('[data-workspace-dropdown] [data-test-dropdown-trigger]');
            await click(`[data-workspace-dropdown] [data-workspace-filter="${id}"]`);
        })
        .then('The projects list has a workspace dropdown and no workspace row', async function () {
            assert.ok(document.querySelector('[data-workspace-dropdown]'), 'the dropdown is there');
            assert.notOk(document.querySelector('.projects-list__workspace'), 'the wide row is gone');
        })
        .then('Export is in the projects page menu', async function () {
            await click('[data-projects-head-menu] [data-test-dropdown-trigger]');
            assert.ok(document.querySelector('[data-projects-head-menu] [data-btn="export-projects-menu"]'), 'Export is in the menu');
            assert.notOk(document.querySelector('[data-btn="export-projects"]'), 'no Export icon in the toolbar');
        });
}
