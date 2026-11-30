/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The layout rules of AppUi::SplitView (docs/ui/components/split-view.md, docs/ui/patterns/split-view.md), kept
 * apart from the component so they can be tested without rendering: pane widths and their limits, the keyboard
 * steps of the divider, which side panes collapse when the window is too narrow, and the stored layout's shape.
 *
 * A layout is `{ widths: { [paneKey]: px }, collapsed: [paneKey], expanded: paneKey | null }`: the widths the user
 * set (a pane without one has its default width), the side panes collapsed to strips, and the pane that has the
 * whole split view for now.
 *
 * @module utils/split-view-layout
 */

/**
 * The defaults of a side pane, in px (component page, Options).
 *
 * @property SIDE_DEFAULTS
 * @type Object
 * @final
 */
export const SIDE_DEFAULTS = Object.freeze({ width: 300, minWidth: 220, maxWidth: 480 });

/**
 * The default minimum width of the main pane, in px (pattern page, Rules).
 *
 * @property MAIN_MIN_WIDTH
 * @type Number
 * @final
 */
export const MAIN_MIN_WIDTH = 360;

/**
 * The minimum width of the main pane in a narrow window (861–1180px), in px (component page, When it goes wrong).
 *
 * @property NARROW_MAIN_MIN_WIDTH
 * @type Number
 * @final
 */
export const NARROW_MAIN_MIN_WIDTH = 480;

/**
 * The widest window that counts as narrow, in px ($p4m-bp-laptop). Side panes cap at `NARROW_SIDE_MAX_WIDTH` there.
 *
 * @property NARROW_WINDOW
 * @type Number
 * @final
 */
export const NARROW_WINDOW = 1180;

/**
 * The widest window that counts as a phone's, in px ($p4m-bp-tablet): no split view, one pane at a time.
 *
 * @property PHONE_WINDOW
 * @type Number
 * @final
 */
export const PHONE_WINDOW = 860;

/**
 * The widest a side pane gets in a narrow window, in px.
 *
 * @property NARROW_SIDE_MAX_WIDTH
 * @type Number
 * @final
 */
export const NARROW_SIDE_MAX_WIDTH = 300;

/**
 * The width of a collapsed pane's strip, in px.
 *
 * @property STRIP_WIDTH
 * @type Number
 * @final
 */
export const STRIP_WIDTH = 44;

/**
 * The width of a divider between two panes, in px.
 *
 * @property HANDLE_WIDTH
 * @type Number
 * @final
 */
export const HANDLE_WIDTH = 8;

/**
 * How far one arrow key press resizes a pane, in px.
 *
 * @property KEY_STEP
 * @type Number
 * @final
 */
export const KEY_STEP = 16;

/**
 * An empty layout: every pane at its default width, open, nothing expanded.
 *
 * @method emptyLayout
 * @return {Object}
 * @public
 */
export function emptyLayout() {
    return { widths: {}, collapsed: [], expanded: null };
}

/**
 * A layout read from storage or given by a caller, with anything malformed dropped: widths that aren't positive
 * finite numbers, collapsed entries that aren't strings, an expanded value that isn't a string.
 *
 * @method normalizeLayout
 * @param {*} value
 * @return {Object}
 * @public
 */
export function normalizeLayout(value) {
    let layout = emptyLayout();
    if (!value || typeof value !== 'object') {
        return layout;
    }
    if (value.widths && typeof value.widths === 'object') {
        for (let [key, width] of Object.entries(value.widths)) {
            if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
                layout.widths[key] = Math.round(width);
            }
        }
    }
    if (Array.isArray(value.collapsed)) {
        layout.collapsed = [...new Set(value.collapsed.filter((key) => typeof key === 'string'))];
    }
    if (typeof value.expanded === 'string') {
        layout.expanded = value.expanded;
    }
    return layout;
}

/**
 * Whether the window is narrow (at or below 1180px).
 *
 * @method isNarrowWindow
 * @param {Number} viewportWidth
 * @return {Boolean}
 * @public
 */
export function isNarrowWindow(viewportWidth) {
    return typeof viewportWidth === 'number' && viewportWidth <= NARROW_WINDOW;
}

/**
 * The limits of a side pane: its own `minWidth`/`maxWidth` (or the defaults), with the maximum capped at 300px in a
 * narrow window and never below the minimum.
 *
 * @method sideLimits
 * @param {Object} pane `{ minWidth, maxWidth }`
 * @param {Number} viewportWidth
 * @return {Object} `{ min, max }`
 * @public
 */
