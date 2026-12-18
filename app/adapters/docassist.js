/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ApplicationAdapter from './application';
import AdapterError from '@ember-data/adapter/error';

const REASON_PREFIX = /^([a-z][a-z0-9_]*):/;

/**
 * Gaia refuses a Docassist create with a reason (429 with `reason` and `limit`, 422 with a `<code>:` prefix on
 * `messages[0]`, or 403, 423 and 502 with the reason in `messages`) that the UI shows to the person. The refusal
 * keeps it in the error's `meta` instead of the application adapter's generic error; a 403 with a reason is a
 * refusal rather than a sign-out, and a 422 without a `<code>:` prefix stays the application adapter's validation
 * error.
 *
 * @class Docassist
 * @namespace Prometheus.Adapter
 * @extends Application
 */
export default class DocassistAdapter extends ApplicationAdapter {
    _createErrorResponse(status, payload) {
        if (status === 401 || ![403, 422, 423, 429, 502].includes(status)) {
            return super._createErrorResponse(status, payload);
        }
        let detail = Array.isArray(payload?.messages) ? payload.messages[0] : undefined;
        let reason = payload?.reason;
        if (status === 422) {
            let match = typeof detail === 'string' ? REASON_PREFIX.exec(detail) : null;
            if (!match) {
                return super._createErrorResponse(status, payload);
            }
            reason = reason ?? match[1];
        } else if (status === 403 && !detail && !reason) {
            // a plain permission 403 is the application adapter's, not a refusal
            return super._createErrorResponse(status, payload);
        } else {
            reason = reason ?? detail;
        }
        return new AdapterError([{
            status: String(status),
            title: 'Docassist refused',
            detail,
            meta: { reason, limit: payload?.limit }
        }]);
    }
}
