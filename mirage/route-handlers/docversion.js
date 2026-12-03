import { Response } from 'miragejs';
import applyQuery from '../helpers/apply-query';
import sortByFields from '../helpers/model/sort-by-fields';

const notFound = () => new Response(404, {}, { status: 'ERROR', messages: ['Not Found'] });

export function register(server) {
	server.get('/docversion', (schema, request) => {
		let versions = applyQuery(schema.docversions.all(), request);
		let { sort, order } = request.queryParams;
		return sort ? sortByFields(sort, order, versions) : versions;
	});

	server.get('/docversion/:id', (schema, request) => {
		return schema.docversions.find(request.params.id) ?? notFound();
	});
}
