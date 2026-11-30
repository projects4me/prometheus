/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const LONG_LABEL =
	'A saved search with a very long name that cuts off with an ellipsis and shows in full in a tooltip';

/**
 * The AppUi::Dropdown demo of the Component Library. It holds the demo's controls (placement, align, a scrolling
 * box, item count) and logs open, close and item-chosen events to the entry's event log.
 *
 * @class DeveloperDemosDropdownComponent
 * @namespace Prometheus.Components.Developer.Demos
 * @extends Glimmer.Component
 */
export default class DeveloperDemosDropdownComponent extends Component {
	@tracked placement = 'left';
	@tracked align = 'auto';
	@tracked clipped = false;
	@tracked many = false;
	@tracked selected = 'recent';

	placements = ['left', 'right', 'bottom'];
	aligns = ['auto', 'start', 'end'];

	observer = null;

	/**
	 * The fixture items: plain, with icons, a selected one, a divider and a long label.
	 *
	 * @property items
	 * @type Array
	 */
	get items() {
		let items = [
			{ key: 'recent', label: 'Recent issues', icon: 'clock-o' },
			{ key: 'mine', label: 'Assigned to me', icon: 'user' },
			{ key: 'plain', label: 'Plain item' },
			{ divider: true },
			{ key: 'long', label: LONG_LABEL, long: true },
		];
		if (this.many) {
			for (let i = 1; i <= 20; i++) {
				items.push({ key: `extra-${i}`, label: `Extra item ${i}` });
			}
		}
		return items.map((item) => ({ ...item, active: item.key === this.selected }));
	}

	/**
	 * The classes of the demo box: placement, a scrolling box and many items.
	 *
	 * @property boxClass
	 * @type String
	 */
	get boxClass() {
		return [
			'dropdown-demo-box',
			`is-${this.placement}`,
			this.clipped ? 'is-clipped' : '',
		]
			.filter(Boolean)
			.join(' ');
	}

	@action
	setPlacement(placement) {
		this.placement = placement;
	}

	@action
	setAlign(align) {
		this.align = align;
	}

	@action
	setClipped(event) {
		this.clipped = event.target.checked;
	}

	@action
	setMany(event) {
		this.many = event.target.checked;
	}

	/**
	 * Watches the dropdown's content for the `is-open` class and logs open and close. The dropdown has no
	 * callbacks, so the demo observes the DOM; this also catches closes from a click outside.
	 *
	 * @method watch
	 * @param {Object} log the entry's event log
	 * @param {HTMLElement} element the demo box
	 */
	@action
	watch(log, element) {
		let content = element.querySelector('.app-ui-dropdown__menu');
		if (!content) {
			return;
		}
		if (this.observer) {
			this.observer.disconnect();
		}
		let wasOpen = content.classList.contains('is-open');
		this.observer = new MutationObserver(() => {
			let open = content.classList.contains('is-open');
			if (open !== wasOpen) {
				wasOpen = open;
				log.log(open ? 'open' : 'close');
			}
		});
		this.observer.observe(content, { attributes: true, attributeFilter: ['class'] });
	}

	/**
	 * Marks the chosen item and logs it. The menu stays open, as the dropdown itself does.
	 *
	 * @method choose
	 * @param {Object} log the entry's event log
	 * @param {Object} item the chosen item
	 */
	@action
	choose(log, item) {
		this.selected = item.key;
		log.log('item chosen', item.key);
	}

	@action
	reset() {
		this.placement = 'left';
		this.align = 'auto';
		this.clipped = false;
		this.many = false;
		this.selected = 'recent';
	}

	willDestroy() {
		super.willDestroy(...arguments);
		if (this.observer) {
			this.observer.disconnect();
		}
	}
}
