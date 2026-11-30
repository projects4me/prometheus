/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

/**
 * This component is used to render recent activities of user.
 *
 * @class UserProfileRecentActivitiesComponent
 * @namespace Prometheus.Components
 * @extends Ember.Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class UserProfileRecentActivitiesComponent extends Component {
    /**
     * The activities grouped by the day they were created, the shape of the timeline's `@activities`.
     *
     * @property groupedActivities
     * @type Object
     */
    get groupedActivities() {
        const groups = {};

        // forEach works on both arrays and the ember-data relationship proxy (Array.from can yield holes there)
        this.args.activities?.forEach?.((activity) => {
            if (!activity?.dateCreated) {
                return;
            }

            const day = String(activity.dateCreated).substring(0, 10);

            groups[day] = groups[day] ?? [];
            groups[day].push(activity);
        });

        return groups;
    }
}
