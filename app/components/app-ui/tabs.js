/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { guidFor } from '@ember/object/internals';

/**
 * Tabs that switch panes inside a box (docs/ui/components/tabs-and-breadcrumb.md). The tab row is a
 * `tablist` with roving focus: Left/Right (and Home/End) move between the tabs and open the one reached.
 * A row wider than its box scrolls sideways inside itself (mouse wheel, or the previous and next buttons shown while there is
 * more to see) and keeps the active tab in view.
 *
 * @class AppUiTabsComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class AppUiTabsComponent extends Component {
    /**
     * Prefix of the tab and pane ids, so tabs and panes of one instance point at each other
     *
     * @property idPrefix
     * @type String
     */
    idPrefix = `app-ui-tabs-${guidFor(this)}`;

    /**
     * Whether the row has tabs hidden before its visible part
     *
     * @property canScrollStart
     * @type Boolean
     */
    @tracked canScrollStart = false;

    /**
     * Whether the row has tabs hidden after its visible part
     *
     * @property canScrollEnd
     * @type Boolean
     */
    @tracked canScrollEnd = false;

    /**
     * Whether the row is wider than its box, which is when the scroll buttons are shown (disabled at the ends)
     *
     * @property overflows
     * @type Boolean
     */
    @tracked overflows = false;

    list = null;

    /**
     * Stores where the row can still scroll to, as reported by the track-tab-overflow modifier
     *
     * @method setOverflow
     * @param {Object} state `list`, `overflows`, `canScrollStart` and `canScrollEnd`
     */
    @action
    setOverflow({ list, overflows, canScrollStart, canScrollEnd }) {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.list = list;
        this.overflows = overflows;
        this.canScrollStart = canScrollStart;
        this.canScrollEnd = canScrollEnd;
    }

    /**
     * Scrolls the row by about its width toward the end (1) or the start (-1)
     *
     * @method scroll
     * @param {Number} direction
     */
    @action
    scroll(direction) {
        const atLimit = direction < 0 ? !this.canScrollStart : !this.canScrollEnd;
        if (atLimit || !this.list) {
            return;
        }
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        this.list.scrollBy({ left: direction * this.list.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    /**
     * Moves between the tabs with the arrow, Home and End keys and opens the tab reached
     *
     * @method onKeydown
     * @param {KeyboardEvent} event
     */
    @action
    onKeydown(event) {
        const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (!keys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
        }
        const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
        const current = tabs.indexOf(event.target.closest('[role="tab"]'));
        if (current === -1) {
            return;
        }
        let next = current;
        if (event.key === 'ArrowRight') {
            next = (current + 1) % tabs.length;
        } else if (event.key === 'ArrowLeft') {
            next = (current - 1 + tabs.length) % tabs.length;
        } else if (event.key === 'Home') {
            next = 0;
        } else {
            next = tabs.length - 1;
        }
        event.preventDefault();
        tabs[next].focus();
        tabs[next].click();
    }
}
