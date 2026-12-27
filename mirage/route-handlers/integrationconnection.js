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

	server.get('/integrationconnection/:id', (schema, request) => schema.integrationconnections.find(request.params.id));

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
			connectorVersion: attributes.connectorVersion, config, status: 'active'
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

	server.get('/integrationconnector', (schema) => schema.integrationconnectors.all());
}
