/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */
import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';

/**
 * Rendered when the server returns 500.
 *
 * @class Errors500Component
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class Errors500Component extends Component {
    @service router;

    /**
     * Sends the user to the dashboard.
     *
     * @method goToDashboard
     */
    @action
    goToDashboard() {
        this.router.transitionTo('app.index');
    }
}
