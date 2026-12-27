import applyQuery from '../helpers/apply-query';
import getRequestData from '../helpers/parse-request';
import { Response } from 'miragejs';
import sortByFields from '../helpers/model/sort-by-fields';

/**
 * Gaia's integrationconnection list and the read-only integrationconnector catalog
 */
export function register(server) {
	server.get('/integrationconnection', (schema, request) => {
		let rows = applyQuery(schema.integrationconnections.all(), request);
		let { sort, order, page, limit } = request.queryParams;
		if (sort) {
			rows = sortByFields(sort, order, rows);
		}
		// Like Gaia: no total, only meta.links.next while more rows follow the page
		limit = Number(limit);
		if (limit > 0) {
			let number = Math.max(1, Number(page) || 1);
			let total = rows.length;
			rows = rows.slice((number - 1) * limit, number * limit);
			rows.meta = { links: total > number * limit ? { next: { href: `/integrationconnection?page=${number + 1}` } } : {} };
		}
		return rows;
	});

	server.get('/integrationconnection/:id', (schema, request) => {
		return schema.integrationconnections.find(request.params.id) ?? new Response(404, {}, { status: 'ERROR', messages: ['Not found'] });
	});

	// Like Gaia: 422 with plain messages; the webhook secret comes back once, for connectors with triggers
	server.post('/integrationconnection', function (schema, request) {
		let { attributes } = getRequestData(request);
		let connector = schema.integrationconnectors.findBy({ key: attributes.connectorKey, version: String(attributes.connectorVersion) });
		let config = attributes.config ?? {};
		let credentials = attributes.credentials ?? {};
		for (let field of connector?.configFields ?? []) {
			let present = field.secret ? credentials[field.name] : config[field.name];
			if (field.required && (present === undefined || present === null || present === '')) {
				let message = field.secret ? `credentials needs the secret ${field.name}.` : `config needs the field ${field.name}.`;
				return new Response(422, {}, { status: 'ERROR', messages: [message] });
			}
		}
		let record = schema.integrationconnections.create({
			workspaceId: attributes.workspaceId, name: attributes.name, connectorKey: attributes.connectorKey,
			connectorVersion: attributes.connectorVersion, config, status: 'active',
			credentials: Object.fromEntries(Object.keys(credentials).map((name) => [name, { isSet: true }]))
		});
		if (!(connector?.triggers ?? []).length) {
			return record;
		}
		let secret = 'hook-secret-123';
		let document = this.serialize(record);
		document.data.attributes.hookSecret = secret;
		document.data.attributes.hookUrl = `/api/v1/integrationhook?connection=${record.id}&secret=${secret}`;
		return document;
	});

	// Like Gaia: edits, status changes (a disabled connection needs a passing test first, REENABLE_NEEDS_TEST),
	// and the rotation, where `hookSecret: null` makes a new secret that comes back once
	server.patch('/integrationconnection/:id', function (schema, request) {
		let { attributes } = getRequestData(request);
		let record = schema.integrationconnections.find(request.params.id);
		if (attributes.status === 'active' && record.status === 'disabled' && !record.testPassed) {
			return new Response(422, {}, { status: 'ERROR', messages: ['REENABLE_NEEDS_TEST: run a passing test before you activate this connection again.'] });
		}
		if (attributes.limits) {
			// like Gaia: a limit above its maximum is a 422, and the effective values follow the overrides
			let effective = record.effectiveLimits ?? {};
			for (let [key, value] of Object.entries(attributes.limits)) {
				if (effective[key]?.maximum !== undefined && Number(value) > effective[key].maximum) {
					return new Response(422, {}, { status: 'ERROR', messages: [`${key} must be at most ${effective[key].maximum}.`] });
				}
			}
			attributes.effectiveLimits = Object.fromEntries(Object.entries(effective).map(([key, entry]) => {
				let own = attributes.limits[key];
				return [key, { ...entry, value: own ?? entry.default, source: own === undefined ? 'system' : 'connection' }];
			}));
		}
		let { hookSecret, ...rest } = attributes;
		if (attributes.status === 'active') {
			rest = { ...rest, failureStreak: 0, circuitState: 'closed', circuitRetryAt: null, disabledReason: null, disabledAt: null };
		}
		if (attributes.credentials) {
			// the store masks the secrets: only their names and that they are set are kept
			rest.credentials = Object.fromEntries(Object.keys({ ...(record.credentials ?? {}), ...attributes.credentials }).map((name) => [name, { isSet: true }]));
		}
		record.update(rest);
		if (!('hookSecret' in attributes) || hookSecret !== null) {
			return record;
		}
		record.update({ hookSet: true });
		let secret = 'rotated-secret-456';
		let document = this.serialize(record);
		document.data.attributes.hookSecret = secret;
		document.data.attributes.hookUrl = `/api/v1/integrationhook?connection=${record.id}&secret=${secret}`;
		return document;
	});

	server.delete('/integrationconnection/:id', (schema, request) => {
		schema.integrationconnections.find(request.params.id).destroy();
		return new Response(204);
	});

	// Like Gaia: a test is created queued and a job fills in the result later; a test for an unknown connection is 422
	server.post('/integrationconnectiontest', (schema, request) => {
		let { attributes } = getRequestData(request);
		if (!schema.integrationconnections.find(attributes.connectionId)) {
			return new Response(422, {}, { status: 'ERROR', messages: ['connectionId must be the id of an existing integration connection'] });
		}
		return schema.integrationconnectiontests.create({
			connectionId: attributes.connectionId, status: 'queued', message: null, missingScopes: null, finishedAt: null,
			dateCreated: new Date().toISOString()
		});
	});

	server.get('/integrationconnectiontest', (schema, request) => {
		let rows = applyQuery(schema.integrationconnectiontests.all(), request);
		let { sort, order, limit } = request.queryParams;
		if (sort) {
			rows = sortByFields(sort, order, rows);
		}
		return Number(limit) > 0 ? rows.slice(0, Number(limit)) : rows;
	});

	server.get('/integrationconnectiontest/:id', (schema, request) => {
		return schema.integrationconnectiontests.find(request.params.id) ?? new Response(404, {}, { status: 'ERROR', messages: ['Not found'] });
	});

	server.get('/integrationconnector', (schema) => schema.integrationconnectors.all());
}
