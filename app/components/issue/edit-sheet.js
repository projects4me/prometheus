/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import * as dates from 'prometheus/utils/date';
import { datePart } from 'prometheus/utils/issue/quick-view-fields';
import { saveIssueEdits } from 'prometheus/utils/issue/issue-edit-writer';
import {
  statusOptions,
  assigneeOptions,
  milestoneOptions,
} from 'prometheus/utils/issue/issue-field-options';
import { saveIssueComment } from 'prometheus/utils/issue/issue-comment-writer';

const DAY_FORMAT = 'YYYY-MM-DD';

/**
 * The shift buttons: days to move both dates, with their translation key.
 *
 * @property SHIFTS
 * @type Array
 * @private
 */
const SHIFTS = [
  { days: -7, key: 'minusWeek' },
  { days: -1, key: 'minusDay' },
  { days: 1, key: 'plusDay' },
  { days: 7, key: 'plusWeek' },
];

/**
 * The issue edit popup, a modal on desktop and a bottom sheet on phones: start and end dates (typed, or both
 * shifted by a day or a week), status, assignee, milestone and an optional comment, with Save, Cancel and Open
 * issue. The caller passes the options (`@statuses`, `@members`, `@milestones`) and may add its own sections in the
 * `<:extra>` block; `@datesOnly` hides the status, assignee, milestone and comment fields.
 *
 * Save writes the changed fields and saves the issue, then posts a non-empty comment. With `@onSave(issue, values)`
 * the caller saves the issue instead (and rolls it back when it fails), with `@onComment(issue, text)` it posts the
 * comment instead. A failed save puts the issue's values back
 * and shows Gaia's message in the sheet (else the `@saveErrorKey` translation); a second Save while one is
 * running is dropped.
 *
 * @class IssueEditSheetComponent
 * @namespace Prometheus.Components.Issue
 * @extends Glimmer.Component
 *
 * @example
 * <Issue::EditSheet @issue={{this.issue}} @statuses={{this.statuses}} @members={{this.members}}
 *   @milestones={{this.milestones}} @onOpenIssue={{this.openIssue}} @onClose={{this.close}} />
 */
export default class IssueEditSheetComponent extends Component {
  @service intl;
  @service store;

  @tracked startDate = datePart(this.args.issue?.startDate);
  @tracked endDate = datePart(this.args.issue?.endDate);
  @tracked status = this.args.issue?.status ?? '';
  @tracked assignee = this.args.issue?.assignee
    ? String(this.args.issue.assignee)
    : '';
  @tracked milestone = this.args.issue?.milestoneId
    ? String(this.args.issue.milestoneId)
    : '';
  @tracked comment = '';
  @tracked error = null;
  @tracked saving = false;

  shifts = SHIFTS;

  /**
   * Whether the status, assignee, milestone and comment fields are shown.
   *
   * @property showFields
   * @type Boolean
   */
  get showFields() {
    return !this.args.datesOnly;
  }

  /**
   * @property statusOptions
   * @type Array
   */
  get statusOptions() {
    return statusOptions(this.intl, this.args.statuses);
  }

  /**
   * @property assigneeOptions
   * @type Array
   */
  get assigneeOptions() {
    return assigneeOptions(this.args.members);
  }

  /**
   * @property milestoneOptions
   * @type Array
   */
  get milestoneOptions() {
    return milestoneOptions(this.args.milestones);
  }

  /**
   * @property selectedStatus
   * @type Object|null
   */
  get selectedStatus() {
    return (
      this.statusOptions.find((option) => option.value === this.status) ?? null
    );
  }

  /**
   * @property selectedAssignee
   * @type Object|null
   */
  get selectedAssignee() {
    return (
      this.assigneeOptions.find((option) => option.value === this.assignee) ??
      null
    );
  }

  /**
   * @property selectedMilestone
   * @type Object|null
   */
  get selectedMilestone() {
    return (
      this.milestoneOptions.find((option) => option.value === this.milestone) ??
      null
    );
  }

  /**
   * "4 days long" (both ends counted), or an empty string when a date is missing or the end is before the start.
   *
   * @property duration
   * @type String
   */
  get duration() {
    if (!this.startDate || !this.endDate) {
      return '';
    }
    let count =
      Math.round(dates.diff(this.endDate, this.startDate, 'days')) + 1;
    return Number.isFinite(count) && count > 0
      ? this.intl.t('components.issueEditSheet.duration', { count })
      : '';
  }

  /**
   * Save needs both dates, the end not before the start, and no save running.
   *
   * @property cannotSave
   * @type Boolean
   */
  get cannotSave() {
    return !this.duration || this.saving;
  }

