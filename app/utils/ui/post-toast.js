/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { getOwner } from '@ember/owner';

/**
 * Posts a translated toast through the toasts service (`AppUi::Toast`). The service is looked up from
 * the owner of `intl`, so callers keep passing only the intl service. The text is shown as text.
 *
 * @function postToast
 * @namespace Prometheus.Utils
 * @module Ui
 * @param {import('@ember/service').default} intl
 * @param {string} messageKey
 * @param {'success'|'error'|'info'} [type='success']
 * @param {Object} [values] Interpolation values for the message (shown as text: they may hold user names)
 * @return {Object|null} The toast, or null when there is no toasts service to post to
 */
export function postToast(intl, messageKey, type = 'success', values = {}) {
	let owner = intl ? getOwner(intl) : undefined;
	let toasts = owner?.lookup('service:toasts');
	if (!toasts) {
		return null;
	}
	return toasts.show({ kind: type, text: intl.t(messageKey, values) });
}
