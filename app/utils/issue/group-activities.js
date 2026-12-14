/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Groups an issue's activities by the day they were created, as the issue detail page lists them
 *
 * @method groupActivitiesByDay
 * @namespace Prometheus.Utils
 * @module Issue
 * @param {Array} [activities] The issue's activity records
 * @returns {Object} Map of `YYYY-MM-DD` → `{ dateCreated, data: [activity…] }`
 * @public
 */
export function groupActivitiesByDay(activities) {
    let groups = {};
    if (activities === undefined || activities === null) {
        return groups;
    }
    activities.forEach((activity) => {
        let dateCreated = activity.get('dateCreated').substring(0, 10);
        if (groups[dateCreated] !== undefined) {
            groups[dateCreated].data.push(activity);
        } else {
            groups[dateCreated] = { dateCreated: dateCreated, data: [activity] };
        }
    });
    return groups;
}
