import workspaceOverviewSteps from '../workspace/workspace-overview-steps';
import { click } from '@ember/test-helpers';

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
        });
}
