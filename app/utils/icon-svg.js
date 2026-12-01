/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PriorityIcon from 'prometheus/utils/ui/priority-icon';
import { iconGlyph, FALLBACK, VIEW_BOX, STROKE_WIDTH } from 'prometheus/utils/icon-set';

/**
 * The markup of one icon from the D3 icon set, as a string, for the places that build HTML outside a template
 * (the calendar, the editor's mention list). It draws the same element AppUi::Icon does: an `i.app-ui-icon` with
 * `data-icon` around the inline SVG.
 *
 * @method iconSvg
 * @param {String} name The bare icon name; an empty name gives an empty string
 * @return {String}
 * @public
 */
export function iconSvg(name) {
  if (!name) {
    return '';
  }
  let glyph = iconGlyph(name) ?? FALLBACK;
  let transform = glyph.transform ? ` transform="${glyph.transform}"` : '';
  let fill = glyph.fill ? `<path d="${glyph.fill}" fill="currentColor" stroke="none" />` : '';

  return (
    `<i class="app-ui-icon" data-icon="${String(name).replace(/[^\w-]/g, '')}" aria-hidden="true">` +
    `<svg class="app-ui-icon-svg" viewBox="${VIEW_BOX}" fill="none" stroke="currentColor" stroke-width="${STROKE_WIDTH}" ` +
    `stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true">` +
    `<g${transform}><path d="${glyph.d}" />${fill}</g></svg></i>`
  );
}

/**
 * The markup of the priority icon for a priority name (the same icon AppUi::PriorityIcon draws); an unknown
 * priority gives an empty string.
 *
 * @method priorityIconSvg
 * @param {String} priority
 * @return {String}
 * @public
 */
export function priorityIconSvg(priority) {
  return iconSvg(new PriorityIcon().getClass(priority));
}
