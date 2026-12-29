import getRequestData from '../helpers/parse-request';
import { Response } from 'miragejs';

const CHOICES = {
	project: () => [{ value: 'TEAM', label: 'Team project' }, { value: 'OPS', label: 'Operations' }],
	issuetype: context => context.project === 'OPS'
		? [{ value: '20001', label: 'Incident' }]
		: [{ value: '10004', label: 'Bug' }, { value: '10002', label: 'Task' }]
};

/**
 * Gaia's integrationoptionlist: a request is created `pending` and the job fills in the choices later, so the first
 * re-read of a row is `done` (or `failed` while `server.optionListFailures` counts down). `options` and `context`
 * are sent as JSON text, as Gaia keeps them in text columns.
 */
export function register(server) {
	server.post('/integrationoptionlist', (schema, request) => {
		let { attributes } = getRequestData(request);
		if (!schema.integrationconnections.find(attributes.connectionId)) {
			return new Response(422, {}, { status: 'ERROR', messages: ['connectionId must be the id of an existing integration connection'] });
		}
		return schema.integrationoptionlists.create({
			connectionId: attributes.connectionId, operation: attributes.operation, field: attributes.field,
			context: JSON.stringify(attributes.context ?? {}), status: 'pending', options: null, truncated: false, error: null, finishedAt: null
		});
	});

	server.get('/integrationoptionlist/:id', (schema, request) => {
		let row = schema.integrationoptionlists.find(request.params.id);
		if (!row) {
			return new Response(404, {}, { status: 'ERROR', messages: ['Not found'] });
		}
		if (row.status === 'pending') {
			if (server.optionListFailures > 0) {
				server.optionListFailures -= 1;
				row.update({ status: 'failed', error: 'The connector refused the request', finishedAt: new Date().toISOString() });
			} else {
				let context = JSON.parse(row.context || '{}');
				let options = (CHOICES[row.field] ?? (() => []))(context);
				row.update({ status: 'done', options: JSON.stringify(options), finishedAt: new Date().toISOString() });
			}
		}
		return row;
	});
}