export function sideLimits(pane, viewportWidth) {
    let min = pane?.minWidth ?? SIDE_DEFAULTS.minWidth;
    let max = pane?.maxWidth ?? SIDE_DEFAULTS.maxWidth;
    if (isNarrowWindow(viewportWidth)) {
        max = Math.min(max, NARROW_SIDE_MAX_WIDTH);
    }
    return { min, max: Math.max(min, max) };
}

/**
 * The minimum width of the main pane: its own `minWidth` (360px by default), and at least 480px in a narrow window.
 *
 * @method mainMinWidth
 * @param {Object} pane `{ minWidth }`
 * @param {Number} viewportWidth
 * @return {Number}
 * @public
 */
export function mainMinWidth(pane, viewportWidth) {
    let min = pane?.minWidth ?? MAIN_MIN_WIDTH;
    return isNarrowWindow(viewportWidth) ? Math.max(min, NARROW_MAIN_MIN_WIDTH) : min;
}

/**
 * A number held between two limits.
 *
 * @method clamp
 * @param {Number} value
 * @param {Number} min
 * @param {Number} max
 * @return {Number}
 * @public
 */
export function clamp(value, min, max) {
    return Math.round(Math.min(Math.max(value, min), max));
}

/**
 * The width a side pane shows at: the width the user set, or the pane's default, held within its limits.
 *
 * @method sideWidth
 * @param {Object} pane `{ key, width, minWidth, maxWidth }`
 * @param {Object} layout
 * @param {Number} viewportWidth
 * @return {Number}
 * @public
 */
export function sideWidth(pane, layout, viewportWidth) {
    let { min, max } = sideLimits(pane, viewportWidth);
    let width = layout?.widths?.[pane.key] ?? pane.width ?? SIDE_DEFAULTS.width;
    return clamp(width, min, max);
}

/**
 * The width a divider key press gives a side pane, or null for a key the divider doesn't handle. Arrows resize by
 * 16px towards the arrow (a pane on the left of the main pane grows with →, one on the right grows with ←); Home
 * and End go to the minimum and the maximum. The result is not clamped; see `clamp`.
 *
 * @method keyWidth
 * @param {String} key `KeyboardEvent.key`
 * @param {Number} width the pane's current width
 * @param {String} edge `left` or `right`: where the pane sits relative to the main pane
 * @param {Object} limits `{ min, max }`
 * @return {Number|null}
 * @public
 */
export function keyWidth(key, width, edge, limits) {
    let grow = edge === 'right' ? -1 : 1;
    switch (key) {
        case 'ArrowRight':
            return width + KEY_STEP * grow;
        case 'ArrowLeft':
            return width - KEY_STEP * grow;
        case 'Home':
            return limits.min;
        case 'End':
            return limits.max;
        default:
            return null;
    }
}

/**
 * The width a dragged side pane gets: the width it had when the drag started plus the pointer's movement, towards
 * the main pane for a pane on its left and away from it for a pane on its right.
 *
 * @method dragWidth
 * @param {Number} startWidth
 * @param {Number} deltaX pointer movement since the drag started, in px
 * @param {String} edge `left` or `right`
 * @return {Number}
 * @public
 */
export function dragWidth(startWidth, deltaX, edge) {
    return startWidth + (edge === 'right' ? -deltaX : deltaX);
}

/**
 * The side panes that must collapse for now because the split view is too narrow for every open side pane at its
 * width next to the main pane at its minimum. The rightmost open side pane goes first (pattern page, Rules). The
 * result is not stored: when the window widens again the panes come back as the user left them.
 *
 * @method overflowingPanes
 * @param {Array<Object>} panes `{ key, side, width, minWidth, maxWidth }`, left to right
 * @param {Object} layout
 * @param {Number} containerWidth the split view's width, in px
 * @param {Number} viewportWidth the window's width, in px
 * @return {Array<String>} pane keys
 * @public
 */
export function overflowingPanes(panes, layout, containerWidth, viewportWidth) {
    if (!(containerWidth > 0) || layout?.expanded) {
        return [];
    }
    let main = panes.find((pane) => !pane.side);
    let open = panes.filter((pane) => pane.side && !layout.collapsed.includes(pane.key));
    let collapsedCount = panes.filter((pane) => pane.side).length - open.length;
    let needed = (main ? mainMinWidth(main, viewportWidth) : 0) + collapsedCount * STRIP_WIDTH;
    let widths = open.map((pane) => sideWidth(pane, layout, viewportWidth) + HANDLE_WIDTH);
    needed += widths.reduce((sum, width) => sum + width, 0);

    let overflowing = [];
    for (let index = open.length - 1; index >= 0 && needed > containerWidth; index--) {
        overflowing.push(open[index].key);
        needed -= widths[index] - STRIP_WIDTH;
    }
    return overflowing;
}
