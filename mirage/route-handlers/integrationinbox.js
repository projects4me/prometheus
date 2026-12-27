import applyQuery from '../helpers/apply-query';
import { pageRows } from './integrationdelivery';

/**
 * Gaia's read-only integrationinbox list
 */
export function register(server) {
	server.get('/integrationinbox', (schema, request) => {
		return pageRows(applyQuery(schema.integrationinboxes.all(), request), request);
	});
}
