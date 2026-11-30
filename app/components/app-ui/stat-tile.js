/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

const TONES = ['accent', 'ok', 'warn', 'danger', 'info'];

/**
 * A number at a glance: an icon, a label, the value and optionally a progress bar. It replaces `.info-box`.
 *
 * @class AppUiStatTileComponent
 * @namespace Prometheus.Components.AppUi
 * @extends Glimmer.Component
 */
export default class AppUiStatTileComponent extends Component {
    /**
     * The tone, one of accent, ok, warn, danger or info; anything else is accent.
     *
     * @method tone
     * @return {String}
     */
    get tone() {
        return TONES.includes(this.args.tone) ? this.args.tone : 'accent';
    }

    /**
     * Whether a progress bar is drawn: only for a numeric @progress.
     *
     * @method hasProgress
     * @return {Boolean}
     */
    get hasProgress() {
        return this.args.progress !== undefined && this.args.progress !== null && this.args.progress !== '' && Number.isFinite(Number(this.args.progress));
    }
}
