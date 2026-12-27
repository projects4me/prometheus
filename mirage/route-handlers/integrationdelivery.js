import applyQuery from '../helpers/apply-query';
import sortByFields from '../helpers/model/sort-by-fields';

/**
 * Pages a collection like Gaia: no total, only meta.links.next while more rows follow the page
 */
export function pageRows(rows, request) {
	let { sort, order, page, limit } = request.queryParams;
	if (sort) {
		rows = sortByFields(sort, order, rows);
	}
	limit = Number(limit);
	if (limit > 0) {
		let number = Math.max(1, Number(page) || 1);
		let total = rows.length;
		rows = rows.slice((number - 1) * limit, number * limit);
		rows.meta = { links: total > number * limit ? { next: { href: `${request.url}&page=${number + 1}` } } : {} };
	}
	return rows;
}

export function register(server) {
	server.get('/integrationdelivery', (schema, request) => {
		return pageRows(applyQuery(schema.integrationdeliveries.all(), request), request);
	});
}
