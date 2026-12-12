/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { service } from '@ember/service';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { modifier } from 'ember-modifier';
import AppComponent from '../app';
import { isActiveRoute } from 'prometheus/utils/navigation/active-route';

/**
 * The route of the Issues tab
 *
 * @property ISSUES_ROUTE
 * @type String
 * @final
 */
export const ISSUES_ROUTE = 'app.project.issue';

/**
 * The route of the Board tab (the Task Board)
 *
 * @property BOARD_ROUTE
 * @type String
 * @final
 */
export const BOARD_ROUTE = 'app.project.board';

/**
 * The shell's tab bar fixed to the bottom of the screen on phones (600px and below): Issues, Board, New, Search and
 * Alerts, the actions that are hard to reach in the header there. It hides while a page shows its own bottom action
 * bar (services/bottom-action-bar.js). Without a project, Issues and Board are disabled. Only one of its overlays (the
 * New menu, the search modal, the notifications panel, and the sidebar drawer) is open at a time.
 *
 * @class AppLayoutsPhoneTabBarComponent
 * @namespace Prometheus.Components
 * @extends Prometheus.Components.App
 */
export default class AppLayoutsPhoneTabBarComponent extends AppComponent {
    /**
     * @property viewport
     * @type ViewportService
     * @private
     */
    @service viewport;

    /**
     * @property bottomActionBar
     * @type BottomActionBarService
     * @private
     */
    @service bottomActionBar;

    /**
     * The notifications panel's open state, toggled by the Alerts tab
     *
     * @property panel
     * @type NotificationsPanelService
     * @private
     */
    @service('notifications-panel') panel;

    /**
     * Unread state and the bell ring for the Alerts tab
     *
     * @property notifications
     * @type Service
     * @private
     */
    @service notifications;

    /**
     * The sidebar drawer, closed when a tab opens an overlay
     *
     * @property sidebar
     * @type SidebarService
     * @private
     */
    @service sidebar;

    /**
     * Whether the search modal is open
     *
     * @property isSearchOpen
     * @type Boolean
     * @public
     */
    @tracked isSearchOpen = false;

    /**
     * The Alerts tab, focused again when Esc closes the panel
     *
     * @property alertsTab
     * @type HTMLElement|null
     * @private
     */
    alertsTab = null;

    constructor() {
        super(...arguments);
        document.addEventListener('keydown', this.onKeydown);
    }

    /**
     * Whether the bar is on screen: phones only, and not while a page shows its own bottom action bar
     *
     * @property isShown
     * @type Boolean
     * @public
     */
    get isShown() {
        return this.viewport.isSmallPhone && !this.bottomActionBar.isShown;
    }

    /**
     * The current project's short code; Issues and Board are disabled without it
     *
     * @property shortCode
     * @type String|undefined
     * @public
     */
    get shortCode() {
        return this.trackedProject.shortCode;
    }

    /**
     * @property isIssuesActive
     * @type Boolean
     * @public
     */
    get isIssuesActive() {
        return isActiveRoute(ISSUES_ROUTE, this.router.currentRouteName);
    }

    /**
     * @property isBoardActive
     * @type Boolean
     * @public
     */
    get isBoardActive() {
        return isActiveRoute(BOARD_ROUTE, this.router.currentRouteName);
    }

    /**
     * Close the panel and the drawer before a tab opens another overlay (the New menu closes itself on any click
     * outside it)
     *
     * @method closeOthers
     * @private
     */
    closeOthers() {
        this.panel.close();
        this.sidebar.close();
    }

    /**
     * The New tab was clicked: its menu opens, so the panel and the drawer close
     *
     * @method onNew
     * @public
     */
    @action
    onNew() {
        this.closeOthers();
    }

    /**
     * Open the search modal
     *
     * @method openSearch
     * @public
     */
    @action
    openSearch() {
        this.closeOthers();
        this.isSearchOpen = true;
    }

    /**
     * Close the search modal (Esc, its close buttons, or a chosen result)
     *
     * @method closeSearch
     * @public
     */
    @action
    closeSearch() {
        this.isSearchOpen = false;
    }

    /**
     * On the bar's element: when the bar leaves the screen (a page's own action bar, a wider screen), forget the open
     * search, so the modal doesn't pop up again on its own when the bar comes back. Deferred, because the template read
     * the flag in this render.
     *
     * @property forgetSearchOnHide
     * @type FunctionBasedModifier
     * @public
     */
    forgetSearchOnHide = modifier(() => () => {
        queueMicrotask(() => {
            if (!this.isDestroying && !this.isDestroyed) {
                this.isSearchOpen = false;
            }
        });
    });

    /**
     * Open or close the notifications panel
     *
     * @method toggleAlerts
     * @public
     */
    @action
    toggleAlerts() {
        if (!this.panel.isOpen) {
            this.sidebar.close();
        }
        this.panel.toggle();
    }

    /**
     * @method setAlertsTab
     * @param {HTMLElement} element
     * @public
     */
    @action
    setAlertsTab(element) {
        this.alertsTab = element;
    }

    /**
     * Esc closes the notifications panel and, while the bar is shown, puts the focus back on the Alerts tab. It also
     * works while the bar is hidden, so a panel left open on a page with its own action bar can still be closed.
     *
     * @method onKeydown
     * @param {KeyboardEvent} event
     * @private
     */
    onKeydown = (event) => {
        if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented || !this.panel.isOpen) {
            return;
        }
        this.panel.close();
        if (this.isShown) {
            this.alertsTab?.focus();
        }
    };

    willDestroy() {
        super.willDestroy(...arguments);
        document.removeEventListener('keydown', this.onKeydown);
    }
}
