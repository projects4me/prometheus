import { Response } from 'miragejs';
import ENV from 'prometheus/config/environment';

const SUPPORTED_METHODS = ['GET', 'POST', 'PATCH'];

/**
 * Gaia's bulk resource (POST /api/v1/bulk, gaia/docs/architecture/bulk/decisions.md) on Mirage.
 *
 * Each GET, POST or PATCH item is answered by the Mirage handler registered for its method and URL (a
 * write item's body is passed on as the request body), so a batch returns the same data the separate
 * calls would, in order. Like Gaia, a malformed or oversized batch is refused with a 400 and an item
 * whose URL no handler serves comes back with its own 404. The client sends no DELETE items, so a batch
 * with any other method is refused with a 400.
 *
 * @param {Object} server The Mirage server
 */
export function register(server) {
    server.post('/bulk', async (schema, request) => {
        let requests = JSON.parse(request.requestBody || '{}').requests;
        let limit = ENV.APP.bulkMaxRequests;

        // like Gaia, an invalid batch is refused as a whole (GET, POST and PATCH items are supported here)
        if (!Array.isArray(requests) || requests.length === 0 || requests.length > limit
            || requests.some((item) => !SUPPORTED_METHODS.includes(item.method))) {
            return new Response(400, {}, { error: 'Invalid bulk request' });
        }

        let responses = [];

        // Gaia runs the calls one at a time, in order
        for (let item of requests) {
            responses.push(await respond(server, request, item));
        }

        return { responses };
    });
}

/**
 * Runs one item through the handler Mirage registered for its URL.
 *
 * @param {Object} server The Mirage server
 * @param {Object} outer The bulk request (its Authorization header is reused)
 * @param {Object} item The bulk item { id, method, url, body }
 * @return {Promise<Object>} { id, status, body, durationMs }
 */
async function respond(server, outer, item) {
    let url = `${ENV.api.host}${item.url}`;
    let request = {
        method: item.method,
        url,
        requestHeaders: outer.requestHeaders,
        requestBody: item.body == null ? null : JSON.stringify(item.body)
    };
    // pretender's route lookup; it fills request.params and request.queryParams
    let match = server.pretender._handlerFor(item.method, url, request);

    if (!match) {
        return { id: item.id, status: 404, body: { error: 'Not Found' }, durationMs: 0 };
    }

    let [status, , body] = await match.handler(request);

    return { id: item.id, status, body: typeof body === 'string' && body ? JSON.parse(body) : (body || null), durationMs: 0 };
}
