/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  errorVariant,
  excerptOf,
  formatDuration,
  isSuccess,
} from 'prometheus/utils/workspace/connection-logs';

const COLUMNS = [
  { key: 'operation', role: 'main' },
  { key: 'outcome' },
  { key: 'attempt', role: 'lo' },
  { key: 'http' },
  { key: 'excerpt', role: 'lo' },
  { key: 'remoteRequestId', role: 'lo' },
  { key: 'duration', role: 'lo end' },
  { key: 'createdAt' },
  { key: 'run' },
];

/**
 * The delivery log table: one row per call a connector made, with its outcome tags, a run link when the call
 * belongs to a workflow run and a row that opens to the full error and response. It displays what it is given
 * and never reads the API.
 *
 * @class IntegrationDeliveryLogComponent
 * @namespace Prometheus.Components.Integration
 * @extends Component
 *
 * @param {Object[]} rows the deliveries, each `{ id, operation, outcome, businessOutcome, errorClass, attempt, httpStatus, remoteRequestId, durationMs, createdAt, error, responseExcerpt, stepId, run }`, where `run` is `{ workflowId, runId }` or empty
 * @param {Boolean} isLoading shows skeleton rows
 * @param {String} emptyMessage the translated text of the empty state
 */
export default class IntegrationDeliveryLogComponent extends Component {
  @service intl;

  /**
   * The ids of the open rows
   *
   * @property openIds
   * @type String[]
   */
  @tracked openIds = [];

  get columns() {
    return COLUMNS.map((column) => ({
      ...column,
      label: this.intl.t(
        `views.app.integration.connection.deliveries.columns.${column.key}`,
      ),
    }));
  }

  /**
   * The rows with what the cells show
   *
   * @property entries
   * @type Object[]
   */
  get entries() {
    return (this.args.rows ?? []).map((row) => ({
      id: row.id,
      operation: row.operation,
      success: isSuccess(row),
      errorClass: row.errorClass || row.outcome,
      errorVariant: errorVariant(row.errorClass || row.outcome),
      businessOutcome: row.businessOutcome,
      attempt: row.attempt,
      httpStatus: row.httpStatus,
      httpFailed: Number(row.httpStatus) >= 400,
      excerpt: excerptOf(row).split('\n')[0],
      error: row.error,
      responseExcerpt: row.responseExcerpt,
      remoteRequestId: row.remoteRequestId,
      duration: formatDuration(row.durationMs),
      createdAt: row.createdAt,
      run: row.run,
      isOpen: this.openIds.includes(row.id),
    }));
  }

  @action
  toggle(id) {
    this.openIds = this.openIds.includes(id)
      ? this.openIds.filter((open) => open !== id)
      : [...this.openIds, id];
  }
}
