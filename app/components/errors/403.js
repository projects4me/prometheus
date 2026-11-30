/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */
import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';

/**
 * Rendered when the server returns 403 forbidden, and on the access-denied page.
 *
 * @class Errors403Component
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class Errors403Component extends Component {
    @service router;

    /**
     * Goes back in the history, or to the dashboard when there is none.
     *
     * @method goBack
     */
    @action
    goBack() {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            this.router.transitionTo('app.index');
        }
    }
}
