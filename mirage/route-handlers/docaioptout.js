import { Response } from 'miragejs';
import getRequestData from '../helpers/parse-request';

// Gaia answers a rejected write with { status: 'ERROR', messages: [...] } (403 with `error`, a list).
const error = (status, title, detail) => new Response(status, {}, status === 403 ? { error: [{ title, detail }] } : { status: 'ERROR', messages: [detail] });
const notFound = () => new Response(404, {}, { status: 'ERROR', messages: ['Not Found'] });

/**
 * Docaioptout as Gaia has it: get, create and delete, no update. One active row per doc and user (a second
 * create is a 422) and only the row's user may delete it (a 403). `me` in the query is the current user.
 */
export function register(server, ctx) {
	const me = () => String(ctx?.get('currentUser')?.id);

	server.get('/docaioptout', (schema, request) => {
		let query = request.queryParams.query || '';
		let docId = query.match(/Docaioptout\.docId : ([^\s)]+)/)?.[1];
		let userId = query.match(/Docaioptout\.userId : ([^\s)]+)/)?.[1];
		userId = userId === 'me' ? me() : userId;
		return schema.docaioptouts.all().filter((row) => (!docId || String(row.docId) === docId) && (!userId || String(row.userId) === userId));
	});

	server.post('/docaioptout', (schema, request) => {
		let attributes = getRequestData(request).attributes;
		let userId = String(attributes.userId ?? me());
		if (schema.docaioptouts.findBy({ docId: String(attributes.docId), userId })) {
			return error(422, 'Unprocessable', 'You already paused unprompted suggestions on this doc.');
		}
		return server.create('docaioptout', {
			...attributes,
			docId: String(attributes.docId),
			userId,
			dateCreated: new Date().toISOString().slice(0, 19).replace('T', ' ')
		});
	});

	server.delete('/docaioptout/:id', (schema, request) => {
		let record = schema.docaioptouts.find(request.params.id);
		if (!record) {
			return notFound();
		}
		if (String(record.userId) !== me()) {
			return error(403, 'Forbidden', 'Only the person who paused the suggestions can resume them.');
		}
		record.destroy();
		return record;
	});
}
