/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * @param {number} bytes How many random bytes
 * @return {string} Lower-case hex of that many random bytes; never all zeros (W3C forbids it)
 */
function randomHex(bytes) {
	let values = new Uint8Array(bytes);
	do {
		crypto.getRandomValues(values);
	} while (values.every((value) => value === 0));
	return Array.from(values, (value) => value.toString(16).padStart(2, '0')).join('');
}

/**
 * Builds a W3C `traceparent` header value for one new trace: `00-<32 hex trace id>-<16 hex span id>-01`.
 * Gaia continues the trace and answers with the correlation id.
 *
 * @function buildTraceparent
 * @namespace Prometheus.Utils
 * @return {string}
 */
export function buildTraceparent() {
	return `00-${randomHex(16)}-${randomHex(8)}-01`;
}

/**
 * The correlation id Gaia gave a failed call: `correlationId` in the JSON error body, else the
 * `X-Correlation-Id` response header.
 *
 * @function correlationIdFrom
 * @namespace Prometheus.Utils
 * @param {Object} [payload] The parsed error body
 * @param {Object} [headers] The response headers (any key case)
 * @return {string|null}
 */
export function correlationIdFrom(payload, headers) {
	let fromBody = payload?.correlationId;
	if (fromBody) {
		return String(fromBody);
	}
	let key = Object.keys(headers ?? {}).find((name) => name.toLowerCase() === 'x-correlation-id');
	return key && headers[key] ? String(headers[key]) : null;
}
