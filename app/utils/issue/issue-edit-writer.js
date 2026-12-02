/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { applyField } from 'prometheus/utils/issue/quick-view-fields';

/**
 * The issue attributes an edit writes, so a failed save puts exactly those back.
 *
 * @property WRITTEN_ATTRIBUTES
 * @type Array<String>
 * @private
 */
const WRITTEN_ATTRIBUTES = [
  'startDate',
  'endDate',
  'status',
  'statusId',
  'assignee',
  'assignedTo',
  'milestoneId',
  'issuemilestone',
];

/**
 * Writes a select field only when it changed, so an untouched field keeps its related record.
 *
 * @method applyChanged
 * @private
 */
function applyChanged(issue, field, value, current, options) {
  if (String(value ?? '') !== String(current ?? '')) {
    applyField(issue, field, value, options);
  }
}

/**
 * Writes an edit to an issue and saves it. The dates are always written; `status`, `assignee` and `milestone` only
 * when present in `values` and changed. When the save fails the written attributes are put back and the error is
 * rethrown. Used by Issue::EditSheet.
 *
 * @method saveIssueEdits
 * @param {Issue} issue
 * @param {Object} values `{ startDate, endDate, status?, assignee?, milestone? }`
 * @param {Object} options `{ statuses, members, milestones }`, the lookups `applyField` resolves ids against
 * @return {Promise}
 * @public
 */
export async function saveIssueEdits(issue, values, options) {
  let snapshot = Object.fromEntries(
    WRITTEN_ATTRIBUTES.map((name) => [name, issue.get(name)]),
  );
  try {
    applyField(issue, 'start', values.startDate, options);
    applyField(issue, 'end', values.endDate, options);
    if ('status' in values) {
      applyChanged(issue, 'status', values.status, issue.status, options);
    }
    if ('assignee' in values) {
      applyChanged(issue, 'assignee', values.assignee, issue.assignee, options);
    }
    if ('milestone' in values) {
      applyChanged(
        issue,
        'milestone',
        values.milestone,
        issue.milestoneId,
        options,
      );
    }
    await issue.save();
  } catch (error) {
    WRITTEN_ATTRIBUTES.forEach((name) => issue.set(name, snapshot[name]));
    throw error;
  }
}
