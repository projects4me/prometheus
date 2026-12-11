import { Response } from 'miragejs';

/**
 * Filters rows by the Gaia query: `(Docassisttotal.projectId : X)`, `docId`, and the inclusive day bounds
 * `(Docassisttotal.day >: from)` and `(Docassisttotal.day <: to)`
 */
function matches(row, query) {
    let equals = (field) => [...query.matchAll(new RegExp(`Docassisttotal\\.${field} : ([^\\s)]+)`, 'g'))].map(m => m[1]);
    let bound = (op) => query.match(new RegExp(`Docassisttotal\\.day ${op} ([^\\s)]+)`))?.[1];
    for (let field of ['projectId', 'docId']) {
        let values = equals(field);
        if (values.length && !values.includes(String(row[field]))) {
            return false;
        }
    }
    let from = bound('>:');
    let to = bound('<:');
    return !(from && row.day < from) && !(to && row.day > to);
}

export function register(server) {
    server.get('/docassisttotal', function (schema, request) {
        let { query = '', limit, page } = request.queryParams;
        let rows = schema.docassisttotals.all().models.filter(row => matches(row, query));
        let size = Number(limit) || rows.length || 1;
        let offset = ((Number(page) || 1) - 1) * size;
        let slice = rows.slice(offset, offset + size);
        let json = this.serialize(schema.docassisttotals.all().filter(row => slice.some(r => r.id === row.id)));
        json.meta = { count: slice.length, links: offset + size < rows.length ? { next: `?page=${(Number(page) || 1) + 1}` } : {} };
        return new Response(200, {}, json);
    });

    server.get('/docassisttotal/:id', (schema, request) => schema.docassisttotals.find(request.params.id)
        ?? new Response(404, {}, { status: 'ERROR', messages: ['Not Found'] }));
}
