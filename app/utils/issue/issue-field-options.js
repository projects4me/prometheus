/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { toArray } from 'prometheus/utils/array/to-array';
import { issueStatusLabel } from 'prometheus/utils/issue-status/label';

/**
 * The options of an issue's status, assignee and milestone selects, as FormFields::FieldRelate takes them
 * (`{ value, label }`). Shared by Issue::QuickView and Issue::EditSheet.
 *
 * @module Utils
 * @submodule Issue
 */

/**
 * The status options: the status name as value, its translated label.
 *
 * @method statusOptions
 * @param {Ember.Service} intl
 * @param {Array} statuses Issue status records (`name`)
 * @return {Array}
 * @public
 */
export function statusOptions(intl, statuses) {
    return toArray(statuses).map((status) => ({ value: status.name, label: issueStatusLabel(intl, status.name) }));
}

/**
 * The assignee options: the active members, people and agents.
 *
 * @method assigneeOptions
 * @param {Array} members Users (`id`, `name`, `type`, `accountStatus`)
 * @return {Array}
 * @public
 */
export function assigneeOptions(members) {
    return toArray(members)
        .filter((member) => !member.accountStatus || member.accountStatus === 'active')
        .map((member) => ({ value: String(member.id), label: member.name, isAgent: member.type === 'agent' }));
}

/**
 * The milestone options: the milestone id as value, its name as label.
 *
 * @method milestoneOptions
 * @param {Array} milestones Milestone records (`id`, `name`)
 * @return {Array}
 * @public
 */
export function milestoneOptions(milestones) {
    return toArray(milestones).map((milestone) => ({ value: String(milestone.id), label: milestone.name }));
}
