/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { action } from '@ember/object';
import { isDestroyed, isDestroying } from '@ember/destroyable';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import AppController from 'prometheus/controllers/app';
import ListLoader from 'prometheus/utils/state/list-loader';
import UrlState from 'prometheus/utils/state/url-state';
import { anyOfIds } from 'prometheus/utils/workspace/stuck-runs';
import {
  DELIVERY_FILTERS,
  LOG_PAGE_SIZE,
  buildDeliveriesRequest,
} from 'prometheus/utils/workspace/connection-logs';

export const SEARCH_PARAMS = {
  outcome: { default: 'all', type: 'string' },
  page: { default: 1, type: 'number', resetOnChange: true },
};

/**
 * The controller of the Deliveries tab: the calls the connection made, newest first, one page at a time, with the
 * run each call's step belongs to.
 *
 * @class WorkspaceConnectionDeliveriesController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends AppController
 */
export default class WorkspaceConnectionDeliveriesController extends AppController {
  @service store;
  @service intl;

  queryParams = ['outcome', 'page'];
  outcome = 'all';
  page = 1;

  /**
   * The run of each step id: `{ workflowId, runId }` by step id
   *
   * @property runs
   * @type Object
   */
  @tracked runs = {};

  pageSize = LOG_PAGE_SIZE;

  constructor() {
    super(...arguments);
    this.urlState = new UrlState(this, {
      schema: SEARCH_PARAMS,
      routeName: 'app.workspace.connection.deliveries',
    });
    this.list = new ListLoader({
      store: this.store,
      modelName: 'integrationdelivery',
      pageSize: this.pageSize,
      owner: this,
      buildRequest: (values) =>
        buildDeliveriesRequest(this.model?.connection?.id, values),
    });
    this.urlState.onChange(() => this.load());
  }

  get activeFilter() {
    return DELIVERY_FILTERS.includes(this.outcome)
      ? this.outcome
      : DELIVERY_FILTERS[0];
  }

  get currentPage() {
    return Math.max(1, Number(this.page) || 1);
  }

  get offset() {
    return (this.currentPage - 1) * this.pageSize;
  }

  get filterOptions() {
    return DELIVERY_FILTERS.map((value) => ({
      value,
      label: this.intl.t(
        `views.app.integration.connection.deliveries.filters.${value}`,
      ),
    }));
  }

  get emptyMessage() {
    return this.intl.t(
      `views.app.integration.connection.deliveries.${this.activeFilter === 'failed' ? 'emptyFailed' : 'empty'}`,
    );
  }

  /**
   * The rows of the page with the run each names
   *
   * @property rows
   * @type Object[]
   */
  get rows() {
    return this.list.items.map((item) => ({
      id: item.id,
      operation: item.operation,
      outcome: item.outcome,
      businessOutcome: item.businessOutcome,
      errorClass: item.errorClass,
      attempt: item.attempt,
      httpStatus: item.httpStatus,
      remoteRequestId: item.remoteRequestId,
      durationMs: item.durationMs,
      createdAt: item.createdAt,
      error: item.error,
      responseExcerpt: item.responseExcerpt,
      stepId: item.stepId,
      run: this.runs[item.stepId],
    }));
  }

  start() {
    if (this.model?.connection?.id) {
      this.load();
    }
  }

  stop() {
    this.loadToken = (this.loadToken || 0) + 1;
    this.list.reset();
    this.runs = {};
  }

  /**
   * Loads the page and then the runs its steps belong to
   *
   * @method load
   * @return {Promise}
   */
  @action
  async load() {
    if (!this.model?.connection?.id) {
      return;
    }
    let token = (this.loadToken = (this.loadToken || 0) + 1);
    let records = await this.list.run({
      outcome: this.activeFilter,
      page: this.currentPage,
    });
    if (!records || isDestroying(this) || isDestroyed(this)) {
      return;
    }
    let runs = await this.findRuns(this.list.items.map((item) => item.stepId));
    if (token === this.loadToken && !isDestroying(this) && !isDestroyed(this)) {
      this.runs = runs;
    }
  }

  /**
   * The run of each step: one query for the steps (run id), one for the runs (workflow id). When either fails the
   * rows show without a link.
   *
   * @method findRuns
   * @param {Array} stepIds
   * @return {Promise<Object>} `{ workflowId, runId }` by step id
   * @protected
   */
  async findRuns(stepIds) {
    try {
      let stepQuery = anyOfIds('Workflowrunstep', stepIds);
      if (!stepQuery) {
        return {};
      }
      let steps = (
        await this.store.query('workflowrunstep', stepQuery)
      ).slice();
      let runQuery = anyOfIds(
        'Workflowrun',
        steps.map((step) => step.runId),
      );
      if (!runQuery) {
        return {};
      }
      let workflows = Object.fromEntries(
        (await this.store.query('workflowrun', runQuery))
          .slice()
          .map((run) => [String(run.id), run.workflowId]),
      );
      let result = {};
      for (let step of steps) {
        if (workflows[String(step.runId)]) {
          result[String(step.id)] = {
            workflowId: workflows[String(step.runId)],
            runId: step.runId,
          };
        }
      }
      return result;
    } catch {
      return {};
    }
  }

  @action
  changeFilter(outcome) {
    this.urlState.set({ outcome, page: 1 });
  }

  @action
  changeOffset(offset) {
    this.urlState.set({ page: Math.floor(offset / this.pageSize) + 1 });
  }

  @action
  retry() {
    this.load();
  }
}
