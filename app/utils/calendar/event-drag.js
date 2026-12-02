/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { registerDestructor } from '@ember/destroyable';

/**
 * How far, in pixels, the pointer moves before a press becomes a drag; a shorter press stays a click.
 *
 * @property DRAG_THRESHOLD
 * @type Number
 * @final
 */
export const DRAG_THRESHOLD = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Whether an event may be dragged to another day: an issue that is not read-only and not being saved (`saving`).
 *
 * @function isMovableEvent
 * @param {Object} event a calendar event
 * @returns {Boolean}
 */
export function isMovableEvent(event) {
	return Boolean(event) && event.kind === 'issue' && !event.readOnly && !event.saving;
}

/**
 * The number of days from one calendar date to another (`YYYY-MM-DD`), negative when `to` is earlier.
 *
 * @function daysBetween
 * @param {String} from
 * @param {String} to
 * @returns {Number}
 */
export function daysBetween(from, to) {
	return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/**
 * Dragging a calendar event to another day with pointer events, shared by the Month and TimeGrid views.
 *
 * The view puts `{{on "pointerdown" this.drag.start}}` on its root, `data-calendar-event="<event id>"` on each event
 * element and `data-calendar-drop="<YYYY-MM-DD>"` on each element that stands for a day (a day cell, a day column).
 * A press on a movable event (see `isMovableEvent`) becomes a drag once the pointer moved `DRAG_THRESHOLD` pixels;
 * while it lasts `event`, `x`, `y` (for the ghost) and `dropDate` (for the highlight) are tracked. Releasing over
 * another day calls `onMove(event, days)` with the days between the day pressed and the day released on; Esc, a
 * release outside the days or a cancelled pointer drop nothing. Only the mouse and the pen drag; touch keeps scrolling.
 *
 * The click the browser fires after a drag must not open the event: the view asks `consumeClick()` first.
 *
 * @class CalendarEventDrag
 * @namespace Prometheus.Utils.Calendar
 */
export default class CalendarEventDrag {
	/**
	 * The event being dragged, once the pointer passed the threshold; null otherwise.
	 *
	 * @property event
	 * @type Object|null
	 */
	@tracked event = null;

	/**
	 * The day under the pointer while dragging, or null outside the days.
	 *
	 * @property dropDate
	 * @type String|null
	 */
	@tracked dropDate = null;

	/**
	 * The pointer's viewport position while dragging.
	 *
	 * @property x
	 * @type Number
	 */
	@tracked x = 0;

	/**
	 * @property y
	 * @type Number
	 */
	@tracked y = 0;

	/**
	 * The press waiting to become a drag: `{ event, fromDate, root, pointerId, startX, startY }`, or null.
	 *
	 * @property press
	 * @type Object|null
	 * @private
	 */
	press = null;

	/**
	 * Whether a drag just ended, so the click that follows is swallowed.
	 *
	 * @property justDragged
	 * @type Boolean
	 * @private
	 */
	justDragged = false;

	/**
	 * @constructor
	 * @param {Object} owner the component; listeners are removed when it is destroyed
	 * @param {Object} options
	 * @param {Function} options.findEvent `(id) => event` among the view's events
	 * @param {Function} options.moveHandler `() => onMove`: the current `(event, days) => void` callback, or nothing when dragging is off
	 */
	constructor(owner, { findEvent, moveHandler }) {
		this.findEvent = findEvent;
		this.moveHandler = moveHandler;
		registerDestructor(owner, () => this.stop());
	}

	/**
	 * Whether an event is being dragged.
	 *
	 * @property isDragging
	 * @type Boolean
	 */
	get isDragging() {
		return this.event !== null;
	}

	/**
	 * Starts a press on a movable event under the pointer.
	 *
	 * @method start
	 * @param {PointerEvent} domEvent
	 * @action
	 */
	@action
	start(domEvent) {
		this.justDragged = false;
		if (this.press || domEvent.button !== 0 || domEvent.pointerType === 'touch' || typeof this.moveHandler() !== 'function') {
			return;
		}
		let element = domEvent.target.closest?.('[data-calendar-event]');
		let event = element ? this.findEvent(element.dataset.calendarEvent) : null;
		if (!isMovableEvent(event)) {
			return;
		}
		let root = domEvent.currentTarget;
		let fromDate = dropDateAt(root, domEvent.clientX, domEvent.clientY);
		if (!fromDate) {
			return;
		}
		this.press = { event, fromDate, root, pointerId: domEvent.pointerId, startX: domEvent.clientX, startY: domEvent.clientY };
		document.addEventListener('pointermove', this.move);
		document.addEventListener('pointerup', this.end);
		document.addEventListener('pointercancel', this.cancel);
		document.addEventListener('keydown', this.onKeydown, true);
	}

	/**
	 * Follows the pointer: past the threshold the press becomes a drag; then the ghost and the target day follow.
	 *
	 * @method move
	 * @param {PointerEvent} domEvent
	 * @action
	 * @private
	 */
	@action
	move(domEvent) {
		let press = this.press;
		if (!press || domEvent.pointerId !== press.pointerId) {
			return;
		}
		let { clientX: x, clientY: y } = domEvent;
		if (!this.event) {
			if (Math.hypot(x - press.startX, y - press.startY) < DRAG_THRESHOLD) {
				return;
			}
			this.event = press.event;
		}
		domEvent.preventDefault();
		this.x = x;
		this.y = y;
		this.dropDate = dropDateAt(press.root, x, y);
	}

	/**
	 * Drops the event on the day under the pointer, when it is another day.
	 *
	 * @method end
	 * @param {PointerEvent} domEvent
	 * @action
	 * @private
	 */
	@action
	end(domEvent) {
		let press = this.press;
		if (!press || domEvent.pointerId !== press.pointerId) {
			return;
		}
		let dragged = this.event;
		let dropDate = dragged ? dropDateAt(press.root, domEvent.clientX, domEvent.clientY) : null;
		this.stop();
		if (!dragged) {
			return;
		}
		this.justDragged = true;
		let onMove = this.moveHandler();
		if (dropDate && dropDate !== press.fromDate && typeof onMove === 'function') {
			onMove(dragged, daysBetween(press.fromDate, dropDate));
		}
	}

	/**
	 * Drops nothing: the event stays where it was.
	 *
	 * @method cancel
	 * @action
	 */
	@action
	cancel() {
		if (this.event) {
			this.justDragged = true;
		}
		this.stop();
	}

	/**
	 * Esc cancels the drag, and nothing else gets the key.
	 *
	 * @method onKeydown
	 * @param {KeyboardEvent} domEvent
	 * @action
	 * @private
	 */
	@action
	onKeydown(domEvent) {
		if (domEvent.key === 'Escape' && this.press) {
			domEvent.preventDefault();
			domEvent.stopPropagation();
			this.cancel();
		}
	}

	/**
	 * Whether a drag just ended; the view then ignores the click. Asking clears it.
	 *
	 * @method consumeClick
	 * @returns {Boolean}
	 */
	consumeClick() {
		let dragged = this.justDragged;
		this.justDragged = false;
		return dragged;
	}

	/**
	 * Ends the press or drag and removes the document listeners.
	 *
	 * @method stop
	 * @private
	 */
	stop() {
		document.removeEventListener('pointermove', this.move);
		document.removeEventListener('pointerup', this.end);
		document.removeEventListener('pointercancel', this.cancel);
		document.removeEventListener('keydown', this.onKeydown, true);
		this.press = null;
		if (this.event !== null) {
			this.event = null;
		}
		if (this.dropDate !== null) {
			this.dropDate = null;
		}
	}
}

/**
 * The day of the `[data-calendar-drop]` element of a view under a viewport point, or null.
 */
function dropDateAt(root, x, y) {
	for (let element of root.querySelectorAll('[data-calendar-drop]')) {
		let rect = element.getBoundingClientRect();
		if (x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom) {
			return element.dataset.calendarDrop;
		}
	}
	return null;
}
