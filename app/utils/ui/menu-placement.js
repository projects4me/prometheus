/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Decide where a dropdown menu opens relative to its anchor: aligned to the anchor's left edge when the menu fits
 * to the right, otherwise to its right edge (growing left), and below the anchor when it fits, otherwise above.
 * A direction is only flipped when the flipped side has more room, so a menu that fits nowhere stays where it is.
 *
 * @method menuPlacement
 * @namespace Prometheus.Utils.Ui
 * @param {Object} anchor The anchor's `{left, right, top, bottom}` rectangle
 * @param {Object} menu The menu's `{width, height}`
 * @param {Object} viewport The `{width, height}` of the window
 * @param {Number} [margin=8] The gap to keep to the window's edge
 * @return {Object} `{ end, up }`, whether to align to the right edge and to open above
 */
export function menuPlacement(anchor, menu, viewport, margin = 8) {
  let roomRight = viewport.width - margin - anchor.left;
  let roomLeft = anchor.right - margin;
  let roomBelow = viewport.height - margin - anchor.bottom;
  let roomAbove = anchor.top - margin;

  return {
    end: menu.width > roomRight && roomLeft > roomRight,
    up: menu.height > roomBelow && roomAbove > roomBelow,
  };
}

/**
 * Where a floating menu goes in the viewport, for menus fixed to the viewport (anchored popovers): the side it
 * aligns to, whether it opens above, and its `left` and `top`.
 *
 * `align` is a preference: `start` (and `auto`) line the menu up with the anchor's left edge, `end` with its right
 * edge. The menu flips to the other edge when it does not fit on the preferred side and the other side has more
 * room, so it flips to end at the right edge of the window and to start at the left edge. It opens above when there
 * is no room below and more room above. The left edge is then clamped into the window, so a menu never makes the
 * page scroll sideways; the top is clamped the same way.
 *
 * @method menuPosition
 * @namespace Prometheus.Utils.Ui
 * @param {Object} anchor The anchor's `{left, right, top, bottom}` rectangle
 * @param {Object} menu The menu's `{width, height}`
 * @param {Object} viewport The `{width, height}` of the window
 * @param {String} [align='auto'] `auto`, `start` or `end`
 * @param {Number} [margin=8] The gap to keep to the window's edge
 * @return {Object} `{ end, up, left, top }`
 */
export function menuPosition(anchor, menu, viewport, align = 'auto', margin = 8) {
  let roomRight = viewport.width - margin - anchor.left;
  let roomLeft = anchor.right - margin;
  let roomBelow = viewport.height - margin - anchor.bottom;
  let roomAbove = anchor.top - margin;

  let end =
    align === 'end'
      ? !(menu.width > roomLeft && roomRight > roomLeft)
      : menu.width > roomRight && roomLeft > roomRight;
  let up = menu.height > roomBelow && roomAbove > roomBelow;

  let left = end ? anchor.right - menu.width : anchor.left;
  let top = up ? anchor.top - menu.height : anchor.bottom;

  return {
    end,
    up,
    left: clamp(left, margin, viewport.width - menu.width - margin),
    top: clamp(top, margin, viewport.height - menu.height - margin),
  };
}

/**
 * Keeps a value between a minimum and a maximum; the minimum wins when the range is empty.
 *
 * @method clamp
 * @private
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}
