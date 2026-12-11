/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import * as dates from 'prometheus/utils/date';

const PREFIX = 'views.app.conversation.thread.activity';

/**
 * The translation key and values of the sentence of one conversation-room activity. Gaia records only: started
 * (`created`), subject or description edited (`updated`, context.field) and the linked issue set, changed or
 * cleared (`linked`, `unlinked`, with the issue numbers in the context).
 *
 * @method describeRoomActivity
 * @param {Object} activity An activity record or its attributes
 * @param {String} roomType `discussion` or `vote`
 * @returns {{key: String, params: Object}|null} null for a kind Gaia does not record for rooms
 */
export function describeRoomActivity(activity, roomType) {
    let context = activity?.context || {};
    let user = activity?.createdUserName || '';
    switch (activity?.type) {
        case 'created':
            return { key: `${PREFIX}.${roomType === 'vote' ? 'startedVote' : 'startedThread'}`, params: { user } };
        case 'updated':
            if (context.field === 'subject' || context.field === 'description') {
                return { key: `${PREFIX}.edited.${context.field}`, params: { user } };
            }
            return null;
        case 'linked':
            if (context.oldIssueNumber && context.newIssueNumber) {
                return { key: `${PREFIX}.changedIssue`, params: { user, from: context.oldIssueNumber, to: context.newIssueNumber } };
            }
            return { key: `${PREFIX}.linkedIssue`, params: { user, number: context.newIssueNumber ?? '' } };
        case 'unlinked':
            return { key: `${PREFIX}.unlinkedIssue`, params: { user, number: context.oldIssueNumber ?? '' } };
        default:
            return null;
    }
}

/**
 * The day label of an activity, the heading of its group in the Timeline (DD MMM YYYY, UTC like the "ago" text)
 *
 * @method activityDayLabel
 * @param {String} dateCreated
 * @returns {String}
 */
export function activityDayLabel(dateCreated) {
    return dateCreated ? dates.format(dateCreated, 'DD MMM YYYY', { zone: 'UTC' }) : '';
}

/**
 * The activities the Activity box renders, grouped by day (newest first) for AppUi::Timeline: each entry carries
 * the sentence parts (`key`, `params`) next to the activity's own fields; activities of a kind the box does not
 * describe are left out
 *
 * @method buildActivityGroups
 * @param {Array} activities
 * @param {String} roomType
 * @returns {Object<String, Array>} Day label to the activities of that day
 */
export function buildActivityGroups(activities = [], roomType) {
    let groups = {};
    for (let activity of activities) {
        let sentence = describeRoomActivity(activity, roomType);
        if (!sentence || !activity.dateCreated) continue;
        let day = activityDayLabel(activity.dateCreated);
        (groups[day] ||= []).push({
            id: activity.id,
            relatedTo: 'conversationroom',
            type: activity.type,
            createdUserName: activity.createdUserName,
            dateCreated: activity.dateCreated,
            ...sentence
        });
    }
    return groups;
}
