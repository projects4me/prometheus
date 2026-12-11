/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * The pane of a people thread: its head with the Edit action that renames a group, the messages and the composer
 *
 * @class ThreadsPeoplePaneComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ThreadsPeoplePaneComponent extends Component {
    @tracked showRename = false;

    @action
    openRename() {
        this.showRename = true;
    }

    @action
    closeRename() {
        this.showRename = false;
    }
}
