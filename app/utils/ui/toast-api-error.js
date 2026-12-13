/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Posts an error toast for a failed API call with Gaia's correlation id as its copyable reference, so a user
 * can quote it when reporting the problem. A toast without a reference is posted when the error has none.
 *
 * @function postApiErrorToast
 * @namespace Prometheus.Utils
 * @module Ui
 * @param {import('@ember/service').default} toasts The toasts service
 * @param {import('@ember/service').default} intl
 * @param {string} messageKey
 * @param {Object} error The caught error (an adapter error carries `correlationId`)
 * @param {Object} [values] Interpolation values for the message
 * @return {Object} The toast
 */
export function postApiErrorToast(toasts, intl, messageKey, error, values = {}) {
	return toasts.show({
		kind: 'error',
		text: intl.t(messageKey, values),
		reference: error?.correlationId
	});
}
