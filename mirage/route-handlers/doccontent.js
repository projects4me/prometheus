import applyQuery from '../helpers/apply-query';

export function register(server) {
	server.get('/doccontent', (schema, request) => {
		return applyQuery(schema.doccontents.all(), request);
	});
}
