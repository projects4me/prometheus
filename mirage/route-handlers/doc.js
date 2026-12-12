import { Response } from 'miragejs';
import getRequestData from '../helpers/parse-request';
import applyQuery from '../helpers/apply-query';
import sortByFields from '../helpers/model/sort-by-fields';

const AI_MODES = ['off', 'asked', 'mine', 'everywhere'];

const invalidMode = () => new Response(422, {}, { error: [{ title: 'Unprocessable', detail: 'aiMode must be one of: off, asked, mine, everywhere.' }] });

const notFound = () => new Response(404, {}, { status: 'ERROR', messages: ['Not Found'] });

export function register(server) {
	server.get('/doc', (schema, request) => {
		let docs = applyQuery(schema.docs.all(), request);
		// The doc picker of Linked docs searches titles across projects: (Doc.title CONTAINS <text>)
		let contains = /\(Doc\.title CONTAINS ([^)]*)\)/.exec(request.queryParams.query || '');
		if (contains) {
			let text = contains[1].trim().toLowerCase();
			docs = docs.filter((doc) => String(doc.title).toLowerCase().includes(text));
		}
		let { sort, order } = request.queryParams;
		return sort ? sortByFields(sort, order, docs) : docs;
	});

	server.get('/doc/:id', (schema, request) => {
		return schema.docs.find(request.params.id) ?? notFound();
	});

	server.post('/doc', (schema, request) => {
		let requestData = getRequestData(request);
		// A new doc comes without a mode (null): Gaia stores its default, asked.
		let { aiMode, ...attributes } = requestData.attributes;
		if (aiMode != null && !AI_MODES.includes(aiMode)) {
			return invalidMode();
		}
		return server.create('doc', { ...attributes, aiMode: aiMode ?? 'asked', dateModified: requestData.attributes.dateModified ?? new Date().toISOString().slice(0, 19).replace('T', ' ') });
	});

	server.patch('/doc/:id', (schema, request) => {
		let requestData = getRequestData(request);
		let record = schema.docs.find(request.params.id);
		if (!record) {
			return notFound();
		}
		let { aiMode, ...attributes } = requestData.attributes;
		if (aiMode != null && !AI_MODES.includes(aiMode)) {
			return invalidMode();
		}
		record.update(aiMode == null ? attributes : { ...attributes, aiMode });
		return record;
	});

	server.delete('/doc/:id', (schema, request) => {
		let record = schema.docs.find(request.params.id);
		if (!record) {
			return notFound();
		}
		record.destroy();
		return record;
	});
}
