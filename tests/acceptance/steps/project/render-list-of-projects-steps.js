import steps from '../steps';

export default function (assert) {
    return (
        steps(assert)
            .then('There are $expectedCountOfProjects projects present inside list view', async function (expectedCountOfProjects) {
                let projectRows = document.querySelectorAll('[data-test-projects-list] tr[data-test-data-table-row]');

                projectRows.forEach((projectRow, i) => {
                    let expectedProjectName = projectRow.querySelector('[data-test-project-name] a').innerText;
                    let actualProjectName = server.schema.projects.find(i + 1).name;
                    assert.equal(actualProjectName, expectedProjectName, `${actualProjectName} | ${expectedProjectName}`);
                });

                assert.equal(projectRows.length, expectedCountOfProjects, `${expectedCountOfProjects} are present inside list view`);
            })
            .given('project $projectId has no short code', async function (projectId) {
                server.schema.projects.find(projectId).update({ shortCode: '' });
                assert.ok(true, `project ${projectId} has no short code`);
            })
            .then('all $expectedCount projects are listed', async function (expectedCount) {
                let projectRows = document.querySelectorAll('[data-test-projects-list] tr[data-test-data-table-row]');
                assert.equal(projectRows.length, Number(expectedCount), `${expectedCount} projects are listed`);
            })
            .then('the name of project $projectId is shown without a link', async function (projectId) {
                let name = server.schema.projects.find(projectId).name;
                let cells = [...document.querySelectorAll('[data-test-projects-list] [data-test-project-name]')];
                let cell = cells.find((c) => c.textContent.includes(name));
                assert.ok(cell, 'the project name is rendered');
                assert.notOk(cell.querySelector('a'), 'the project name is not a link');
            })
            .given('5 users are created and attached as members to project 1', async function () {
                let project = server.schema.projects.find(1);
                let users = server.createList('user', 5);
                project.update({ members: users });
                assert.ok(true, '5 members attached to project 1');
            })
            .then('4 member avatars are visible in the first project row', async function () {
                let firstRow = document.querySelector('[data-test-projects-list] tr[data-test-data-table-row]');
                let avatars = firstRow.querySelectorAll('td[data-test-data-table-cell="members"] .member-avatars .member-avatar');
                assert.equal(avatars.length, 4, '4 member avatars are visible');
            })
            .then('the overflow count shows $expectedOverflowCount in the first project row', async function (expectedOverflowCount) {
                let firstRow = document.querySelector('[data-test-projects-list] tr[data-test-data-table-row]');
                let overflow = firstRow.querySelector('td[data-test-data-table-cell="members"] .member-avatars .member-avatars-overflow');
                assert.ok(overflow, 'Overflow badge is present');
                assert.equal(overflow.textContent.trim(), `${expectedOverflowCount}`, `Overflow badge shows ${expectedOverflowCount}`);
            })
    );
}
