import { Response } from 'miragejs';
import getRequestData from '../helpers/parse-request';
import applyQuery from '../helpers/apply-query';
import sortByFields from '../helpers/model/sort-by-fields';

const notFound = () => new Response(404, {}, { status: 'ERROR', messages: ['Not Found'] });

export function register(server) {
	server.get('/doc', (schema, request) => {
		let docs = applyQuery(schema.docs.all(), request);
		let { sort, order } = request.queryParams;
		return sort ? sortByFields(sort, order, docs) : docs;
	});

	server.get('/doc/:id', (schema, request) => {
		return schema.docs.find(request.params.id) ?? notFound();
	});

	server.post('/doc', (schema, request) => {
		let requestData = getRequestData(request);
		return server.create('doc', { ...requestData.attributes, dateModified: requestData.attributes.dateModified ?? new Date().toISOString().slice(0, 19).replace('T', ' ') });
	});

	server.patch('/doc/:id', (schema, request) => {
		let requestData = getRequestData(request);
		let record = schema.docs.find(request.params.id);
		if (!record) {
			return notFound();
		}
		record.update(requestData.attributes);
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
