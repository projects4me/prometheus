import applyQuery from '../helpers/apply-query';

export function register(server) {
	server.get('/integrationdelivery', (schema, request) => {
		return applyQuery(schema.integrationdeliveries.all(), request);
	});
}
