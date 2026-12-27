import { Response } from 'miragejs';
import { click, currentURL, fillIn, visit, waitUntil } from '@ember/test-helpers';
import ENV from 'prometheus/config/environment';
import { failMnemosyne, seedMnemosyneStatus } from 'prometheus/mirage/route-handlers/mnemosyne';
import workspaceOverviewSteps from './workspace-overview-steps';
import { waitForModalClosed } from '../common-steps/modal-steps';

/** The paths requested while Mnemosyne is not configured, and the way back to its URL (steps do not share `this`). */
let mnemosyneRequests = [];
let restoreMnemosyneUrl = null;

export default function (assert) {
    return workspaceOverviewSteps(assert)
        .given('Project "$name" exists outside workspace $code', async function (name, code) {
            let other = server.create('workspace', { name: `${name} workspace`, shortCode: `${name}`.toUpperCase().slice(0, 6) });
            server.create('project', { name, shortCode: name.toUpperCase().slice(0, 6), workspaceId: other.id });
            server.create('repository', { name: 'projects4me/loner', projectId: String(server.schema.projects.findBy({ name }).id) });
            assert.ok(true, `${name} is outside ${code}`);
        })
        .given('Gaia refuses to move projects with "$message"', async function (message) {
            server.patch('/project/:id', () => new Response(422, {}, { status: 'ERROR', messages: [message] }));
            assert.ok(true, 'Gaia refuses');
        })
        .given('Workspace $code has $a agents, $w workflows, $t tool servers and $s skills, and another workspace has one of each', async function (code, a, w, t, s) {
            let id = server.schema.workspaces.findBy({ shortCode: code }).id;
            let other = server.create('workspace', { name: 'Other', shortCode: 'OTHR' }).id;
            let make = (model, n, workspaceId, extra) => Array.from({ length: n }, (_, i) => server.create(model, { name: `${model} ${workspaceId} ${i}`, workspaceId: String(workspaceId), ...extra }));
            [['agent', a], ['workflow', w], ['toolserver', t], ['skill', s]].forEach(([model, n]) => {
                make(model, parseInt(n, 10), id);
                make(model, 1, other);
            });
            assert.ok(true, 'records seeded');
        })
        .given('Gaia fails to list the workspace\'s skills', async function () {
            server.get('/skill', () => new Response(500, {}, { status: 'ERROR', messages: ['Skills are down'] }));
            assert.ok(true, 'skills fail');
        })
        .when('User opens the Add project dialog', async function () {
            await click('[data-btn="add-project"]');
        })
        .when('User chooses the project "$name" in the Add project dialog', async function (name) {
            await click('.workspace-add-project-modal .ember-power-select-trigger');
            assert.dom('.workspace-add-project-modal').exists('dialog open');
            let option = [...document.querySelectorAll('.ember-power-select-option')].find((el) => el.textContent.includes(name));
            assert.ok(option, `option ${name} is listed`);
            await click(option);
        })
        .when('User confirms the Add project dialog', async function () {
            await click('.workspace-add-project-modal [data-btn="confirm-add-project"]');
        })
        .then('The Add project dialog shows the sharing and the environment', function () {
            assert.dom('[data-test-add-project-sharing]').exists('sharing table');
            assert.dom('[data-test-sharing-to-project] [data-test-user-chip]').exists('workspace members join the project');
            assert.dom('[data-test-add-project-repository]').includesText('projects4me/loner');
            assert.dom('[data-test-add-project-alone]').exists('alone hint');
        })
        .then('The Add project dialog shows the error "$message"', function (message) {
            assert.dom('[data-test-add-project-error]').hasText(message);
        })
        .given('The first project of workspace $code has $count runs in progress', async function (code, count) {
            let workspace = server.schema.workspaces.findBy({ shortCode: code });
            server.schema.projects.where({ workspaceId: workspace.id }).models[0].update({ runsInProgress: parseInt(count, 10) });
            assert.ok(true, `a project of ${code} has ${count} runs in progress`);
        })
        .when('User opens the Invite member dialog', async function () {
            await click('.workspace-members [data-btn="invite-member"]');
        })
        .when('User chooses the person "$name" in the Invite member dialog', async function (name) {
            await click('.workspace-invite-member-modal .ember-power-select-trigger');
            let option = [...document.querySelectorAll('.ember-power-select-option')].find((item) => item.textContent.includes(name));
            assert.ok(option, `option ${name} is listed`);
            await click(option);
        })
        .then('The Invite member dialog says they join all $count projects', function (count) {
            assert.dom('[data-test-invite-hint]').includesText(`all ${count} projects`);
        })
        .when('User confirms the Invite member dialog', async function () {
            await click('.workspace-invite-member-modal [data-btn="confirm-invite-member"]');
            await waitForModalClosed('.workspace-invite-member-modal');
        })
        .then('The Members table lists "$name" once with $count of $total projects', async function (name, count, total) {
            let rows = [...document.querySelectorAll('.workspace-members [data-member-id]')].filter((row) => row.textContent.includes(name));
            assert.equal(rows.length, 1, 'listed once');
            assert.dom('.workspace-members [data-test-member-projects]').includesText(`${count} of ${total}`);
        })
        .given('User $userId has $count open issues in workspace $code', async function (userId, count, code) {
            let workspace = server.schema.workspaces.findBy({ shortCode: code });
            let project = server.schema.projects.where({ workspaceId: workspace.id }).models[0];
            let open = server.create('issuestatus', { name: 'open', done: '0' });
            for (let i = 0; i < parseInt(count, 10); i++) {
                server.create('issue', { subject: `Open ${i}`, projectId: String(project.id), assignee: String(userId), statusId: String(open.id), issuestatus: open });
            }
            let finished = server.create('issuestatus', { name: 'finished', done: '1' });
            server.create('issue', { subject: 'Finished', projectId: String(project.id), assignee: String(userId), statusId: String(finished.id), issuestatus: finished });
            server.schema.projects.where({ workspaceId: workspace.id }).models.forEach((item) => {
                server.create('membership', { projectId: String(item.id), userId: String(userId) });
            });
            assert.ok(true, `User ${userId} has ${count} open issues`);
        })
        .when('User opens the Remove member dialog of "$name"', async function (name) {
            let row = [...document.querySelectorAll('.workspace-members tbody tr')].find((item) => item.textContent.includes(name));
            assert.ok(row, `${name} is listed`);
            await click(row.querySelector('[data-btn="remove-member"]'));
            await waitUntil(() => document.querySelector('[data-test-remove-summary]'));
        })
        .then('The Remove member dialog lists $count open issues', function (count) {
            assert.dom('[data-test-remove-issue]').exists({ count: parseInt(count, 10) });
        })
        .when('User chooses "$name" as the assignee of all issues in the Remove member dialog', async function (name) {
            await click('.workspace-remove-member-modal .ember-power-select-trigger');
            let option = [...document.querySelectorAll('.ember-power-select-option')].find((item) => item.textContent.includes(name));
            assert.ok(option, `option ${name} is listed`);
            await click(option);
            await click('.workspace-remove-member-modal [data-btn="apply-set-all"]');
        })
        .when('User confirms the Remove member dialog', async function () {
            await click('.workspace-remove-member-modal [data-btn="confirm-remove-member"]');
        })
        .then('The Members table no longer lists "$name"', async function (name) {
            await waitUntil(() => !document.querySelector('.workspace-remove-member-modal') || document.querySelector('[data-test-remove-error]'));
            assert.equal(document.querySelector('[data-test-remove-error]')?.textContent.trim() || '', '', 'no error shown');
            let rows = [...document.querySelectorAll('.workspace-members [data-member-id]')].filter((row) => row.textContent.includes(name));
            assert.equal(rows.length, 0, `${name} is gone`);
        })
        .then('User $userId has no memberships in workspace $code', function (userId, code) {
            let workspace = server.schema.workspaces.findBy({ shortCode: code });
            let projectIds = server.schema.projects.where({ workspaceId: workspace.id }).models.map((item) => String(item.id));
            let left = server.schema.memberships.where((item) => String(item.userId) === String(userId) && projectIds.includes(String(item.projectId)));
            assert.equal(left.models.length, 0, 'no memberships left');
        })
        .then('The open issues of workspace $code are assigned to User $userId', function (code, userId) {
            let open = server.schema.issues.where((item) => item.subject.startsWith('Open'));
            assert.equal(open.models.length, 2);
            open.models.forEach((issue) => assert.equal(String(issue.assignee), String(userId), 'handed over'));
        })
        .when('User opens the Move project out dialog of the first project', async function () {
            await click('.workspace-member-projects [data-btn="move-project"]');
        })
        .when('User confirms the Move project out dialog', async function () {
            await click('.workspace-move-project-modal [data-btn="confirm-move-project"]');
        })
        .then('The Move project out dialog warns of $count runs in progress', function (count) {
            assert.dom('[data-test-move-out-runs]').includesText(`${count} Talos run`);
            assert.dom('[data-test-move-out-facts] li').exists({ count: 3 });
        })
        .then('The Move project out dialog shows the error "$message"', function (message) {
            assert.dom('.workspace-move-project-modal').exists('dialog stays open');
            assert.dom('[data-test-move-out-error]').hasText(message);
        })
        .then('The Move project out dialog is closed', async function () {
            await waitForModalClosed('.workspace-move-project-modal');
            assert.dom('.workspace-move-project-modal').doesNotExist();
        })
        .when('User visits $path', async function (path) {
            await visit(`/${path}`);
        })
        .when('User renames the workspace in Settings to "$name"', async function (name) {
            await fillIn('[data-field="workspace.name"] input', name);
        })
        .when('User confirms deleting the workspace in Settings', async function () {
            await click('.workspace-settings-delete [data-btn="delete"]');
            await click('.workspace-delete-modal [data-btn="confirm-delete"]');
        })
        .when('User saves the workspace details in Settings', async function () {
            await click('[data-btn="save"]');
        })
        .when('User picks "$name" as the manager in Settings', async function (name) {
            await click('.workspace-details-form [data-field="workspace.managerId"] .ember-power-select-trigger');
            let option = [...document.querySelectorAll('.ember-power-select-option')].find((el) => el.textContent.includes(name));
            assert.ok(option, `option ${name} is listed`);
            await click(option);
        })
        .then('Workspace $code has manager User $userId', function (code, userId) {
            assert.equal(String(server.schema.workspaces.findBy({ shortCode: code }).managerId), String(userId), 'manager stored');
        })
        .then('Workspace "$name" with code "$code" is stored', function (name, code) {
            let workspace = server.schema.workspaces.findBy({ shortCode: code });
            assert.ok(workspace, 'workspace exists');
            assert.equal(workspace.name, name, 'name stored');
        })
        .then('The workspace settings show the tabs "$tabs"',function (tabs) {
            let shown = [...document.querySelectorAll('.workspace-head [data-tab]')].map((tab) => tab.dataset.tab);
            assert.deepEqual(shown, tabs.split(', '), 'the seven tabs are shown');
        })
        .then('The workspace settings Projects tab is open', function () {
            assert.dom('.workspace-head [data-tab="projects"]').exists();
            assert.dom('.workspace-head [data-tab="projects"][aria-selected="true"]').exists('Projects tab is active');
        })
        .given('Service client "$name" of kind runtime exists with status "$status"', async function (name, status) {
            server.create('serviceclient', { name, kind: 'runtime', status });
            assert.ok(true, `runtime ${name} registered`);
        })
        .given('Workspace $code has no runtime bound', async function (code) {
            assert.equal(server.schema.workspaces.findBy({ shortCode: code }).runtimeId ?? null, null, 'no runtime bound');
        })
        .when('User picks the runtime "$name" on the Environment tab', async function (name) {
            await click('.workspace-environment-bind .ember-power-select-trigger');
            let option = [...document.querySelectorAll('.workspace-environment-bind .ember-power-select-option')].find((el) => el.textContent.includes(name));
            assert.ok(option, `option ${name} is listed`);
            await click(option);
        })
        .when('User saves the runtime on the Environment tab', async function () {
            await click('[data-btn="save-runtime"]');
        })
        .when('User unbinds the runtime on the Environment tab', async function () {
            await click('[data-btn="unbind-runtime"]');
        })
        .then('Workspace $code is bound to runtime "$name"', function (code, name) {
            let workspace = server.schema.workspaces.findBy({ shortCode: code });
            let runtime = server.schema.serviceclients.findBy({ name });
            assert.equal(String(workspace.runtimeId), String(runtime.id), 'runtime bound in the API');
            assert.dom('.workspace-environment-runtime [data-test-environment-runtime]').includesText(name);
        })
        .then('Workspace $code has no runtime', function (code) {
            assert.equal(server.schema.workspaces.findBy({ shortCode: code }).runtimeId ?? null, null, 'runtime unbound in the API');
            assert.dom('.workspace-environment-runtime [data-test-environment-dot]').doesNotExist();
            assert.dom('[data-btn="unbind-runtime"]').doesNotExist();
        })
        .then('The Environment tab shows the refusal "$message"', function (message) {
            assert.dom('.workspace-environment-runtime [data-test-environment-error]').includesText(message);
            assert.dom('.workspace-environment-runtime [data-test-environment-dot]').doesNotExist();
        })
        .given('Workspace $code has repositories "$a" on "$ab" and "$b" on "$bb"', async function (code, a, ab, b, bb) {
            let workspace = server.schema.workspaces.findBy({ shortCode: code });
            let project = server.schema.projects.where({ workspaceId: workspace.id }).models[0];
            server.create('repository', { name: a, url: `git@example.com:${a}.git`, baseBranch: ab, workspaceId: String(workspace.id), projectId: String(project.id) });
            server.create('repository', { name: b, url: `git@example.com:${b}.git`, baseBranch: bb, workspaceId: String(workspace.id) });
            assert.ok(true, 'repositories created');
        })
        .given('Workspace $code has repositories "$a" on "$ab" and "$b" on "$bb" and "$c" on "$cb"', async function (code, a, ab, b, bb, c, cb) {
            let workspace = server.schema.workspaces.findBy({ shortCode: code });
            for (let [name, branch] of [[a, ab], [b, bb], [c, cb]]) {
                server.create('repository', { name, url: `git@example.com:${name}.git`, baseBranch: branch, workspaceId: String(workspace.id) });
            }
            assert.ok(true, 'repositories created');
        })
        .given('Mnemosyne knows the repositories of workspace $code as succeeded, missing and failed', async function (code) {
            let workspace = server.schema.workspaces.findBy({ shortCode: code });
            let ids = server.schema.repositories.where({ workspaceId: String(workspace.id) }).models.map((repository) => repository.id);
            seedMnemosyneStatus(server, workspace.id, ids);
            assert.ok(true, 'Mnemosyne status seeded');
        })
        .given('Mnemosyne is not configured', async function () {
            let url = ENV.mnemosyne.url;
            ENV.mnemosyne.url = '';
            restoreMnemosyneUrl = () => {
                ENV.mnemosyne.url = url;
            };
            mnemosyneRequests = [];
            let handled = server.pretender.handledRequest;
            server.pretender.handledRequest = (verb, path, request) => {
                mnemosyneRequests.push(path);
                return handled?.call(server.pretender, verb, path, request);
            };
            assert.ok(true, 'no Mnemosyne URL');
        })
        .given('Mnemosyne answers $status', async function (status) {
            failMnemosyne(server, parseInt(status, 10));
            assert.ok(true, 'Mnemosyne answers a failure');
        })
        .when('Mnemosyne recovers', async function () {
            failMnemosyne(server, null);
            assert.ok(true, 'Mnemosyne is back');
        })
        .when('User retries the Mnemosyne status', async function () {
            await click('[data-btn="retry-knowledge"]');
        })
        .then('The Mnemosyne column shows for "$name" "$one" and "$two" and "$three"', function (name, one, two, three) {
            let row = document.querySelector(`.workspace-environment-repositories [data-repository-id]`) && [...document.querySelectorAll('.workspace-environment-repositories tbody tr')].find((tr) => tr.textContent.includes(name));
            assert.ok(row, `row of ${name}`);
            let cell = row.querySelector('[data-test-knowledge-cell]');
            assert.ok(cell, 'the Mnemosyne cell');
            for (let text of [one, two, three]) {
                assert.ok(cell.textContent.includes(text), `${name} shows "${text}"`);
            }
        })
        .when('User opens the credential menu of "$name"', async function (name) {
            let row = [...document.querySelectorAll('.workspace-environment-repositories tbody tr')].find((tr) => tr.textContent.includes(name));
            await click(row.querySelector('[data-test-dropdown-trigger]'));
        })
        .when('User chooses "$action" credential', async function (action) {
            await click(`.app-ui-dropdown__menu.is-open [data-btn="${action.toLowerCase()}-credential"]`);
        })
        .when('User types the credential "$secret"', async function (secret) {
            await fillIn('[data-field="workspace.environment.credential"] input', secret);
        })
        .when('User saves the credential', async function () {
            await click('[data-btn="confirm-credential"]');
        })
        .when('User confirms the removal', async function () {
            await click('[data-test-confirm-prompt] [data-btn="save"]');
        })
        .then('The credential dialog is closed and "$name" shows "$text"', async function (name, text) {
            await waitForModalClosed('.workspace-credential-modal');
            assert.dom('.workspace-credential-modal').doesNotExist();
            let row = [...document.querySelectorAll('.workspace-environment-repositories tbody tr')].find((tr) => tr.textContent.includes(name));
            assert.ok(row.querySelector('[data-test-knowledge-credential]').textContent.includes(text), `${name} shows "${text}"`);
        })
        .then('"$name" shows "$text"', function (name, text) {
            let row = [...document.querySelectorAll('.workspace-environment-repositories tbody tr')].find((tr) => tr.textContent.includes(name));
            assert.ok(row.querySelector('[data-test-knowledge-credential]').textContent.includes(text), `${name} shows "${text}"`);
        })
        .then('The credential dialog shows "$text"', function (text) {
            assert.dom('.workspace-credential-modal [data-test-credential-error]').includesText(text);
        })
        .then('The credential menu of "$name" offers "$one" and "$two"', function (name, one, two) {
            let row = [...document.querySelectorAll('.workspace-environment-repositories tbody tr')].find((tr) => tr.textContent.includes(name));
            let menu = row.querySelector('[data-test-dropdown-menu]').textContent;
            assert.ok(menu.includes(one) && menu.includes(two), 'menu items');
        })
        .then('The Mnemosyne column shows unavailable for $count repositories', function (count) {
            assert.dom('.workspace-environment-repositories [data-test-knowledge-unavailable]').exists({ count: parseInt(count, 10) });
            assert.dom('[data-btn="retry-knowledge"]').exists({ count: parseInt(count, 10) });
        })
        .then('The Environment tab has no Mnemosyne column and made no Mnemosyne request', function () {
            assert.dom('[data-test-data-table-header="knowledge"]').doesNotExist();
            assert.dom('[data-test-knowledge-cell]').doesNotExist();
            restoreMnemosyneUrl?.();
            let requests = mnemosyneRequests.filter((path) => path.includes('mnemosyne'));
            assert.strictEqual(requests.length, 0, 'no request to Mnemosyne');
        })
        .then('The Environment tab shows runtime "$name" online and $count repositories with base branches', function (name, count) {
            assert.dom('.workspace-environment-runtime [data-test-environment-runtime]').includesText(name);
            assert.dom('.workspace-environment-runtime [data-test-environment-dot].workspace-settings__dot--online').exists();
            assert.dom('.workspace-environment-repositories [data-repository-id]').exists({ count: parseInt(count, 10) });
            assert.dom('.workspace-environment-repositories [data-test-repository-branch]').exists({ count: parseInt(count, 10) });
            let projects = [...document.querySelectorAll('.workspace-environment-repositories [data-test-repository-project]')].map((cell) => cell.textContent.trim());
            assert.deepEqual(projects, ['ENG project 1', 'Workspace'], 'the project, or Workspace when there is none');
        })
        .given('Gaia refuses the workspace members with "$message"', async function (message) {
            server.get('/workspacemember', () => new Response(403, {}, { status: 'ERROR', error: message }));
            assert.ok(true, 'Gaia refuses the members');
        })
        .given('Gaia refuses the workspace projects with "$message"', async function (message) {
            server.get('/project', () => new Response(403, {}, { status: 'ERROR', error: message }));
            assert.ok(true, 'Gaia refuses the projects');
        })
        .then('The Members box shows the error "$message"', function (message) {
            assert.dom('.workspace-members [data-test-box-error]').includesText(message);
        })
        .then('The Member Projects box shows the error "$message"', function (message) {
            assert.dom('.workspace-member-projects [data-test-box-error]').includesText(message);
        })
        .then('The Members box lists $count rows', function (count) {
            assert.dom('.workspace-members [data-member-id]').exists({ count: parseInt(count, 10) });
        })
        .then('The Member Projects table lists $count projects with the four columns', function (count) {
            assert.dom('.workspace-member-projects [data-project-id]').exists({ count: parseInt(count, 10) });
            assert.dom('.workspace-member-projects th').exists({ count: 5 }, 'four data columns and the action column');
            assert.dom('.workspace-member-projects [data-test-project-open-issues]').exists({ count: parseInt(count, 10) });
            assert.dom('.workspace-member-projects [data-test-project-runs]').exists({ count: parseInt(count, 10) });
            assert.dom('.workspace-member-projects [data-btn="move-project"]').exists({ count: parseInt(count, 10) });
            assert.dom('.workspace-member-projects [data-btn="add-project"]').exists();
        })
        .then('The Members table lists $count person with the sharing callout for $projects projects', function (count, projects) {
            assert.dom('.workspace-members [data-member-id]').exists({ count: parseInt(count, 10) });
            assert.dom('.workspace-members [data-members-callout]').includesText(`all ${projects} projects`);
            assert.dom('.workspace-members [data-test-member-projects]').includesText(`2 of ${projects}`);
            assert.dom('.workspace-members [data-test-member-type]').exists({ count: parseInt(count, 10) });
            assert.dom('.workspace-members [data-btn="remove-member"]').exists({ count: parseInt(count, 10) });
            assert.dom('.workspace-members [data-btn="invite-member"]').exists();
        })
        .then('The Agents tab lists $a agents, $w workflows, $t tool servers and $s skills with links and New buttons', function (a, w, t, s) {
            let count = { agents: a, workflows: w, toolservers: t, skills: s };
            Object.entries(count).forEach(([box, n]) => {
                assert.dom(`[data-agents-box="${box}"] [data-row-id]`).exists({ count: parseInt(n, 10) }, `${box} rows`);
                assert.dom(`[data-agents-box="${box}"] [data-btn="new-${box}"]`).exists(`${box} New button`);
            });
            assert.dom('[data-agents-box="agents"] [data-row-id] a').exists({ count: 2 }, 'agent names link');
            assert.dom('[data-agents-box="toolservers"]').includesText('No tool servers yet');
        })
        .then('The Skills box on the Agents tab shows its own error and the Agents box still lists $n agents', function (n) {
            assert.dom('[data-agents-box="skills"] [data-test-box-error]').exists('skills error');
            assert.dom('[data-agents-box="agents"] [data-row-id]').exists({ count: parseInt(n, 10) });
        })
        .then('Workspace $code is deleted and the workspaces list is shown', function (code) {
            assert.notOk(server.schema.workspaces.findBy({ shortCode: code }), `Workspace ${code} is deleted`);
            assert.ok(/^\/app\/workspace(\?|$)/.test(currentURL()), 'The workspaces list is shown');
        })
        .then('The workspace settings delete button is disabled', function () {
            assert.dom('.workspace-settings-delete [data-btn="delete"]').isDisabled('Delete is disabled');
        });
}
