/* global server */
import { click, currentURL, fillIn, find, findAll, visit } from '@ember/test-helpers';
import { Response } from 'miragejs';
import workspaceOverviewSteps from '../workspace/workspace-overview-steps';
import agentFixtureSteps, { createAgent } from './agent-fixtures';
import { chooseOption, clearSelect, isSelectOpen, openSelect, removeSelectedOption, searchSelect, selectOptionTexts, placeholderSelector, selectTrigger, selectedItemSelector, selectedOptionTexts } from 'prometheus/tests/helpers/select';

const FIELDS = { scopes: '[data-field="agent.delegationScopes"]', workspace: '[data-field="agent.workspaceId"]', runtime: '[data-field="agent.runtimeId"]', roles: '[data-field="agent.roles"]' };

const AI_SWITCH = '[data-test-agent-ai-all-projects]';

const names = (list) => list.split(',').map((name) => name.trim());

const texts = (selector) => findAll(selector).map((element) => element.textContent.trim());

/**
 * An agent of the workspace with delegation scopes, and AI for all projects on or off.
 *
 * @param {String} name the agent's name
 * @param {String} code the workspace's short code
 * @param {Array} scopes the delegation scopes
 * @param {Boolean} aiAllProjects whether AI for all projects is on
 * @return {Object} the agent
 */
function createScopedAgent(name, code, scopes, aiAllProjects) {
	let workspace = server.schema.workspaces.findBy({ shortCode: code });
	let email = `${name.toLowerCase().replace(/\s+/g, '.')}@projects4.me`;
	return createAgent(name).update({ email, workspaceId: workspace.id, delegationScopes: JSON.stringify(scopes), aiAllProjects });
}

