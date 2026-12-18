import { Response } from 'miragejs';
import getRequestData from '../helpers/parse-request';
import applyQuery from '../helpers/apply-query';

const INT_LIMITS = ['userRequestsPerHour', 'projectRequestsPerHour'];
const FLOAT_LIMITS = ['userBudgetUsd', 'projectBudgetUsd'];

const isDeleted = (value) => value === true || value === 1 || value === '1';

function scopesOf(raw) {
	if (Array.isArray(raw)) {
		return raw.filter((scope) => typeof scope === 'string' && scope.trim().length > 0);
	}
	if (typeof raw === 'string' && raw.trim().length > 0) {
		try {
			let parsed = JSON.parse(raw);
			return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
		} catch {
			return [];
		}
	}
	return [];
}

/**
 * Mirrors Gaia's `projectaiBehavior` validation rules:
 * - Limits (when non-null) must be non-negative integers (rate) or non-negative numbers (budget).
 * - When `enabled` is true, `agentId` is required and must point to a live, delegable agent
 *   belonging to the project's workspace.
 * - When `enabled` is false, stale agents are allowed so AI can always be turned off.
 *
 * @param {Object} schema
 * @param {Object} attrs
 * @return {Response|null}
 */
function validateProjectai(schema, attrs) {
	let messages = [];

	for (let field of INT_LIMITS) {
		let value = attrs[field];
		if (value !== null && value !== undefined && value !== '') {
			let numeric = typeof value === 'number' ? value : Number(value);
			if (!Number.isInteger(numeric) || numeric < 0) {
				messages.push(`${field} must be a non-negative integer.`);
			}
		}
	}

	for (let field of FLOAT_LIMITS) {
		let value = attrs[field];
		if (value !== null && value !== undefined && value !== '') {
			let numeric = typeof value === 'number' ? value : Number(value);
			if (!Number.isFinite(numeric) || numeric < 0) {
				messages.push(`${field} must be a non-negative number.`);
			}
		}
	}

	if (attrs.enabled) {
		if (!attrs.agentId) {
			messages.push('agentId is required when AI is enabled.');
		} else {
			let agent = schema.agents.find(attrs.agentId);
			let agentUser = agent?.userId ? schema.users.find(agent.userId) : agent?.user;
			let isLive = Boolean(agent)
				&& !isDeleted(agent.deleted)
				&& (!agentUser || (agentUser.accountStatus === 'active' && !isDeleted(agentUser.deleted)))
				&& (agent.accountStatus === undefined || agent.accountStatus === 'active');

			if (!isLive) {
				messages.push('The acting agent is not live.');
			} else if (scopesOf(agent.delegationScopes).length === 0) {
				messages.push('The acting agent is not delegable (no delegation scopes).');
			} else {
				let project = attrs.projectId ? schema.projects.find(attrs.projectId) : null;
				if (!project?.workspaceId || String(agent.workspaceId) !== String(project.workspaceId)) {
					messages.push("The acting agent does not belong to the project's workspace.");
				}
			}
		}
	}

	if (messages.length > 0) {
		return new Response(422, {}, { status: 'ERROR', messages });
	}
	return null;
}

/**
 * Projectai resource route handlers mirroring Gaia's GET / POST / PATCH `/api/v1/projectai`.
 *
 * @param {Object} server
 */
export function register(server) {
	server.get('/projectai', (schema, request) => {
		let records = applyQuery(schema.projectais.all(), request);
		return records;
	});

	server.get('/projectai/:id', (schema, request) => {
		let record = schema.projectais.find(request.params.id);
		if (!record) {
			return new Response(404, {}, { status: 'ERROR', messages: ['Projectai not found.'] });
		}
		return record;
	});

	server.post('/projectai', (schema, request) => {
		let { attributes } = getRequestData(request);
		let existing = schema.projectais.where({ projectId: attributes.projectId }).models;
		if (existing.length > 0) {
			return new Response(409, {}, { status: 'ERROR', messages: ['AI settings already exist for this project.'] });
		}

		let refusal = validateProjectai(schema, attributes);
		if (refusal) {
			return refusal;
		}

		let agent = attributes.agentId ? schema.agents.find(attributes.agentId) : null;
		let project = attributes.projectId ? schema.projects.find(attributes.projectId) : null;
		return schema.projectais.create({
			...attributes,
			agent,
			project
		});
	});

	server.patch('/projectai/:id', (schema, request) => {
		let record = schema.projectais.find(request.params.id);
		if (!record) {
			return new Response(404, {}, { status: 'ERROR', messages: ['Projectai not found.'] });
		}

		let { attributes } = getRequestData(request);
		let merged = { ...record.attrs, ...attributes };
		let refusal = validateProjectai(schema, merged);
		if (refusal) {
			return refusal;
		}

		let updateAttrs = { ...attributes };
		if (Object.hasOwn(attributes, 'agentId')) {
			updateAttrs.agent = attributes.agentId ? schema.agents.find(attributes.agentId) : null;
		}
		record.update(updateAttrs);
		return record;
	});
}
