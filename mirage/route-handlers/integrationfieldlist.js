import getRequestData from '../helpers/parse-request';
import { Response } from 'miragejs';

/**
 * Gaia's integrationfieldlist: a request is created `pending` and the job fills in the fields later, so the first
 * re-read of a row is `done` with the fields in `server.customFields` (path, title, type; paths relative to the
 * payload), or `failed` while `server.fieldListFailures` counts down. `fields` is sent as JSON text, as Gaia keeps it
 * in a text column. While `server.fieldListReadStatus` is set, a re-read answers with that HTTP status.
 */
export function register(server) {
	server.post('/integrationfieldlist', (schema, request) => {
		let { attributes } = getRequestData(request);
		if (!schema.integrationconnections.find(attributes.connectionId)) {
			return new Response(422, {}, { status: 'ERROR', messages: ['connectionId must be the id of an existing integration connection'] });
		}
		return schema.integrationfieldlists.create({
			connectionId: attributes.connectionId, eventType: attributes.eventType,
			status: 'pending', fields: null, truncated: false, error: null, finishedAt: null
		});
	});

	server.get('/integrationfieldlist/:id', (schema, request) => {
		let row = schema.integrationfieldlists.find(request.params.id);
		if (!row) {
			return new Response(404, {}, { status: 'ERROR', messages: ['Not found'] });
		}
		if (server.fieldListReadStatus) {
			return new Response(server.fieldListReadStatus, {}, { errors: [{ status: String(server.fieldListReadStatus), detail: 'The read failed' }] });
		}
		if (row.status === 'pending') {
			if (server.fieldListFailures > 0) {
				server.fieldListFailures -= 1;
				row.update({ status: 'failed', error: 'The connector refused the request', finishedAt: new Date().toISOString() });
			} else {
				row.update({ status: 'done', fields: JSON.stringify(server.customFields ?? []), finishedAt: new Date().toISOString() });
			}
		}
		return row;
	});
}