export default function (assert) {
	return agentFixtureSteps(workspaceOverviewSteps(assert))
		.given('Agent "$name" with the email "$email" has no workspace', function (name, email) {
			createAgent(name).update({ email, workspaceId: null });
			assert.ok(true, `Agent ${name} has no workspace`);
		})
		.given('Service client "$name" of kind $kind is $status', function (name, kind, status) {
			server.create('serviceclient', { name, kind, status });
			assert.ok(true, `Service client ${name} of kind ${kind} is ${status}`);
		})
		.given('There is an agent "$name" in the workspace "$code" bound to "$client"', function (name, code, client) {
			let workspace = server.schema.workspaces.findBy({ shortCode: code });
			let runtime = server.schema.serviceclients.findBy({ name: client });
			createAgent(name).update({ email: 'agent.served@projects4.me', workspaceId: workspace.id, runtimeId: runtime.id });
			assert.ok(true, `Agent ${name} is served by ${client}`);
		})
		.given('There is an agent "$name" in the workspace "$code" with AI for all projects', function (name, code) {
			createScopedAgent(name, code, ['issue.*'], true);
			assert.ok(true, `Agent ${name} has AI for all projects`);
		})
		.given('There is an agent "$name" in the workspace "$code" with the delegation scopes "$scopes"', function (name, code, scopes) {
			createScopedAgent(name, code, names(scopes), false);
			assert.ok(true, `Agent ${name} has the delegation scopes ${scopes}`);
		})
		.when('User turns AI for all projects $state', async function (state) {
			let input = find(`${AI_SWITCH} input`);
			if (input.checked !== (state === 'on')) {
				await click(input);
			}
			assert.equal(input.checked, state === 'on', `AI for all projects is ${state}`);
		})
		.then('The AI for all projects switch is $state', function (state) {
			assert.equal(find(`${AI_SWITCH} input`).checked, state === 'on', `The switch is ${state}`);
		})
		.then('Agent "$name" has AI for all projects $state', function (name, state) {
			assert.strictEqual(server.schema.agents.findBy({ name }).aiAllProjects, state === 'on', `Agent ${name} has AI for all projects ${state}`);
		})
		.given('Service client "$name" is disabled while the form is open', function (name) {
			server.schema.serviceclients.findBy({ name }).update({ status: 'disabled' });
			assert.ok(true, `Service client ${name} is disabled`);
		})
		.given('Gaia fails to list the service clients', function () {
			server.get('/serviceclient', () => new Response(500, {}, { errors: [{ status: '500', title: 'Internal Server Error' }] }));
			assert.ok(true, 'Gaia fails to list the service clients');
		})
		.then('The agent form has no runtime field', function () {
			assert.equal(findAll(FIELDS.runtime).length, 0, 'The runtime field is hidden');
		})
		.when('User clears the agent runtime field', async function () {
			await clearSelect(FIELDS.runtime);
			assert.ok(true, 'User cleared the runtime');
		})
		.then('Agent "$name" is served by "$client"', function (name, client) {
			let runtime = server.schema.serviceclients.findBy({ name: client });
			assert.equal(server.schema.agents.findBy({ name }).runtimeId, runtime.id, `Agent ${name} is served by ${client}`);
		})
		.then('Agent "$name" is served by its workspace\'s runtime', function (name) {
			assert.strictEqual(server.schema.agents.findBy({ name }).runtimeId, null, `Agent ${name} has no runtime of its own`);
		})
		.given('Saving a role assignment fails', function () {
			server.post('/userrole', () => new Response(500, {}, { status: 'ERROR' }));
			assert.ok(true, 'Saving a role assignment fails');
		})
		.given('Gaia refuses to create an agent with "$message"', function (message) {
			server.post('/agent', () => new Response(403, {}, { error: message }));
			assert.ok(true, `Gaia refuses to create an agent with ${message}`);
		})
		.when('User clicks the New agent button on the Agents tab', async function () {
			await click('[data-btn="new-agents"]');
			assert.ok(true, 'User clicked the New agent button');
		})
		.given('Roles "$items" exist', function (list) {
			names(list).forEach((name) => server.create('role', { name }));
			assert.ok(true, `Roles ${list} exist`);
		})
		.then('The agent $field list shows "$items" in that order', async function (field, list) {
			if (!isSelectOpen(FIELDS[field])) {
				await openSelect(FIELDS[field]);
			}
			assert.deepEqual(selectOptionTexts(), names(list), `The ${field} list shows ${list}`);
		})
		.when('User searches "$query" in the agent $field field', async function (query, field) {
			await searchSelect(FIELDS[field], query);
			assert.ok(true, `User searched ${query} in the ${field} field`);
		})
		.when('User picks "$name" in the agent $field field', async function (name, field) {
			await chooseOption(FIELDS[field], name);
			assert.ok(true, `User picked ${name} in the ${field} field`);
		})
		.when('User removes "$name" from the agent $field field', async function (name, field) {
			await removeSelectedOption(FIELDS[field], name);
			assert.ok(true, `User removed ${name} from the ${field} field`);
		})
		.then('The agent $field field shows "$items"', function (field, list) {
			// The workspace and the runtime are single selects, the others are multiple selects.
			let picked = ['workspace', 'runtime'].includes(field)
				? findAll(selectedItemSelector(FIELDS[field])).map((element) => element.textContent.trim())
				: selectedOptionTexts(FIELDS[field]);
			assert.deepEqual(picked, names(list), `The ${field} field shows ${list}`);
		})
		.then('The agent workspace field shows the placeholder "$text"', function (text) {
			assert.equal(find(placeholderSelector(FIELDS.workspace)).textContent.trim(), text, `The workspace field shows ${text}`);
		})
		.then('The agent workspace field is disabled', function () {
			assert.equal(selectTrigger(FIELDS.workspace).getAttribute('aria-disabled'), 'true', 'The workspace cannot be changed');
		})
		.then('Agent "$name" belongs to the workspace "$code"', function (name, code) {
			let workspace = server.schema.workspaces.findBy({ shortCode: code });
			assert.equal(server.schema.agents.findBy({ name }).workspaceId, workspace.id, `Agent ${name} belongs to ${code}`);
		})
		.then('Agent "$name" is active', function (name) {
			let agent = server.schema.agents.findBy({ name });
			assert.equal(server.schema.users.find(agent.userId).accountStatus, 'active', `Agent ${name} is active`);
		})
		.when('User enters "$value" in agent name field', async function (value) {
			await fillIn('[data-field="agent.name"] input', value);
			assert.ok(true, `User entered ${value} in agent name field`);
		})
		.when('User enters "$value" in agent email field', async function (value) {
			await fillIn('[data-field="agent.email"] input', value);
			assert.ok(true, `User entered ${value} in agent email field`);
		})
		.when('User opens the edit page of agent "$name"', async function (name) {
			await visit(`/app/agent/edit/${server.schema.agents.findBy({ name }).id}`);
			assert.ok(true, `User opened the edit page of ${name}`);
		})
		.when('User saves the agent', async function () {
			await click('[data-btn="save"]');
			assert.ok(true, 'User saved the agent');
		})
		.then('Agent "$name" is saved with the email "$email"', function (name, email) {
			let agent = server.schema.agents.findBy({ name });
			assert.ok(agent, `Agent ${name} is saved`);
			assert.equal(server.schema.users.find(agent.userId).email, email, `Agent ${name} has the email ${email}`);
		})
		.then('Agent "$name" has the model config simple "$simple", complex "$complex" and escalation "$escalation"', function (name, simple, complex, escalation) {
			let config = server.schema.agents.findBy({ name }).modelConfig;
			assert.deepEqual(config, { simple, complex, escalation }, 'The model config is saved');
		})
		.when('User types the scope "$scope" in the agent scopes field', async function (scope) {
			await searchSelect(FIELDS.scopes, scope);
			await chooseOption(FIELDS.scopes, scope);
			assert.ok(true, `User typed the scope ${scope}`);
		})
		.then('Agent "$name" has the delegation scopes "$items"', function (name, list) {
			let stored = server.schema.agents.findBy({ name }).delegationScopes;
			let scopes = typeof stored === 'string' ? JSON.parse(stored) : stored;
			assert.deepEqual(scopes, names(list), `Agent ${name} has the delegation scopes ${list}`);
		})
		.then('The agent page shows the delegation scopes "$items"', function (list) {
			assert.equal(find('[data-agent-field="delegation-scopes"]').textContent.trim(), list, 'The page shows the scopes');
		})
		.then('The agent page shows "$text" as its delegation scopes', function (text) {
			assert.equal(find('[data-agent-field="delegation-scopes"]').textContent.trim(), text, 'The page shows the text');
		})
		.then('User sees the $type message "$message"', function (type, message) {
			let messages = Array.from(document.querySelectorAll(`[data-test-toast="${type === 'error' ? 'err' : 'ok'}"] [data-test-toast-text]`));
			assert.ok(messages.some((el) => el.textContent.trim() === message), `User sees the ${type} message ${message}`);
		})
		.then('User is on the page of agent "$name"', function (name) {
			let agent = server.schema.agents.findBy({ name });
			assert.equal(currentURL(), `/app/agent/${agent.id}`, `User is on the page of agent ${name}`);
		})
		.then('Agent "$name" is a member of the projects "$items"', function (name, list) {
			let userId = server.schema.agents.findBy({ name }).userId;
			let projects = server.schema.memberships.where({ userId }).models.map((membership) => server.schema.projects.find(membership.projectId).name);
			assert.deepEqual(projects.sort(), names(list), `Agent ${name} is a member of ${list}`);
		})
		.then('Agent "$name" has the roles "$items"', function (name, list) {
			let userId = server.schema.agents.findBy({ name }).userId;
			let roles = server.schema.userroles.where({ userId }).models.map((userrole) => server.schema.roles.find(userrole.roleId).name);
			assert.deepEqual(roles.sort(), names(list), `Agent ${name} has the roles ${list}`);
		});
}
