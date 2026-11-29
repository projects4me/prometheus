/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The translations of the delete questions carry <strong> markup for Messenger; a toast shows text only.
 *
 * @function plainText
 * @private
 * @param {*} value
 * @return {string}
 */
function plainText(value) {
	return String(value ?? '').replace(/<[^>]*>/g, '');
}

/**
 * Asks for a confirmation in a toast: the toast has one button, and closing it cancels. `onConfirm` receives
 * the toast so it can show the progress and the result in place with `toast.update()`.
 *
 * @function confirmToast
 * @namespace Prometheus.Utils
 * @module Ui
 * @param {Object} toasts The toasts service
 * @param {Object} options
 * @param {string} options.text The question, shown as text
 * @param {string} options.actionLabel The confirm button, already translated
 * @param {Function} options.onConfirm Called with the toast when the button is clicked
 * @return {Object|null} The toast
 */
export function confirmToast(toasts, { text, actionLabel, onConfirm }) {
	let toast = toasts.show({
		kind: 'info',
		text: plainText(text),
		actionLabel: plainText(actionLabel),
		onAction: () => onConfirm(toast)
	});
	return toast;
}
