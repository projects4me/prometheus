/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { action } from '@ember/object';
import { service } from '@ember/service';
import AppController from 'prometheus/controllers/app';
import ListLoader from 'prometheus/utils/state/list-loader';
import UrlState from 'prometheus/utils/state/url-state';
import {
  INBOX_FILTERS,
  LOG_PAGE_SIZE,
  buildInboxRequest,
} from 'prometheus/utils/workspace/connection-logs';

export const SEARCH_PARAMS = {
  status: { default: 'all', type: 'string' },
  page: { default: 1, type: 'number', resetOnChange: true },
};

/**
 * The controller of the Inbox tab: the webhooks the connection received, newest first, one page at a time.
 *
 * @class WorkspaceConnectionInboxController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends AppController
 */
export default class WorkspaceConnectionInboxController extends AppController {
  @service store;
  @service intl;

  queryParams = ['status', 'page'];
  status = 'all';
  page = 1;

  pageSize = LOG_PAGE_SIZE;

  constructor() {
    super(...arguments);
    this.urlState = new UrlState(this, {
      schema: SEARCH_PARAMS,
      routeName: 'app.workspace.connection.inbox',
    });
    this.list = new ListLoader({
      store: this.store,
      modelName: 'integrationinbox',
      pageSize: this.pageSize,
      owner: this,
      buildRequest: (values) =>
        buildInboxRequest(this.model?.connection?.id, values),
    });
    this.urlState.onChange(() => this.load());
  }

  get activeFilter() {
    return INBOX_FILTERS.includes(this.status) ? this.status : INBOX_FILTERS[0];
  }

  get currentPage() {
    return Math.max(1, Number(this.page) || 1);
  }

  get offset() {
    return (this.currentPage - 1) * this.pageSize;
  }

  get filterOptions() {
    return INBOX_FILTERS.map((value) => ({
      value,
      label: this.intl.t(
        `views.app.integration.connection.inbox.filters.${value}`,
      ),
    }));
  }

  get columns() {
    let columns = [
      { key: 'eventType', role: 'main' },
      { key: 'deliveryId', role: 'lo' },
      { key: 'status' },
      { key: 'receivedAt' },
    ];
    return columns.map((column) => ({
      ...column,
      label: this.intl.t(
        `views.app.integration.connection.inbox.columns.${column.key}`,
      ),
    }));
  }

  start() {
    if (this.model?.connection?.id) {
      this.load();
    }
  }

  stop() {
    this.list.reset();
  }

  @action
  load() {
    if (!this.model?.connection?.id) {
      return;
    }
    return this.list.run({ status: this.activeFilter, page: this.currentPage });
  }

  @action
  changeFilter(status) {
    this.urlState.set({ status, page: 1 });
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
