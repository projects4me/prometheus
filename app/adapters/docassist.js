/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ApplicationAdapter from './application';
import AdapterError from '@ember-data/adapter/error';

/**
 * Gaia refuses a Docassist create with a reason (429 with `reason` and `limit`, or 403, 423 and 502 with the reason
 * in `messages`) that the UI shows to the person. The refusal keeps it in the error's `meta` instead of the
 * application adapter's generic error, and a 403 here is a refusal, not a sign-out.
 *
 * @class Docassist
 * @namespace Prometheus.Adapter
 * @extends Application
 */
export default class DocassistAdapter extends ApplicationAdapter {
    _createErrorResponse(status, payload) {
        if (status === 401 || ![403, 423, 429, 502].includes(status)) {
            return super._createErrorResponse(status, payload);
        }
        let detail = Array.isArray(payload?.messages) ? payload.messages[0] : undefined;
        if (status === 403 && !detail && !payload?.reason) {
            // a plain permission 403 is the application adapter's, not a refusal
            return super._createErrorResponse(status, payload);
        }
        return new AdapterError([{
            status: String(status),
            title: 'Docassist refused',
            detail,
            meta: { reason: payload?.reason ?? detail, limit: payload?.limit }
        }]);
    }
}
