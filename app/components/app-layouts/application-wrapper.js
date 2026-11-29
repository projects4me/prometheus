/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';

/**
 * The layout root of the signed-in app: a column at least one viewport tall that holds the header, sidebar, page
 * container and footer. Its `--sidebar-mini` modifier gives the page container and footer their collapsed-sidebar
 * offset; the header's AdminLTE CSS still reads the sidebar state from the body classes the `sidebar-body-classes`
 * modifier sets.
 *
 * @class ApplicationWrapper
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ApplicationWrapperComponent extends Component {

    /**
     * The sidebar service whose state the layout shows.
     *
     * @property sidebar
     * @type Ember.Service
     * @for ApplicationWrapper
     * @private
     */
    @service sidebar;
}
