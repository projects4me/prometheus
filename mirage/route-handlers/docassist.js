import { Response } from 'miragejs';
import getRequestData from '../helpers/parse-request';
import applyQuery from '../helpers/apply-query';
import { LIMIT_REASONS, ERROR_STATUS, ERROR_MESSAGES, getDocassistScenario, now } from '../helpers/docassist-scenario';

const error = (status, message) => new Response(status, {}, { status: 'ERROR', messages: [message] });
const notFound = () => error(404, 'Not Found');

export function register(server, ctx) {
	server.get('/docassist', (schema, request) => applyQuery(schema.docassists.all(), request));

	server.get('/docassist/:id', (schema, request) => schema.docassists.find(request.params.id) ?? notFound());

	server.post('/docassist', (schema, request) => {
		let attributes = getRequestData(request).attributes;
		let { scenario, limit } = getDocassistScenario(server);

		if (LIMIT_REASONS.includes(scenario)) {
			server.create('docassist', {
				...attributes,
				blockIds: attributes.blockIds ?? [],
				status: 'rejected',
				reason: scenario,
				dateCreated: now(),
				dateFinished: now()
			});
			return new Response(429, {}, { status: 'ERROR', messages: [scenario], reason: scenario, limit });
		}
		if (ERROR_STATUS[scenario]) {
			return error(ERROR_STATUS[scenario], ERROR_MESSAGES[scenario] ?? scenario);
		}

		let record = server.create('docassist', {
			...attributes,
			blockIds: attributes.blockIds ?? [],
			requestedBy: attributes.requestedBy ?? ctx?.get('currentUser')?.id,
			status: 'queued',
			reason: null,
			dateFinished: null,
			dateCreated: now()
		});
		return new Response(202, {}, server.serializerOrRegistry.serialize(record, request));
	});
}
