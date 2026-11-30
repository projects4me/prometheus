/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { toArray } from 'prometheus/utils/array/to-array';

/**
 * The fields Issue::QuickView can edit, in the order it shows them. Type and parent are edited on the full issue
 * page only.
 *
 * @property QUICK_VIEW_FIELDS
 * @type Array<String>
 * @public
 */
export const QUICK_VIEW_FIELDS = ['status', 'assignee', 'priority', 'milestone', 'start', 'end', 'estimate'];

/**
 * The fields the quick view saves itself. The estimate is the sum of the issue's estimate time logs (each with its
 * own description), so it is shown here and changed on the full issue page.
 *
 * @property SAVED_FIELDS
 * @type Array<String>
 * @public
 */
export const SAVED_FIELDS = ['subject', 'status', 'assignee', 'priority', 'milestone', 'start', 'end'];

/**
 * The model attributes each field writes, so a failed save or an Undo restores exactly those
 *
 * @property FIELD_ATTRIBUTES
 * @type Object
 * @private
 */
const FIELD_ATTRIBUTES = {
    subject: ['subject'],
    status: ['status', 'statusId'],
    assignee: ['assignee'],
    priority: ['priority'],
    milestone: ['milestoneId'],
    start: ['startDate'],
    end: ['endDate']
};

/**
 * The date part (YYYY-MM-DD) of a stored date, or '' when there is none
 *
 * @method datePart
 * @param {String} value
 * @return {String}
 * @public
 */
export function datePart(value) {
    return value ? String(value).slice(0, 10) : '';
}

/**
 * The value a field edits: the status name, the assignee's user id, the priority key, the milestone id or a
 * YYYY-MM-DD date
 *
 * @method readField
 * @param {Object} issue
 * @param {String} field
 * @return {String}
 * @public
 */
export function readField(issue, field) {
    switch (field) {
        case 'subject': return issue?.subject ?? '';
        case 'status': return issue?.status ?? '';
        case 'assignee': return issue?.assignee ?? '';
        case 'priority': return issue?.priority ?? '';
        case 'milestone': return issue?.milestoneId ?? '';
        case 'start': return datePart(issue?.startDate);
        case 'end': return datePart(issue?.endDate);
        default: return '';
    }
}

/**
 * The current values of the attributes a field writes, for undo and revert
 *
 * @method snapshotField
 * @param {Object} issue
 * @param {String} field
 * @return {Object} attribute → value, plus the relationship value under `_related`
 * @public
 */
export function snapshotField(issue, field) {
    let snapshot = {};
    (FIELD_ATTRIBUTES[field] ?? []).forEach((attribute) => {
        snapshot[attribute] = issue.get ? issue.get(attribute) : issue[attribute];
    });
    if (field === 'assignee') {
        snapshot._related = issue.belongsTo?.('assignedTo')?.value?.() ?? null;
    } else if (field === 'milestone') {
        snapshot._related = issue.belongsTo?.('issuemilestone')?.value?.() ?? null;
    }
    return snapshot;
}

/**
 * Writes a snapshot taken with snapshotField back onto the issue
 *
 * @method restoreField
 * @param {Object} issue
 * @param {String} field
 * @param {Object} snapshot
 * @public
 */
export function restoreField(issue, field, snapshot) {
    Object.keys(snapshot).filter((key) => key !== '_related').forEach((attribute) => {
        issue.set(attribute, snapshot[attribute]);
    });
    if (field === 'assignee') {
        issue.set('assignedTo', snapshot._related);
    } else if (field === 'milestone') {
        issue.set('issuemilestone', snapshot._related);
    }
}

/**
 * Sets a field's new value on the issue (without saving). Options are the lists the quick view offers.
 *
 * @method applyField
 * @param {Object} issue
 * @param {String} field
 * @param {String} value The value as readField returns it
 * @param {Object} options `{ statuses, members, milestones }`
 * @public
 */
export function applyField(issue, field, value, { statuses = [], members = [], milestones = [] } = {}) {
    switch (field) {
        case 'subject':
            issue.set('subject', String(value ?? '').trim());
            break;
        case 'status': {
            let status = toArray(statuses).find((item) => item.name === value);
            issue.set('status', value);
            issue.set('statusId', status?.id ?? issue.statusId);
            break;
        }
        case 'assignee': {
            let member = toArray(members).find((item) => String(item.id) === String(value)) ?? null;
            issue.set('assignee', value || null);
            issue.set('assignedTo', member);
            break;
        }
        case 'priority':
            issue.set('priority', value);
            break;
        case 'milestone': {
            let milestone = toArray(milestones).find((item) => String(item.id) === String(value)) ?? null;
            issue.set('milestoneId', value || null);
            issue.set('issuemilestone', milestone);
            break;
        }
        case 'start':
            issue.set('startDate', value || null);
            break;
        case 'end':
            issue.set('endDate', value || null);
            break;
    }
}

/**
 * Whether a link is a schedule conflict: a "blocks" link whose blocked issue starts before the blocker ends
 *
 * @method isLinkConflict
 * @param {Object} issue The open issue
 * @param {Object} row `{ relation, issue }` from QuickViewData.loadLinks
 * @return {Boolean}
 * @public
 */
export function isLinkConflict(issue, row) {
    let blocker = row.relation === 'blockedBy' ? row.issue : row.relation === 'blocks' ? issue : null;
    let blocked = row.relation === 'blockedBy' ? issue : row.relation === 'blocks' ? row.issue : null;
    let blockerEnd = datePart(blocker?.endDate);
    let blockedStart = datePart(blocked?.startDate);
    return Boolean(blockerEnd && blockedStart && blockedStart < blockerEnd);
}
