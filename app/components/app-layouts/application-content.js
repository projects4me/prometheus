/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';
import { modifier } from 'ember-modifier';
import { pageClass, pageWidth } from 'prometheus/utils/page-frame';

/**
 * The page container next to the sidebar: the `main` landmark with the page root inside it. The page root carries
 * the route-derived page class (`page-project-issue-index`, from the router's current route name, updated on every
 * transition) so page styles can scope under it without template changes, and the page width (`default` 1360px,
 * `wide`, `narrow`; `utils/page-frame.js`). Widths and padding per breakpoint are in `layout/page-container.scss`.
 *
 * A tap anywhere on the page closes the phone sidebar: the click is never stopped or prevented, and without an open
 * phone sidebar `close` does nothing, so the page stays clickable. It is a layout piece used once in `app.hbs`, like
 * the header and sidebar.
 *
 * @class ApplicationContent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ApplicationContentComponent extends Component {

    /**
     * The sidebar service whose phone sidebar a tap on the page closes.
     *
     * @property sidebar
     * @type Ember.Service
     * @for ApplicationContent
     * @private
     */
    @service sidebar;

    /**
     * The router whose current route name gives the page class and width.
     *
     * @property router
     * @type Ember.Service
     * @for ApplicationContent
     * @private
     */
    @service router;

    /**
     * The route-derived page class of the current page, e.g. `page-project-issue-index`.
     *
     * @property pageClass
     * @type String
     * @for ApplicationContent
     * @public
     */
    get pageClass() {
        return pageClass(this.router.currentRouteName);
    }

    /**
     * The width modifier class of the page root for the current route; none for the default width.
     *
     * @property widthClass
     * @type String
     * @for ApplicationContent
     * @public
     */
    get widthClass() {
        let width = pageWidth(this.router.currentRouteName);

        return width === 'default' ? '' : `app-layouts-application-content__page--${width}`;
    }

    /**
     * Closes the phone sidebar on a tap on the page. A listener rather than `{{on "click"}}` in the template: the
     * wrapper is a plain `div`, and ember-template-lint's `no-invalid-interactive` rejects `{{on "click"}}` on it,
     * with or without `role="presentation"`. The tap lands on the overlay drawn on it, not on a control.
     *
     * @property closeSidebarOnTap
     * @type Modifier
     * @for ApplicationContent
     * @private
     */
    closeSidebarOnTap = modifier((element) => {
        let close = () => this.sidebar.close();
        element.addEventListener('click', close);

        return () => {
            element.removeEventListener('click', close);
        };
    });
}
