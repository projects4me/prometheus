/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';

/**
 * The main navigation sidebar: a column on desktop that collapses to a 56px icon strip, and a drawer over the page on
 * phones (closed by its close button, Esc or a navigation, with focus kept inside while it is open).
 *
 * @class ApplicationSidebar
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ApplicationSidebarComponent extends Component {

    /**
     * The sidebar service holds the collapsed and open state.
     *
     * @property sidebar
     * @type Ember.Service
     * @for ApplicationSidebar
     * @public
     */
    @service sidebar;
}