  /**
   * The sheet's own error, else the caller's (`@error`, e.g. a failed action in `<:extra>`).
   *
   * @property message
   * @type String|null
   */
  get message() {
    return this.error || this.args.error || null;
  }

  /**
   * @property containerClass
   * @type String
   */
  get containerClass() {
    return ['issue-edit-sheet', this.args.containerClass]
      .filter(Boolean)
      .join(' ');
  }

  @action
  setStart(value) {
    this.startDate = value;
  }

  @action
  setEnd(value) {
    this.endDate = value;
  }

  /**
   * @method setOption
   * @param {String} field `status`, `assignee` or `milestone`
   * @param {Object|null} option The chosen option
   */
  @action
  setOption(field, option) {
    this[field] = option?.value ?? '';
  }

  @action
  setComment(event) {
    this.comment = event?.target ? event.target.value : String(event ?? '');
  }

  /**
   * Moves both dates by `days`.
   *
   * @method shift
   * @param {Number} days
   */
  @action
  shift(days) {
    if (!this.startDate || !this.endDate) {
      return;
    }
    this.startDate = dates.format(
      dates.add(this.startDate, days, 'days'),
      DAY_FORMAT,
    );
    this.endDate = dates.format(
      dates.add(this.endDate, days, 'days'),
      DAY_FORMAT,
    );
  }

  /**
   * The values the user chose: `{ startDate, endDate }`, plus `status`, `assignee` and `milestone` unless
   * `@datesOnly`.
   *
   * @property values
   * @type Object
   */
  get values() {
    let values = { startDate: this.startDate, endDate: this.endDate };
    if (this.showFields) {
      Object.assign(values, {
        status: this.status,
        assignee: this.assignee,
        milestone: this.milestone,
      });
    }
    return values;
  }

  /**
   * Saves the issue, then the comment. The sheet stays open and shows Gaia's message when either is refused.
   *
   * @method save
   * @return {Promise<Boolean>} true closes the sheet
   */
  @action
  async save() {
    if (this.saving) {
      return false;
    }
    this.saving = true;
    this.error = null;
    let issue = this.args.issue;
    try {
      await this.saveIssue(issue);
    } catch (error) {
      this.failed(
        error,
        this.args.saveErrorKey ?? 'components.issueEditSheet.saveError',
        () => this.readIssue(),
      );
      return false;
    }
    let comment = this.showFields ? this.comment.trim() : '';
    if (comment) {
      try {
        await (this.args.onComment
          ? this.args.onComment(issue, comment)
          : saveIssueComment(this.store, issue, comment));
      } catch (error) {
        // the issue is saved: keep the comment so Save posts it again
        this.failed(error, 'components.issueEditSheet.commentError');
        return false;
      }
    }
    if (!this.isGone) {
      this.saving = false;
      this.comment = '';
    }
    this.args.onSaved?.(issue);
    return true;
  }

  /**
   * Saves the issue through `@onSave`, or through `saveIssueEdits` (which puts the fields back on failure).
   *
   * @method saveIssue
   * @param {Issue} issue
   * @private
   */
  async saveIssue(issue) {
    let values = this.values;
    if (this.args.onSave) {
      await this.args.onSave(issue, values);
      return;
    }
    await saveIssueEdits(issue, values, {
      statuses: this.args.statuses,
      members: this.args.members,
      milestones: this.args.milestones,
    });
  }

  /**
   * Shows the values the issue has now (after a rollback).
   *
   * @method readIssue
   * @private
   */
  readIssue() {
    let issue = this.args.issue;
    this.startDate = datePart(issue.startDate);
    this.endDate = datePart(issue.endDate);
    this.status = issue.status ?? '';
    this.assignee = issue.assignee ? String(issue.assignee) : '';
    this.milestone = issue.milestoneId ? String(issue.milestoneId) : '';
  }

  /**
   * Ends a failed save: shows the message and runs `reset`, unless the sheet is gone.
   *
   * @method failed
   * @private
   */
  failed(error, fallbackKey, reset) {
    if (this.isGone) {
      return;
    }
    this.saving = false;
    this.error =
      error?.errors?.[0]?.detail ||
      error?.errors?.[0]?.title ||
      this.intl.t(fallbackKey);
    reset?.();
  }

  /**
   * @property isGone
   * @type Boolean
   * @private
   */
  get isGone() {
    return isDestroying(this) || isDestroyed(this);
  }

  @action
  openIssue() {
    this.args.onOpenIssue?.(this.args.issue);
  }
}
