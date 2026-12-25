import applyQuery from '../helpers/apply-query';
import sortByFields from '../helpers/model/sort-by-fields';

/**
 * Gaia's run_attention view: read only, list and get
 */
export function register(server) {
	server.get('/runattention', (schema, request) => {
		let rows = applyQuery(schema.runattentions.all(), request);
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
			rows.meta = { links: total > number * limit ? { next: { href: `/runattention?page=${number + 1}` } } : {} };
		}
		return rows;
	});

	server.get('/runattention/:id', (schema, request) => schema.runattentions.find(request.params.id));
}
