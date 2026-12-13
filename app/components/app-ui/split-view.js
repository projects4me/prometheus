/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import {
    clamp,
    dragWidth,
    keyWidth,
    mainMinWidth,
    normalizeLayout,
    overflowingPanes,
    PHONE_WINDOW,
    sideLimits,
    sideWidth
} from 'prometheus/utils/split-view-layout';

/**
 * Side-by-side panes where the user decides which pane gets the space (docs/ui/components/split-view.md,
 * docs/ui/patterns/split-view.md): a main pane and side panes that collapse to a strip, resize by dragging or with
 * the keyboard on the divider, and any pane can take the whole split view until Restore or Esc. The layout is kept
 * per user and per page in the browser (`split-view-preference` service). On phones (≤860px) one pane shows at a
 * time with a back button.
 *
 * This component owns the layout and its changes; each `pane` (AppUi::SplitView::Pane) renders itself from it.
 * The layout rules themselves are in `utils/split-view-layout`.
 *
 * Usage:
 * ```hbs
 * <AppUi::SplitView @storageKey="threads" as |split|>
 *   <split.pane @key="list" @label={{t "…"}} @icon="comments-o" @count={{this.unread}}>
 *     <:tools>…</:tools>
 *     <:body>…</:body>
 *   </split.pane>
 *   <split.pane @key="thread" @label={{t "…"}} @side={{false}}>
 *     <:body>…</:body>
 *   </split.pane>
 * </AppUi::SplitView>
 * ```
 *
 * @class AppUiSplitViewComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class AppUiSplitViewComponent extends Component {

    /**
     * Keeps the layout in the browser.
     *
     * @property splitViewPreference
     * @type Ember.Service
     * @for AppUiSplitViewComponent
     * @private
     */
    @service splitViewPreference;

    /**
     * Gives the route name, the default storage key.
     *
     * @property router
     * @type Ember.Service
     * @for AppUiSplitViewComponent
     * @private
     */
    @service router;

    /**
     * The user's layout: `{ widths, collapsed, expanded }`.
     *
     * @property layout
     * @type Object
     * @for AppUiSplitViewComponent
     * @public
     */
    @tracked layout;

    /**
     * The side panes collapsed for now because the split view is too narrow for them; not kept.
     *
     * @property overflowing
     * @type Array<String>
     * @for AppUiSplitViewComponent
     * @public
     */
    @tracked overflowing = [];

    /**
     * The pane being dragged and its live width (`{ key, width }`), or null.
     *
     * @property drag
     * @type Object
     * @for AppUiSplitViewComponent
     * @public
     */
    @tracked drag = null;

    /**
     * The window width the limits were last worked out for, in px.
     *
     * @property viewportWidth
     * @type Number
     * @for AppUiSplitViewComponent
     * @public
     */
    @tracked viewportWidth = typeof window === 'undefined' ? Infinity : window.innerWidth;

    /**
     * The pane shown on phones when `@phonePane` isn't given (set by the back button and `showPane`); null for the
     * main pane.
     *
     * @property phoneChoice
     * @type String
     * @for AppUiSplitViewComponent
     * @public
     */
    @tracked phoneChoice = null;

    /**
     * The panes, in the order they rendered (left to right), by key. Not tracked: panes register while they render.
     *
     * @property panes
     * @type Map
     * @for AppUiSplitViewComponent
     * @private
     */
    panes = new Map();

    /**
     * Bumped after render whenever a pane registers or leaves, so the getters that read `panes` update.
     *
     * @property paneVersion
     * @type Number
     * @for AppUiSplitViewComponent
     * @private
     */
    @tracked paneVersion = 0;

    /**
     * Ends the active drag without keeping its width, or null when no drag is active.
     *
     * @property cancelActiveDrag
     * @type Function
     * @for AppUiSplitViewComponent
     * @private
     */
    cancelActiveDrag = null;

    /**
     * Whether a re-render for pane changes is already queued.
     *
     * @property paneBumpPending
     * @type Boolean
     * @for AppUiSplitViewComponent
     * @private
     */
    paneBumpPending = false;

    /**
     * The split view's element.
     *
     * @property element
     * @type HTMLElement
     * @for AppUiSplitViewComponent
     * @private
     */
    element = null;

    /**
     * The split view's last measured width, in px, or null before the first measure.
     *
     * @property lastWidth
     * @type Number
     * @for AppUiSplitViewComponent
     * @private
     */
    lastWidth = null;

    /**
     * The storage key the layout is kept under: `@storageKey` or the route name.
     *
     * @property storageKey
     * @type String
     * @for AppUiSplitViewComponent
     * @private
     */
    storageKey;

    constructor(owner, args) {
        super(owner, args);
        this.storageKey = args.storageKey ?? this.router.currentRouteName ?? 'split-view';
        this.layout = this.splitViewPreference.read(this.storageKey);
    }

    willDestroy() {
        super.willDestroy(...arguments);
        this.cancelDrag();
    }

    /**
     * The registered panes, in order; reading it tracks pane changes.
     *
     * @property paneList
     * @type Array
     * @for AppUiSplitViewComponent
     * @private
     */
    get paneList() {
        // Consumes the version so getters built on the list re-run once panes (un)register.
        return this.paneVersion >= 0 ? [...this.panes.values()] : [];
    }

    /**
     * Asks for one re-render after this render, once the panes have (un)registered.
     *
     * @method panesChanged
     * @private
     */
    panesChanged() {
        if (this.paneBumpPending) {
            return;
        }
        this.paneBumpPending = true;
        // After the current render: changing tracked state while panes render would backtrack.
        Promise.resolve().then(() => {
            this.paneBumpPending = false;
            this.bumpPaneVersion();
        });
    }

    /**
     * Re-renders whatever reads the panes.
     *
     * @method bumpPaneVersion
     * @private
     */
    bumpPaneVersion() {
        if (!this.isDestroying && !this.isDestroyed) {
            this.paneVersion++;
            this.updateOverflowing();
        }
    }

    /**
     * Ends an active drag without keeping its width (its divider is going away, or the layout changed under it).
     *
     * @method cancelDrag
     * @private
     */
    cancelDrag() {
        this.cancelActiveDrag?.();
    }

    /**
     * Adds a pane; called by the pane as it renders.
     *
     * @method registerPane
     * @param {Object} pane the pane component
     * @public
     */
    registerPane(pane) {
        this.panes.set(pane.key, pane);
        this.panesChanged();
    }

    /**
     * Removes a pane; called by the pane when it is torn down.
     *
     * @method unregisterPane
     * @param {Object} pane the pane component
     * @public
     */
    unregisterPane(pane) {
        if (this.panes.get(pane.key) === pane) {
            this.panes.delete(pane.key);
            if (this.drag?.key === pane.key) {
                this.cancelDrag();
            }
            this.panesChanged();
        }
    }

    /**
     * Whether a main pane rendered already; a side pane after it sits on its right.
     *
     * @property hasMainPane
     * @type Boolean
     * @for AppUiSplitViewComponent
     * @public
     */
    get hasMainPane() {
        return this.paneList.some((pane) => !pane.side);
    }

    /**
     * Whether the window is a phone's (≤860px): one pane shows at a time, with no strips, dividers or expanding.
     *
     * @property isPhone
     * @type Boolean
     * @for AppUiSplitViewComponent
     * @public
     */
    get isPhone() {
        return this.viewportWidth <= PHONE_WINDOW;
    }

    /**
     * Whether a pane has the whole split view.
     *
     * @property isExpandedLayout
     * @type Boolean
     * @for AppUiSplitViewComponent
     * @public
     */
    get isExpandedLayout() {
        return this.expandedKey !== null;
    }

    /**
     * The key of the expanded pane, when it is rendered and the window isn't a phone's; otherwise null. A headless
     * pane is never expanded: it has no Restore button, so a layout saved before the pane became headless is ignored.
     *
     * @property expandedKey
     * @type String
     * @for AppUiSplitViewComponent
     * @private
     */
    get expandedKey() {
        let key = this.layout.expanded;
        return !this.isPhone && key && this.paneList.some((pane) => pane.key === key && !pane.headless) ? key : null;
    }

    /**
     * Whether a pane shows as a strip: every pane but the expanded one while one is expanded, otherwise a side pane
     * the user collapsed or the window is too narrow for.
     *
     * @method isStrip
     * @param {Object} pane
     * @return {Boolean}
     * @public
     */
    isStrip(pane) {
        if (this.isPhone) {
            return false;
        }
        if (this.expandedKey) {
            return this.expandedKey !== pane.key;
        }
        return pane.side && (this.layout.collapsed.includes(pane.key) || this.overflowing.includes(pane.key));
    }

    /**
     * Whether a pane has the whole split view.
     *
     * @method isExpanded
     * @param {Object} pane
     * @return {Boolean}
     * @public
     */
    isExpanded(pane) {
        return this.expandedKey === pane.key;
    }

    /**
     * The limits of a side pane in this window.
     *
     * @method limitsOf
     * @param {Object} pane
     * @return {Object} `{ min, max }`
     * @public
     */
    limitsOf(pane) {
        return sideLimits(pane, this.viewportWidth);
    }

    /**
     * The width a side pane shows at, live while it is dragged.
     *
     * @method widthOf
     * @param {Object} pane
     * @return {Number}
     * @public
     */
    widthOf(pane) {
        if (this.drag?.key === pane.key) {
            return this.drag.width;
        }
        return sideWidth(pane, this.layout, this.viewportWidth);
    }

    /**
     * The key of the pane phones show: `@phonePane`, or the one the back button chose, or null for the main pane.
     *
     * @property phonePane
     * @type String
     * @for AppUiSplitViewComponent
     * @public
     */
    get phonePane() {
        return this.args.phonePane !== undefined ? this.args.phonePane : this.phoneChoice;
    }

    /**
     * Whether phones show this pane.
     *
     * @method isPhoneActive
     * @param {Object} pane
     * @return {Boolean}
     * @public
     */
    isPhoneActive(pane) {
        let phonePane = this.phonePane;
        if (phonePane && this.paneList.some((candidate) => candidate.key === phonePane)) {
            return phonePane === pane.key;
        }
        let fallback = this.paneList.find((candidate) => !candidate.side) ?? this.paneList.find((candidate) => !candidate.hideOnPhone);
        return fallback ? fallback === pane : !pane.side;
    }

    /**
     * Whether a pane comes after another one, so phones show a back button in it.
     *
     * @method hasPrevious
     * @param {Object} pane
     * @return {Boolean}
     * @public
     */
    hasPrevious(pane) {
        return this.previousKey(pane) !== null;
    }

    /**
     * The key of the pane before this one that phones can show, or null.
     *
     * @method previousKey
     * @param {Object} pane
     * @return {String|null}
     * @private
     */
    previousKey(pane) {
        let previous = null;
        for (let candidate of this.paneList) {
            let key = candidate.key;
            if (candidate === pane) {
                return previous;
            }
            if (!candidate.hideOnPhone) {
                previous = key;
            }
        }
        return null;
    }

    /**
     * Saves the split view's element; the drag limits measure the main pane in it.
     *
     * @method setElement
     * @param {HTMLElement} element
     * @public
     */
    @action
    setElement(element) {
        this.element = element;
    }

    /**
     * Collapses, for now, the side panes this width can't hold next to the main pane (rightmost first).
     *
     * @method onWidth
     * @param {Number} width the split view's width, in px
     * @public
     */
    @action
    onWidth(width) {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.viewportWidth = window.innerWidth;
        this.lastWidth = width;
        this.updateOverflowing();
    }

    /**
     * Recomputes the side panes collapsed for now, from the last measured width.
     *
     * @method updateOverflowing
     * @private
     */
    updateOverflowing() {
        if (this.lastWidth === null) {
            return;
        }
        let overflowing = overflowingPanes([...this.panes.values()], this.layout, this.lastWidth, this.viewportWidth);
        if (overflowing.join() !== this.overflowing.join()) {
            this.overflowing = overflowing;
        }
        if (this.drag && (this.isPhone || overflowing.includes(this.drag.key))) {
            this.cancelDrag();
        }
    }

    /**
     * Collapses a side pane to its strip.
     *
     * @method collapse
     * @param {Object} pane
     * @public
     */
    @action
    collapse(pane) {
        if (!pane.side) {
            return;
        }
        if (this.isPhone) {
            this.showMain();
            return;
        }
        this.commit({ ...this.layout, collapsed: [...this.layout.collapsed.filter((key) => key !== pane.key), pane.key] });
    }

    /**
     * The key of the main pane, or null when there is none.
     *
     * @property mainKey
     * @type String
     * @for AppUiSplitViewComponent
     * @public
     */
    get mainKey() {
        return this.paneList.find((pane) => !pane.side)?.key ?? null;
    }

    /**
     * Whether a pane's collapse button shows: on desktop always, on phones only when there is a
     * main pane to switch to.
     *
     * @property canCollapse
     * @type Boolean
     * @return {Boolean}
     * @public
     */
    get canCollapse() {
        return !this.isPhone || this.mainKey !== null;
    }

    /**
     * Phones: shows the main pane, the opposite of the back button. It is never written to the kept layout, so the
     * pane doesn't come back collapsed on desktop. `@onPhoneShow(key)` when given (routes that drive `@phonePane`).
     *
     * @method showMain
     * @private
     */
    showMain() {
        let key = this.mainKey;
        if (key === null) {
            return;
        }
        if (typeof this.args.onPhoneShow === 'function') {
            this.args.onPhoneShow(key);
            return;
        }
        this.phoneChoice = key;
    }

    /**
     * Brings a pane back from its strip: ends an expanded layout, and opens the pane if it was collapsed.
     *
     * @method show
     * @param {Object} pane
     * @public
     */
    @action
    show(pane) {
        this.overflowing = this.overflowing.filter((key) => key !== pane.key);
        this.commit({ ...this.layout, expanded: null, collapsed: this.layout.collapsed.filter((key) => key !== pane.key) });
    }

    /**
     * Gives a pane the whole split view; the others show as strips until `restore`.
     *
     * @method expand
     * @param {Object} pane
     * @public
     */
    @action
    expand(pane) {
        this.commit({ ...this.layout, expanded: pane.key });
    }

    /**
     * Ends an expanded layout: the panes come back as they were.
     *
     * @method restore
     * @public
     */
    @action
    restore() {
        if (this.layout.expanded) {
            this.commit({ ...this.layout, expanded: null });
        }
    }

    /**
     * Esc in the split view restores an expanded layout.
     *
     * @method onKeydown
     * @param {KeyboardEvent} event
     * @public
     */
    @action
    onKeydown(event) {
        if (event.key === 'Escape' && this.layout.expanded && !event.defaultPrevented && !event.isComposing) {
            event.preventDefault();
            this.restore();
        }
    }

    /**
     * Gives a side pane its default width again (double-click on the divider).
     *
     * @method resetWidth
     * @param {Object} pane
     * @public
     */
    @action
    resetWidth(pane) {
        let widths = { ...this.layout.widths };
        delete widths[pane.key];
        this.commit({ ...this.layout, widths });
    }

    /**
     * The divider's keys: arrows resize by 16px, Home/End go to the minimum/maximum, Enter collapses the pane.
     *
     * @method onHandleKeydown
     * @param {Object} pane
     * @param {KeyboardEvent} event
     * @public
     */
    @action
    onHandleKeydown(pane, event) {
        if (event.altKey || event.ctrlKey || event.metaKey) {
            return;
        }
        if (event.key === 'Enter') {
            event.preventDefault();
            this.collapse(pane);
            return;
        }
        let width = this.widthOf(pane);
        let limits = this.dragLimits(pane, width);
        let next = keyWidth(event.key, width, pane.edge, limits);
        if (next === null) {
            return;
        }
        event.preventDefault();
        this.setWidth(pane, clamp(next, limits.min, limits.max));
    }

    /**
     * Starts dragging a divider; the pane follows the pointer until it is released.
     *
     * @method startDrag
     * @param {Object} pane
     * @param {PointerEvent} event
     * @public
     */
    @action
    startDrag(pane, event) {
        if ((event.button !== undefined && event.button !== 0) || this.drag) {
            return;
        }
        event.preventDefault();
        let handle = event.currentTarget;
        let startX = event.clientX;
        let startWidth = this.widthOf(pane);
        let limits = this.dragLimits(pane, startWidth);
        try {
            handle.setPointerCapture?.(event.pointerId);
        } catch {
            // Without capture the drag still follows moves over the handle.
        }
        this.drag = { key: pane.key, width: startWidth };

        let move = (moveEvent) => {
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            this.drag = { key: pane.key, width: clamp(dragWidth(startWidth, moveEvent.clientX - startX, pane.edge), limits.min, limits.max) };
        };
        let detach = () => {
            handle.removeEventListener('pointermove', move);
            handle.removeEventListener('pointerup', end);
            handle.removeEventListener('pointercancel', end);
            handle.removeEventListener('lostpointercapture', end);
            if (this.cancelActiveDrag === cancel) {
                this.cancelActiveDrag = null;
            }
        };
        let cancel = () => {
            detach();
            if (!this.isDestroying && !this.isDestroyed) {
                this.drag = null;
            }
        };
        let end = () => {
            detach();
            if (this.isDestroying || this.isDestroyed || !this.drag) {
                return;
            }
            let width = this.drag.width;
            this.drag = null;
            if (width !== startWidth) {
                this.setWidth(pane, width);
            }
        };
        this.cancelActiveDrag = cancel;
        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', end);
        handle.addEventListener('pointercancel', end);
        handle.addEventListener('lostpointercapture', end);
    }

    /**
     * Shows a pane on phones (for example the detail pane once a list item is chosen) when `@phonePane` isn't given.
     *
     * @method showPane
     * @param {String} key
     * @public
     */
    @action
    showPane(key) {
        this.phoneChoice = key;
    }

    /**
     * The phone back button: `@onPhoneBack(key)` when given, otherwise the pane before this one shows.
     *
     * @method back
     * @param {Object} pane
     * @public
     */
    @action
    back(pane) {
        if (typeof this.args.onPhoneBack === 'function') {
            this.args.onPhoneBack(pane.key);
            return;
        }
        this.phoneChoice = this.previousKey(pane);
    }

    /**
     * A side pane's limits while it is resized: its own, and never so wide that the main pane drops below its
     * minimum. A pane never shrinks because the main pane is already too narrow: it just can't grow.
     *
     * @method dragLimits
     * @param {Object} pane
     * @param {Number} width the pane's current width
     * @return {Object} `{ min, max }`
     * @private
     */
    dragLimits(pane, width) {
        let { min, max } = this.limitsOf(pane);
        let main = [...this.panes.values()].find((candidate) => !candidate.side);
        let mainElement = main ? this.element?.querySelector(`#${CSS.escape(main.paneId)}`) : null;
        if (mainElement) {
            let slack = mainElement.offsetWidth - mainMinWidth(main, this.viewportWidth);
            max = Math.min(max, Math.max(width + Math.max(slack, 0), min));
        }
        return { min, max: Math.max(min, max) };
    }

    /**
     * Keeps a side pane's new width.
     *
     * @method setWidth
     * @param {Object} pane
     * @param {Number} width
     * @private
     */
    setWidth(pane, width) {
        this.commit({ ...this.layout, widths: { ...this.layout.widths, [pane.key]: width } });
    }

    /**
     * Applies a layout the user chose, keeps it in the browser and reports it (`@onLayoutChange`).
     *
     * @method commit
     * @param {Object} layout
     * @private
     */
    commit(layout) {
        let next = normalizeLayout(layout);
        this.cancelDrag();
        this.layout = next;
        this.updateOverflowing();
        this.splitViewPreference.write(this.storageKey, next);
        this.args.onLayoutChange?.(next);
    }
}
