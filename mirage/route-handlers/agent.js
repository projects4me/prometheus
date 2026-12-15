/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { Response } from 'miragejs';
import applyQuery from '../helpers/apply-query';
import getRequestData from '../helpers/parse-request';
import limitModel from '../helpers/limit-model';
import exportResponse from '../helpers/export-response';

/**
 * Gaia's refusal of a runtime binding (RBAC D-080): only an active service client of kind runtime or ares may serve
 * an agent. An empty value is no binding.
 *
 * @param {Object} schema the Mirage schema
 * @param {String} runtimeId the requested binding
 * @return {Response|null} the 422, or null when the binding is allowed
 */
function refuseRuntime(schema, runtimeId) {
	if (!runtimeId) {
		return null;
	}
	let client = schema.serviceclients.find(runtimeId);
	if (client && client.status === 'active' && ['runtime', 'ares'].includes(client.kind)) {
		return null;
	}
	return new Response(422, {}, { status: 'ERROR', messages: ['runtimeId must be the id of an active service client of kind runtime or ares.'] });
}

/**
 * An agent's delegation scopes as a list, whether they come as an array or as Gaia's JSON string.
 *
 * @param {Array|String|null} scopes the scopes as stored or sent
 * @return {Array} the scopes
 */
function scopesOf(scopes) {
	if (typeof scopes === 'string') {
		try {
			scopes = JSON.parse(scopes);
		} catch {
			return scopes.trim() ? [scopes] : [];
		}
	}
	return Array.isArray(scopes) ? scopes : [];
}

/**
 * Gaia's refusal of an agent's AI for all projects (Docs D-019): an agent that has it on needs delegation scopes and
 * is the only one of its workspace with it on. Like Gaia, an update is checked only when it turns the switch on or
 * changes the scopes. Gaia's 403 for a caller who is not a workspace admin is not modelled: tests stub it.
 *
 * @param {Object} schema the Mirage schema
 * @param {Object} attributes the agent as it would be saved
 * @param {String} [agentId] the agent being updated
 * @return {Response|null} the 422, or null when it is allowed
 */
function refuseAiAllProjects(schema, attributes, agentId) {
	if (!attributes.aiAllProjects) {
		return null;
	}
	if (scopesOf(attributes.delegationScopes).length === 0) {
		return new Response(422, {}, { status: 'ERROR', messages: ['AI for all projects needs a delegable agent (one with delegation scopes).'] });
	}
	let taken = schema.agents.where((agent) => agent.workspaceId === attributes.workspaceId && agent.aiAllProjects && agent.id !== agentId).models.length > 0;
	if (taken) {
		return new Response(422, {}, { status: 'ERROR', messages: ['Another agent of this workspace already has AI for all projects turned on.'] });
	}
	return null;
}

/**
 * Agents as Gaia serves them: an agent row tied to a users row of type agent. A new agent creates its user from
 * the `email` and `accountStatus` of the payload, as Gaia's AgentController does. Like Gaia (Workspaces D-006), a
 * new agent needs a workspace and becomes a member of every project of it. AI for all projects follows Gaia's
 * refusals.
 *
 * @param {Object} server the Mirage server
 */
export function register(server) {
	server.get('/agent', (schema, request) => {
		if (request.queryParams.export) {
			return exportResponse('agent', request);
		}
		let agents = applyQuery(schema.agents.all(), request);

		return limitModel(request.queryParams.limit, agents, request.queryParams.page);
	});

	server.get('/agent/:id', (schema, request) => schema.agents.find(request.params.id));

	server.post('/agent', (schema, request) => {
		let { attributes } = getRequestData(request);
		let { email, accountStatus, ...agentAttributes } = attributes;
		if (!agentAttributes.workspaceId) {
			return new Response(422, {}, { status: 'ERROR', messages: ['workspaceId is required: an agent belongs to a workspace.'] });
		}
		if (!schema.workspaces.find(agentAttributes.workspaceId)) {
			return new Response(422, {}, { status: 'ERROR', messages: ['workspaceId must be the id of an existing workspace'] });
		}
		let refusal = refuseRuntime(schema, agentAttributes.runtimeId) || refuseAiAllProjects(schema, agentAttributes);
		if (refusal) {
			return refusal;
		}
		let user = schema.users.create({
			name: agentAttributes.name,
			email,
			accountStatus: accountStatus || 'active',
			type: 'agent'
		});
		let sponsor = agentAttributes.sponsorId ? schema.users.find(agentAttributes.sponsorId) : null;
		let agent = schema.agents.create({ ...agentAttributes, userId: user.id, user, sponsor });

		schema.projects.where({ workspaceId: agentAttributes.workspaceId }).models.forEach((project) => {
			schema.memberships.create({ userId: user.id, projectId: project.id });
		});

		return agent;
	});

	server.patch('/agent/:id', (schema, request) => {
		let { attributes } = getRequestData(request);
		let { email, accountStatus, ...agentAttributes } = attributes; // eslint-disable-line no-unused-vars
		let agent = schema.agents.find(request.params.id);
		if (agentAttributes.runtimeId !== undefined && agentAttributes.runtimeId !== agent.runtimeId) {
			let refusal = refuseRuntime(schema, agentAttributes.runtimeId);
			if (refusal) {
				return refusal;
			}
		}

		let turnsOn = agentAttributes.aiAllProjects === true && !agent.aiAllProjects;
		let scopesChange = agentAttributes.delegationScopes !== undefined
			&& JSON.stringify(scopesOf(agentAttributes.delegationScopes)) !== JSON.stringify(scopesOf(agent.delegationScopes));
		if (turnsOn || scopesChange) {
			let aiRefusal = refuseAiAllProjects(schema, { ...agent.attrs, ...agentAttributes }, agent.id);
			if (aiRefusal) {
				return aiRefusal;
			}
		}

		agent.update(agentAttributes);
		if (agentAttributes.sponsorId !== undefined) {
			agent.update({ sponsor: agentAttributes.sponsorId ? schema.users.find(agentAttributes.sponsorId) : null });
		}

		return agent;
	});

	server.delete('/agent/:id', (schema, request) => {
		let agent = schema.agents.find(request.params.id);

		schema.users.find(agent.userId)?.destroy();
		agent.destroy();

		return agent;
	});
}
