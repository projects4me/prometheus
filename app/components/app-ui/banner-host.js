/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';

/**
 * Draws the banners service's current banner, floating under the header (at the bottom on phones). Rendered
 * once, in the application template.
 *
 * @class AppUiBannerHost
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class AppUiBannerHostComponent extends Component {
    @service banners;
}
