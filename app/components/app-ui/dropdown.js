/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { menuPosition } from 'prometheus/utils/ui/menu-placement';

// A scroll within this time of opening never closes the menu (the tapped trigger being scrolled into view).
const SETTLE_MS = 300;

/**
 * The dropdown that is open now: opening another one closes it, so only one menu is open at a time.
 *
 * @property openDropdown
 * @type {AppUiDropdownComponent}
 * @private
 */
let openDropdown = null;

/**
 * A button that opens a menu of actions. The menu is an anchored popover (docs/ui/patterns/anchored-popovers.md):
 * it is fixed to the viewport and placed against the button, so a scrolling parent never clips it; it flips to the
 * other edge or above the button when there is no room, and is clamped into the window. It closes on a second click
 * of the button, a click outside, Escape (the focus goes back to the button), a scroll that takes the button out of
 * view (other scrolls place the menu again; none closes it within SETTLE_MS of opening), or opening another
 * dropdown. Arrow keys move between the items.
 *
 * @class AppUiDropdownComponent
 * @extends Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 *
 * @example
 * <AppUi::Dropdown @align="auto">
 *   <:button>
 *     Click me
 *   </:button>
 *   <:content>
 *     <a href="#">Item 1</a>
 *     <a href="#">Item 2</a>
 *   </:content>
 * </AppUi::Dropdown>
 */
export default class AppUiDropdownComponent extends Component {
	/**
	 * Controls the visibility of the dropdown.
	 * @property isOpen
	 * @type {boolean}
	 * @default false
	 * @public
	 */
	@tracked isOpen = false;

	/**
	 * True when the menu lines up with the button's end edge, measured on open.
	 * @property opensEnd
	 * @type {boolean}
	 */
	@tracked opensEnd = false;

	/**
	 * True when the menu has no room below the trigger and opens upward.
	 * @property opensUp
	 * @type {boolean}
	 */
	@tracked opensUp = false;

	trigger = null;
	openedAt = 0;
	menu = null;

	/**
	 * Toggles the dropdown's visibility.
	 *
	 * @method toggleDropdown
	 * @public
	 * @action
	 */
	@action
	toggleDropdown(event) {
		if (this.isOpen) {
			this.closeDropdown();
		} else {
			this.open(event.currentTarget);
		}
	}

	/**
	 * Opens the menu. The menu is measured before it is shown, so it never appears in the wrong place:
	 * it is displayed for the measurement only, in the same frame.
	 *
	 * @method open
	 * @param {HTMLElement} trigger the button that was clicked
	 */
	open(trigger) {
		if (openDropdown && openDropdown !== this) {
			openDropdown.closeDropdown();
		}
		openDropdown = this;
		this.trigger = trigger;
		this.openedAt = performance.now();
		this.menu = trigger.nextElementSibling;
		this.menu.classList.add('is-open');
		this.isOpen = true;
		this.measure();
		window.addEventListener('resize', this.measure);
		document.addEventListener('scroll', this.onScroll, true);
		document.addEventListener('keydown', this.onKeydown);
	}

	/**
	 * Closes the dropdown.
	 *
	 * @method closeDropdown
	 * @public
	 * @action
	 */
	@action
	closeDropdown() {
		this.isOpen = false;
		this.stopListening();
	}

	/**
	 * Removes the window and document listeners and forgets this dropdown as the open one.
	 *
	 * @method stopListening
	 * @private
	 */
	stopListening() {
		if (openDropdown === this) {
			openDropdown = null;
		}
		window.removeEventListener('resize', this.measure);
		document.removeEventListener('scroll', this.onScroll, true);
		document.removeEventListener('keydown', this.onKeydown);
	}

	/**
	 * Escape closes and returns the focus to the trigger; the arrow keys move the focus between the items.
	 *
	 * @method onKeydown
	 * @param {KeyboardEvent} event
	 * @private
	 */
	onKeydown = (event) => {
		if (!this.isOpen) {
			return;
		}
		if (event.key === 'Escape') {
			this.closeDropdown();
			this.trigger?.focus();
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			this.moveFocus(event.key === 'ArrowDown' ? 1 : -1);
			event.preventDefault();
		}
	};

	/**
	 * Moves the focus to the next or previous item of the menu, wrapping around; from the trigger it goes to the
	 * first (or last) item.
	 *
	 * @method moveFocus
	 * @param {Number} step 1 for the next item, -1 for the previous one
	 * @private
	 */
	moveFocus(step) {
		let items = [...this.menu.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')];
		if (!items.length) {
			return;
		}
		let index = items.indexOf(document.activeElement);
		let next = index === -1 ? (step > 0 ? 0 : items.length - 1) : (index + step + items.length) % items.length;
		items[next].focus({ preventScroll: true });
	}

	/**
	 * Scrolling outside the menu keeps the menu against its trigger: it is placed again. It closes only once the
	 * trigger has left the viewport. Scrolls right after opening (a phone scrolling the tapped trigger into view,
	 * momentum) never close it.
	 *
	 * @method onScroll
	 * @param {Event} event
	 * @private
	 */
	onScroll = (event) => {
		if (this.menu && event.target instanceof Node && this.menu.contains(event.target)) {
			return;
		}
		if (!this.isOpen) {
			return;
		}
		if (performance.now() - this.openedAt >= SETTLE_MS && !this.triggerInView()) {
			this.closeDropdown();
			return;
		}
		this.measure();
	};

	/**
	 * Whether any part of the trigger is inside the viewport.
	 *
	 * @method triggerInView
	 * @return {boolean}
	 * @private
	 */
	triggerInView() {
		let box = this.trigger.getBoundingClientRect();
		return box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
	}

	/**
	 * Places the menu against the trigger in the viewport (see `menuPosition`): the preferred edge from @align,
	 * flipped at the window's edges, and clamped into the window.
	 *
	 * A fixed menu is placed relative to its containing block, which is the viewport unless an ancestor has a
	 * transform (then it is that ancestor, moved and scaled). The menu is put at 0,0 first to measure where that
	 * origin is and how it is scaled, so the menu lands against the trigger in both cases.
	 *
	 * @method measure
	 */
	measure = () => {
		if (this.isDestroying || this.isDestroyed || !this.isOpen) {
			return;
		}
		let menu = this.menu;
		menu.style.left = '0px';
		menu.style.top = '0px';
		let origin = menu.getBoundingClientRect();
		let scaleX = menu.offsetWidth ? origin.width / menu.offsetWidth : 1;
		let scaleY = menu.offsetHeight ? origin.height / menu.offsetHeight : 1;
		let position = menuPosition(
			this.trigger.getBoundingClientRect(),
			{ width: origin.width, height: origin.height },
			{ width: window.innerWidth, height: window.innerHeight },
			this.args.align || 'auto',
		);

		this.opensEnd = position.end;
		this.opensUp = position.up;
		menu.style.left = `${(position.left - origin.left) / (scaleX || 1)}px`;
		menu.style.top = `${(position.top - origin.top) / (scaleY || 1)}px`;
	};

	willDestroy() {
		super.willDestroy(...arguments);
		this.stopListening();
	}
}
