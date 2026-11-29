/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { warn } from '@ember/debug';
import {
  FALLBACK,
  STROKE_WIDTH,
  VIEW_BOX,
  iconGlyph,
} from 'prometheus/utils/icon-set';

/**
 * The Font Awesome 4 size modifiers @size accepts.
 *
 * @property SIZES
 * @type {Array<string>}
 * @public
 */
export const SIZES = ['lg', '2x', '3x', '4x', '5x'];

const PREFIX = 'fa-';

/**
 * The unknown names already warned about, so each warns once rather than once per icon and render.
 *
 * @property WARNED_NAMES
 * @type {Set<string>}
 * @private
 */
const WARNED_NAMES = new Set();

/**
 * The bare icon name: trimmed, with a leading `fa-` removed so names built for the old markup keep working.
 *
 * @method iconName
 * @param {String} name The icon name, bare (`users`) or prefixed (`fa-users`)
 * @return {String}
 * @public
 */
export function iconName(name) {
  let value = String(name ?? '').trim();

  return value.startsWith(PREFIX) ? value.slice(PREFIX.length) : value;
}

/**
 * One icon. Every icon in the app renders through this component. It draws the Projects4Me line icon set
 * (`utils/icon-set`, design system D3) as an inline SVG in `currentColor`, inside the `<i class="fa fa-<name>">`
 * element callers already style and select on; the root class `app-ui-icon` hides the Font Awesome glyph. The icon
 * is hidden from assistive technology unless `@label` names it. A name the set doesn't have draws `FALLBACK`, carries
 * `data-icon-unknown` and warns in development.
 *
 * @class AppUiIconComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class AppUiIconComponent extends Component {
  /**
   * The SVG coordinate box.
   *
   * @property viewBox
   * @type String
   */
  viewBox = VIEW_BOX;

  /**
   * The stroke width in grid units (1.8px at 16px).
   *
   * @property strokeWidth
   * @type String
   */
  strokeWidth = STROKE_WIDTH;

  /**
   * The bare icon name.
   *
   * @property name
   * @type String
   */
  get name() {
    return iconName(this.args.name);
  }

  /**
   * Whether a name is given that the icon set doesn't have.
   *
   * @property isUnknown
   * @type Boolean
   */
  get isUnknown() {
    return this.glyph === FALLBACK;
  }

  /**
   * The drawing: the named icon, `FALLBACK` for an unknown name, `null` without a name.
   *
   * @property glyph
   * @type Object|null
   */
  get glyph() {
    if (!this.name) {
      return null;
    }
    let glyph = iconGlyph(this.name);
    if (!glyph && !WARNED_NAMES.has(this.name)) {
      WARNED_NAMES.add(this.name);
      warn(
        `AppUi::Icon has no icon named "${this.name}"; add it to utils/icon-set.js`,
        false,
        {
          id: 'prometheus.app-ui-icon.unknown-name',
        },
      );
    }

    return glyph ?? FALLBACK;
  }

  /**
   * The classes: the root class, then the Font Awesome classes callers style and select on (the icon, then fa-fw,
   * fa-spin and the size when asked for). An unknown size is ignored.
   *
   * @property classes
   * @type String
   */
  get classes() {
    let classes = ['app-ui-icon', 'fa'];
    let name = this.name;
    if (name) {
      classes.push(`${PREFIX}${name}`);
    }
    if (this.args.fixedWidth) {
      classes.push('fa-fw');
    }
    if (this.args.spin) {
      classes.push('fa-spin');
    }
    if (SIZES.includes(this.args.size)) {
      classes.push(`${PREFIX}${this.args.size}`);
    }

    return classes.join(' ');
  }
}
