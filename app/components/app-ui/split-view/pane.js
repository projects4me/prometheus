/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { guidFor } from '@ember/object/internals';
import { htmlSafe } from '@ember/template';

/**
 * One pane of AppUi::SplitView, yielded as `split.pane` (docs/ui/components/split-view.md): its header (icon, label,
 * count, the `tools` block and the collapse, expand and restore buttons), its `body` block with its own scroll, the
 * strip it shows as when collapsed, and the divider of a side pane. The split view owns the layout; the pane only
 * renders its part of it and reports the user's actions to it.
 *
 * Arguments: `@key` (unique in the split view), `@label`, `@icon`, `@count`, `@side` (false for the main pane),
 * `@width` / `@minWidth` / `@maxWidth` (px), `@collapsible`, `@expandable`, `@hideOnPhone`, `@edge` (`left` or
 * `right` of the main pane; by default from the order of the panes), `@headless` (no header, for a pane whose layout
 * already has a head that names it; phones still show the back button).
 *
 * @class AppUiSplitViewPaneComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class AppUiSplitViewPaneComponent extends Component {

    /**
     * The id of the pane's element; the divider controls it.
     *
     * @property paneId
     * @type String
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    paneId = `${guidFor(this)}-pane`;

    /**
     * Where the pane sits when `@edge` isn't given: right of the main pane when the main pane rendered first.
     *
     * @property orderEdge
     * @type String
     * @for AppUiSplitViewPaneComponent
     * @private
     */
    orderEdge;

    constructor(owner, args) {
        super(owner, args);
        this.orderEdge = args.splitView.hasMainPane ? 'right' : 'left';
        args.splitView.registerPane(this);
    }

    willDestroy() {
        super.willDestroy(...arguments);
        this.args.splitView.unregisterPane(this);
    }

    /**
     * The split view.
     *
     * @property splitView
     * @type AppUiSplitViewComponent
     * @for AppUiSplitViewPaneComponent
     * @private
     */
    get splitView() {
        return this.args.splitView;
    }

    /**
     * @property key
     * @type String
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get key() {
        return this.args.key;
    }

    /**
     * Whether this is a side pane (`@side`, true by default); the main pane is `@side={{false}}`.
     *
     * @property side
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get side() {
        return this.args.side !== false;
    }

    /**
     * @property width
     * @type Number
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get width() {
        return this.args.width;
    }

    /**
     * @property minWidth
     * @type Number
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get minWidth() {
        return this.args.minWidth;
    }

    /**
     * @property maxWidth
     * @type Number
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get maxWidth() {
        return this.args.maxWidth;
    }

    /**
     * Whether phones never show this pane.
     *
     * @property hideOnPhone
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get hideOnPhone() {
        return this.args.hideOnPhone === true;
    }

    /**
     * Where the pane sits relative to the main pane: `left` or `right`.
     *
     * @property edge
     * @type String
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get edge() {
        return this.args.edge === 'right' || this.args.edge === 'left' ? this.args.edge : this.orderEdge;
    }

    /**
     * Whether the pane has a collapse button: side panes, unless `@collapsible={{false}}`.
     *
     * @property collapsible
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get collapsible() {
        return this.side && this.args.collapsible !== false;
    }

    /**
     * Whether the collapse button shows: collapsible, and on phones only when there is a main pane to show.
     *
     * @property canCollapse
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get canCollapse() {
        return this.collapsible && this.splitView.canCollapse;
    }

    /**
     * Whether the pane has an expand button (`@expandable`, true by default).
     *
     * @property expandable
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get expandable() {
        return this.args.expandable !== false;
    }

    /**
     * Whether the pane renders without its header (`@headless`). Only for a pane whose layout already has another
     * head, for example a split view inside the pane of an outer one: the pane then has no title, tools, expand or
     * collapse of its own. The body keeps its own scroll.
     *
     * @property headless
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get headless() {
        return this.args.headless === true;
    }

    /**
     * Whether the header renders: always, except for a headless pane, which still gets it on a phone when it has a
     * back button, so phones can switch panes.
     *
     * @property hasHead
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get hasHead() {
        return !this.headless || (this.splitView.isPhone && this.hasBack);
    }

    /**
     * @property isStrip
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get isStrip() {
        return this.splitView.isStrip(this);
    }

    /**
     * @property isExpanded
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get isExpanded() {
        return this.splitView.isExpanded(this);
    }

    /**
     * Whether phones show this pane.
     *
     * @property isPhoneActive
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get isPhoneActive() {
        return !this.hideOnPhone && this.splitView.isPhoneActive(this);
    }

    /**
     * Whether phones show a back button in this pane.
     *
     * @property hasBack
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get hasBack() {
        return this.splitView.hasPrevious(this);
    }

    /**
     * Whether the divider shows: an open side pane, and no pane expanded.
     *
     * @property hasHandle
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get hasHandle() {
        return this.side && !this.isStrip && !this.splitView.isPhone && !this.splitView.isExpandedLayout;
    }

    /**
     * The pane's current width, in px (side panes).
     *
     * @property currentWidth
     * @type Number
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get currentWidth() {
        return this.splitView.widthOf(this);
    }

    /**
     * @property limits
     * @type Object
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get limits() {
        return this.splitView.limitsOf(this);
    }

    /**
     * Whether this pane's divider is being dragged; its width shows meanwhile.
     *
     * @property isDragging
     * @type Boolean
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get isDragging() {
        return this.splitView.drag?.key === this.key;
    }

    /**
     * The width of an open side pane, as a custom property the styles read.
     *
     * @property widthStyle
     * @type SafeString
     * @for AppUiSplitViewPaneComponent
     * @public
     */
    get widthStyle() {
        if (!this.side || this.isStrip || this.isExpanded || this.splitView.isPhone) {
            return null;
        }
        return htmlSafe(`--app-ui-split-view-pane-width: ${Number(this.currentWidth) || 0}px`);
    }

    @action
    collapse() {
        this.splitView.collapse(this);
    }

    @action
    show() {
        this.splitView.show(this);
    }

    @action
    expand() {
        this.splitView.expand(this);
    }

    @action
    restore() {
        this.splitView.restore();
    }

    @action
    back() {
        this.splitView.back(this);
    }

    @action
    startDrag(event) {
        this.splitView.startDrag(this, event);
    }

    @action
    onHandleKeydown(event) {
        this.splitView.onHandleKeydown(this, event);
    }

    @action
    resetWidth() {
        this.splitView.resetWidth(this);
    }
}
