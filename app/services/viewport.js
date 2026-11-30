/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';

/**
 * The widest viewport (in px) still treated as a phone: Bootstrap's xs range,
 * matching the `max-width: 767px` rules in the styles.
 *
 * @property PHONE_MAX_WIDTH
 * @type Number
 * @final
 */
export const PHONE_MAX_WIDTH = 767;

/**
 * Media query that matches phone-sized viewports.
 *
 * @property PHONE_MEDIA_QUERY
 * @type String
 * @final
 */
export const PHONE_MEDIA_QUERY = `(max-width: ${PHONE_MAX_WIDTH}px)`;

/**
 * The widest viewport (in px) that counts as a tablet or phone: $p4m-bp-tablet in the styles. Up to it the sidebar
 * is a drawer and the issue quick view is a peek bar and a sheet.
 *
 * @property TABLET_MAX_WIDTH
 * @type Number
 * @final
 */
export const TABLET_MAX_WIDTH = 860;

/**
 * @property TABLET_MEDIA_QUERY
 * @type String
 * @final
 */
export const TABLET_MEDIA_QUERY = `(max-width: ${TABLET_MAX_WIDTH}px)`;

/**
 * Viewport service: a single shared, live check of the screen width.
 * Inject it and read `isPhone`; it updates when the window crosses 768px.
 *
 * @class ViewportService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class ViewportService extends Service {
    /**
     * True while the viewport is phone-sized (below 768px). False when
     * `window.matchMedia` is unavailable.
     *
     * @property isPhone
     * @type Boolean
     * @public
     */
    @tracked isPhone = false;

    /**
     * Whether the viewport is at most TABLET_MAX_WIDTH wide (phones included)
     *
     * @property isTablet
     * @type Boolean
     * @public
     */
    @tracked isTablet = false;

    /**
     * @property tabletQuery
     * @type MediaQueryList|null
     * @private
     */
    tabletQuery = null;

    query = null;

    constructor() {
        super(...arguments);
        if (typeof window === 'undefined' || !window.matchMedia) {
            return;
        }
        this.query = window.matchMedia(PHONE_MEDIA_QUERY);
        this.isPhone = this.query.matches;
        this.query.addEventListener('change', this.onChange);
        this.tabletQuery = window.matchMedia(TABLET_MEDIA_QUERY);
        this.isTablet = this.tabletQuery.matches;
        this.tabletQuery.addEventListener('change', this.onTabletChange);
    }

    /**
     * Media query change handler.
     *
     * @method onChange
     * @param {MediaQueryListEvent} event
     * @private
     */
    onChange = (event) => {
        this.isPhone = event.matches;
    };

    /**
     * @method onTabletChange
     * @param {MediaQueryListEvent} event
     * @private
     */
    onTabletChange = (event) => {
        this.isTablet = event.matches;
    };

    willDestroy() {
        super.willDestroy(...arguments);
        this.query?.removeEventListener('change', this.onChange);
        this.tabletQuery?.removeEventListener('change', this.onTabletChange);
    }
}
