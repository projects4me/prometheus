/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';

/**
 * The Project | People switch in the head of the Threads pages. It links the project threads and the people
 * threads; `@value` is the view being shown, `project` or `people`.
 *
 * @class ThreadsViewSwitchComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ThreadsViewSwitchComponent extends Component {
    /**
     * @property intl
     * @type Ember.Service
     */
    @service intl;

    /**
     * The options of the switch
     *
     * @property options
     * @type Array
     */
    get options() {
        return [
            { value: 'project', label: this.intl.t('views.app.conversation.viewSwitch.project'), route: 'app.project.conversation' },
            { value: 'people', label: this.intl.t('views.app.conversation.viewSwitch.people'), route: 'app.project.people' }
        ];
    }
}
