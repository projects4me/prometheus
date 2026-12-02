/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { getIssueProgress } from 'prometheus/utils/gantt-progress';

/**
 * The Gantt's edit sheet: Issue::EditSheet with the dates only, plus what the issue depends on and blocks. Dates are
 * saved through `@onSaveDates(issue, start, end)` (the controller's updateIssueDates, the call dragging uses; it
 * rolls the issue back when Gaia refuses); a blocker is removed at once through IssueRelations.unlink and the
 * "Add dependency" button opens Issue::LinkIssueModal preset to "is blocked by". Gaia's errors show in the sheet.
 *
 * @class GanttEditSheetComponent
 * @namespace Prometheus.Components.AppUi.GanttChart
 * @extends Glimmer.Component
 *
 * @example
 * <AppUi::GanttChart::EditSheet @issue={{this.editIssue}} @links={{this.links}} @onSaveDates={{this.updateIssueDates}}
 *   @onLinksChanged={{this.reloadLinks}} @onOpenIssue={{this.openIssuePage}} @onClose={{this.closeEditSheet}} />
 */
export default class GanttEditSheetComponent extends Component {
  @service issueRelations;
  @service intl;

  @tracked error = null;
  @tracked showLink = false;

  /**
   * Issue number label of an issue: `#12`, or `code-12` for an issue of another project.
   *
   * @method label
   * @param {Issue} issue
   * @return {String}
   */
  label = (issue) => {
    let same = String(issue.projectId) === String(this.args.issue.projectId);
    return same
      ? `#${issue.issueNumber}`
      : `${String(issue.projectShortcode || '').toLowerCase()}-${issue.issueNumber}`;
  };

  /**
   * @property progress
   * @type Number|null
   */
  get progress() {
    return getIssueProgress(
      this.args.issue,
      this.args.timeTotals?.get(this.args.issue.id),
    );
  }

  /**
   * The blocking links: `{ link, issue }` per blocker.
   *
   * @property blockers
   * @type Object[]
   */
  get blockers() {
    let lookup = this.args.links;
    return (lookup?.blockedBy(this.args.issue.id) ?? [])
      .map((link) => ({ link, issue: link.belongsTo('sourceIssue').value() }))
      .filter((row) => row.issue);
  }

  /**
   * The issues this one blocks, read-only.
   *
   * @property blocked
   * @type Issue[]
   */
  get blocked() {
    return (this.args.links?.blocks(this.args.issue.id) ?? [])
      .map((link) => link.belongsTo('targetIssue').value())
      .filter(Boolean);
  }

  /**
   * Saves the dates through `@onSaveDates`; the sheet shows the error and the rolled-back dates when it fails.
   *
   * @method saveDates
   * @param {Issue} issue
   * @param {Object} values `{ startDate, endDate }`
   * @return {Promise}
   */
  @action
  async saveDates(issue, { startDate, endDate }) {
    this.error = null;
    await this.args.onSaveDates(issue, startDate, endDate);
  }

  /**
   * Removes a blocker at once and updates the links lookup.
   *
   * @method remove
   * @param {Issuelink} link
   */
  @action
  async remove(link) {
    this.error = null;
    try {
      await this.issueRelations.unlink(this.args.issue, { link });
      if (isDestroying(this) || isDestroyed(this)) {
        return;
      }
      this.args.links?.remove(link);
    } catch (error) {
      if (!isDestroying(this) && !isDestroyed(this)) {
        this.error = this.message(
          error,
          'views.app.gantt.dependency.deleteError',
        );
      }
    }
  }

  @action
  openLink() {
    this.showLink = true;
  }

  @action
  closeLink() {
    this.showLink = false;
  }

  /**
   * After Add dependency saved: ask the controller to reload the links lookup.
   *
   * @method linked
   */
  @action
  linked() {
    this.args.onLinksChanged?.();
  }

  /**
   * @method message
   * @private
   */
  message(error, fallbackKey) {
    return (
      error?.errors?.[0]?.detail ||
      error?.errors?.[0]?.title ||
      this.intl.t(fallbackKey)
    );
  }
}
