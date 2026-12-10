/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { cached } from '@glimmer/tracking';
import { buildActivityGroups } from 'prometheus/utils/conversation/room-activity';

/**
 * The Activity box of a thread: a sentence per recorded activity on AppUi::Timeline, with "Show more" for the rest
 *
 * @class ActivityBox
 * @namespace Prometheus.Components.Conversation
 * @extends Component
 */
export default class ConversationActivityBoxComponent extends Component {
    /**
     * The activities to render grouped by day, from the thread's activities (a ThreadActivities state)
     *
     * @property groups
     * @type Object
     * @public
     */
    @cached
    get groups() {
        return buildActivityGroups(this.args.activities?.records, this.args.roomType);
    }

    /**
     * Whether any activity is to be shown
     *
     * @property hasActivities
     * @type Boolean
     * @public
     */
    get hasActivities() {
        return Object.keys(this.groups).length > 0;
    }

    /**
     * Loads the rest of the activities
     *
     * @method showMore
     * @public
     */
    @action showMore() {
        return this.args.activities?.loadAll();
    }
}
