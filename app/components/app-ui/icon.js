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
 * The size modifiers @size accepts, each the BEM modifier `app-ui-icon--<size>`.
 *
 * @property SIZES
 * @type {Array<string>}
 * @public
 */
export const SIZES = ['lg', '2x', '3x', '4x', '5x'];

/**
 * The unknown names already warned about, so each warns once rather than once per icon and render.
 *
 * @property WARNED_NAMES
 * @type {Set<string>}
 * @private
 */
const WARNED_NAMES = new Set();

/**
 * One icon. Every icon in the app renders through this component. It draws the Projects4Me line icon set
 * (`utils/icon-set`, design system D3) as an inline SVG in `currentColor`, inside an `<i class="app-ui-icon">`
 * element that carries the name in `data-icon`. The icon is hidden from assistive technology unless
 * `@label` names it. A name the set doesn't have draws `FALLBACK`, carries `data-icon-unknown` and warns in development.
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
    return String(this.args.name ?? '').trim();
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
   * The classes: the root class, then the BEM modifiers `app-ui-icon--fw`, `app-ui-icon--spin` and
   * `app-ui-icon--<size>` when asked for. An unknown size is ignored.
   *
   * @property classes
   * @type String
   */
  get classes() {
    let classes = ['app-ui-icon'];
    if (this.args.fixedWidth) {
      classes.push('app-ui-icon--fw');
    }
    if (this.args.spin) {
      classes.push('app-ui-icon--spin');
    }
    if (SIZES.includes(this.args.size)) {
      classes.push(`app-ui-icon--${this.args.size}`);
    }

    return classes.join(' ');
  }
}
