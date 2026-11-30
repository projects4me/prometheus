/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { guidFor } from '@ember/object/internals';

/**
 * Tabs that switch panes inside a box (docs/ui/components/tabs-and-breadcrumb.md). The tab row is a
 * `tablist` with roving focus: Left/Right (and Home/End) move between the tabs and open the one reached.
 * A row wider than its box scrolls sideways inside itself and keeps the active tab in view.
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
