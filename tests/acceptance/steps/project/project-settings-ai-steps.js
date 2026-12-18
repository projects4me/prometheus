import { click, currentURL, fillIn, find, visit } from '@ember/test-helpers';
import { Response } from 'miragejs';
import applyQuery from 'prometheus/mirage/helpers/apply-query';
import { chooseOption } from 'prometheus/tests/helpers/select';
import steps from '../steps';

const parseOptionalNumber = (raw) => {
    if (raw === '' || raw === 'empty') {
        return null;
    }
    return Number(raw);
};

function createWorkspaceAgent(workspaceCode, name, { accountStatus = 'active', delegationScopes = [] } = {}) {
    let workspace = server.schema.workspaces.findBy({ shortCode: workspaceCode });
    let user = server.create('user', {
        name,
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@projects4.me`,
        type: 'agent',
        accountStatus
    });
    return server.create('agent', {
        name,
        workspaceId: workspace.id,
        userId: user.id,
        user,
        accountStatus,
        delegationScopes: JSON.stringify(delegationScopes)
    });
}

export const given = function () {
    return [
        {
            'Project AI workspace "$workspaceCode" exists': (assert) => async function (workspaceCode) {
                let workspace = server.schema.workspaces.findBy({ shortCode: workspaceCode })
                    ?? server.create('workspace', { name: `${workspaceCode} Workspace`, shortCode: workspaceCode });
                assert.ok(workspace, `Workspace ${workspaceCode} exists`);
            }
        },
        {
            'Project AI workspace "$workspaceCode" has project "$shortCode"': (assert) => async function (workspaceCode, shortCode) {
                let workspace = server.schema.workspaces.findBy({ shortCode: workspaceCode })
                    ?? server.create('workspace', { name: `${workspaceCode} Workspace`, shortCode: workspaceCode });
                let project = server.create('project', {
                    name: `${shortCode} Project`,
                    shortCode,
                    workspaceId: workspace.id,
                    workspace
                });
                let user = server.schema.users.find('1');
                if (user) {
                    server.create('membership', { userId: user.id, projectId: project.id, user, project });
                }
                assert.ok(project, `Project ${shortCode} exists in workspace ${workspaceCode}`);
            }
        },
        {
            'Workspace "$workspaceCode" has delegable active agent "$name"': (assert) => async function (workspaceCode, name) {
                let agent = createWorkspaceAgent(workspaceCode, name, {
                    accountStatus: 'active',
                    delegationScopes: ['doc.get', 'docassist.create', 'docassist.update']
                });
                assert.ok(agent, `Delegable active agent ${name} exists`);
            }
        },
        {
            'Workspace "$workspaceCode" has non-delegable active agent "$name"': (assert) => async function (workspaceCode, name) {
                let agent = createWorkspaceAgent(workspaceCode, name, {
                    accountStatus: 'active',
                    delegationScopes: []
                });
                assert.ok(agent, `Non-delegable active agent ${name} exists`);
            }
        },
        {
            'Workspace "$workspaceCode" has inactive agent "$name"': (assert) => async function (workspaceCode, name) {
                let agent = createWorkspaceAgent(workspaceCode, name, {
                    accountStatus: 'inactive',
                    delegationScopes: ['doc.get']
                });
                assert.ok(agent, `Inactive agent ${name} exists`);
            }
        },
        {
            'Project "$shortCode" has AI settings enabled with agent "$agentName" and limits "$uRate" "$pRate" "$uBudget" "$pBudget"': (assert) => async function (shortCode, agentName, uRate, pRate, uBudget, pBudget) {
                let project = server.schema.projects.findBy({ shortCode });
                let agent = server.schema.agents.findBy({ name: agentName });
                let row = server.create('projectai', {
                    projectId: project.id,
                    project,
                    enabled: true,
                    agentId: agent.id,
                    agent,
                    userRequestsPerHour: parseOptionalNumber(uRate),
                    projectRequestsPerHour: parseOptionalNumber(pRate),
                    userBudgetUsd: parseOptionalNumber(uBudget),
                    projectBudgetUsd: parseOptionalNumber(pBudget)
                });
                assert.ok(row, `Projectai exists for ${shortCode}`);
            }
        },
        {
            'Loading project AI fails once': (assert) => async function () {
                let failedOnce = false;
                server.get('/projectai', (schema, request) => {
                    if (!failedOnce) {
                        failedOnce = true;
                        return new Response(500, {}, { error: 'Temporary failure' });
                    }
                    return applyQuery(schema.projectais.all(), request);
                });
                assert.ok(true, 'First GET /projectai returns 500');
            }
        },
        {
            'Creating project AI fails once with 409 conflict': (assert) => async function () {
                let failedOnce = false;
                server.post('/projectai', (schema, request) => {
                    if (!failedOnce) {
                        failedOnce = true;
                        return new Response(409, {}, { error: 'AI configuration already exists for this project.' });
                    }
                    let body = JSON.parse(request.requestBody || '{}');
                    let attrs = body?.data?.attributes || {};
                    let agent = attrs.agentId ? schema.agents.find(attrs.agentId) : null;
                    let project = attrs.projectId ? schema.projects.find(attrs.projectId) : null;
                    return schema.projectais.create({
                        ...attrs,
                        agent,
                        project
                    });
                });
                assert.ok(true, 'First POST /projectai returns 409 conflict');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            'User opens project settings index for "$shortCode"': (assert) => async function (shortCode) {
                await visit(`/app/project/${shortCode.toLowerCase()}/settings`);
                assert.ok(true, `Opened project settings index for ${shortCode}`);
            }
        },
        {
            'User opens project AI settings for "$shortCode"': (assert) => async function (shortCode) {
                await visit(`/app/project/${shortCode.toLowerCase()}/settings/ai`);
                assert.ok(true, `Opened project AI settings for ${shortCode}`);
            }
        },
        {
            'User toggles project AI $state': (assert) => async function (state) {
                let input = find('[data-test-project-ai-enabled-switch] input');
                let targetChecked = state === 'on';
                if (input.checked !== targetChecked) {
                    await click(input);
                }
                assert.strictEqual(input.checked, targetChecked, `Project AI switch is ${state}`);
            }
        },
        {
            'User picks acting agent "$name"': (assert) => async function (name) {
                await chooseOption('[data-field="projectai.agentId"]', name);
                assert.ok(true, `Selected acting agent ${name}`);
            }
        },
        {
            'User sets project AI limit "$field" to "$value"': (assert) => async function (field, value) {
                await fillIn(`[data-field="projectai.${field}"] input`, value);
                assert.ok(true, `Set ${field} to ${value}`);
            }
        },
        {
            'User clears project AI limit "$field"': (assert) => async function (field) {
                await fillIn(`[data-field="projectai.${field}"] input`, '');
                assert.ok(true, `Cleared ${field}`);
            }
        },
        {
            'User saves project AI settings': (assert) => async function () {
                await click('[data-test-project-ai-save]');
                assert.ok(true, 'Clicked Save on project AI settings');
            }
        },
        {
            'User retries loading project AI settings': (assert) => async function () {
                await click('[data-test-project-ai-load-error] [data-test-error-state-retry]');
                assert.ok(true, 'Clicked Retry on project AI settings');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            'User is on project AI settings for "$shortCode"': (assert) => async function (shortCode) {
                assert.strictEqual(
                    currentURL(),
                    `/app/project/${shortCode.toLowerCase()}/settings/ai`,
                    `Redirected to project AI settings for ${shortCode}`
                );
            }
        },
        {
            'Project AI acting agent picker displays "$name"': (assert) => async function (name) {
                assert.dom('[data-field="projectai.agentId"] .ember-power-select-selected-item').includesText(name);
            }
        },
        {
            'Project "$shortCode" has stored AI enabled with agent "$agentName"': (assert) => async function (shortCode, agentName) {
                let project = server.schema.projects.findBy({ shortCode });
                let agent = server.schema.agents.findBy({ name: agentName });
                let row = server.schema.projectais.findBy({ projectId: project.id });
                assert.ok(row, 'Projectai row is stored');
                assert.strictEqual(row.enabled, true, 'AI is enabled');
                assert.strictEqual(String(row.agentId), String(agent.id), `Acting agent is ${agentName}`);
            }
        },
        {
            'Project "$shortCode" has stored AI disabled': (assert) => async function (shortCode) {
                let project = server.schema.projects.findBy({ shortCode });
                let row = server.schema.projectais.findBy({ projectId: project.id });
                assert.ok(row, 'Projectai row is stored');
                assert.strictEqual(row.enabled, false, 'AI is disabled');
            }
        },
        {
            'Project "$shortCode" has stored AI limits "$uRate" "$pRate" "$uBudget" "$pBudget"': (assert) => async function (shortCode, uRate, pRate, uBudget, pBudget) {
                let project = server.schema.projects.findBy({ shortCode });
                let row = server.schema.projectais.findBy({ projectId: project.id });
                assert.strictEqual(row.userRequestsPerHour ?? null, parseOptionalNumber(uRate), 'userRequestsPerHour matches');
                assert.strictEqual(row.projectRequestsPerHour ?? null, parseOptionalNumber(pRate), 'projectRequestsPerHour matches');
                assert.strictEqual(row.userBudgetUsd ?? null, parseOptionalNumber(uBudget), 'userBudgetUsd matches');
                assert.strictEqual(row.projectBudgetUsd ?? null, parseOptionalNumber(pBudget), 'projectBudgetUsd matches');
            }
        },
        {
            'Project AI field "$field" shows error containing "$text"': (assert) => async function (field, text) {
                let selector = field === 'agentId'
                    ? `[data-field="projectai.${field}"] [data-field-select="message"]`
                    : `[data-field="projectai.${field}"] [data-field-text="message"]`;
                assert.dom(selector).includesText(text);
            }
        },
        {
            'Project AI field "$field" control is focused': (assert) => async function (field) {
                let expected = field === 'agentId'
                    ? find(`[data-field="projectai.${field}"] .field-select__control [tabindex]:not([tabindex="-1"])`)
                    : find(`[data-field="projectai.${field}"] input`);
                assert.ok(expected, `Control exists for ${field}`);
                assert.strictEqual(document.activeElement, expected, `Focus landed on ${field} control, not an info button`);
            }
        },
        {
            'Project AI settings show form error containing "$text"': (assert) => async function (text) {
                assert.dom('[data-test-project-ai-form-error]').includesText(text);
            }
        },
        {
            'Project AI settings show the read-only notice': (assert) => async function () {
                assert.dom('[data-test-project-ai-readonly]').exists();
                assert.dom('[data-test-project-ai-enabled-switch] input').isDisabled();
            }
        },
        {
            'User is on access denied page': (assert) => async function () {
                assert.ok(currentURL().includes('/app/access-denied'), `Expected access-denied, got ${currentURL()}`);
            }
        },
        {
            'Project AI settings show the load error state': (assert) => async function () {
                assert.dom('[data-test-project-ai-load-error]').exists();
                assert.dom('[data-test-project-ai-load-error] [data-test-error-state-retry]').exists();
            }
        },
        {
            'Project AI settings form is ready': (assert) => async function () {
                assert.dom('[data-test-project-ai-enabled-switch] input').exists();
                assert.dom('[data-test-project-ai-save]').exists();
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
