/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The tint a calendar event is drawn in: the status token suffix of an issue's status, `milestone` for a
 * milestone, `neutral` for any other status. The calendar views turn it into a `--<tint>` modifier class.
 *
 * @module Utils.Calendar
 */

/**
 * The statuses with a tint of their own (the status tokens); any other status gets the neutral tint.
 *
 * @property STATUS_TINTS
 * @type Object
 * @final
 * @private
 */
const STATUS_TINTS = Object.freeze({
	new: 'new',
	pending: 'pending',
	in_progress: 'in-progress',
	feedback: 'feedback',
	in_review: 'in-review',
	done: 'done',
	complete: 'done',
	closed: 'closed',
	deferred: 'deferred'
});

/**
 * The tint of an event of `utils/calendar/events.js`.
 *
 * @function eventTint
 * @param {Object} event
 * @returns {String}
 */
export function eventTint(event) {
	if (event?.kind === 'milestone') {
		return 'milestone';
	}
	return STATUS_TINTS[event?.status] ?? 'neutral';
}
