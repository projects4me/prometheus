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

	server.get('/integrationconnector', (schema) => schema.integrationconnectors.all());
}
