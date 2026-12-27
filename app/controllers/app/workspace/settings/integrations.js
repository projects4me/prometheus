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
import { INTEGRATIONS_PAGE_SIZE, buildConnectionsRequest, findConnector } from 'prometheus/utils/workspace/integrations';

export const SEARCH_PARAMS = {
    page: { default: 1, type: 'number' }
};

/**
 * The controller of the Integrations tab of the workspace Settings: one page of the workspace's connections, each
 * with the name of its connector from the catalog.
 *
 * @class WorkspaceSettingsIntegrationsController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends AppController
 */
export default class WorkspaceSettingsIntegrationsController extends AppController {
    @service store;
    @service intl;
    @service acl;

    queryParams = ['page'];
    page = 1;

    /**
     * The connector catalog; empty until it loads or when it fails, the rows then show the connector key
     *
     * @property connectors
     * @type Object[]
     */
    @tracked connectors = [];

    /**
     * Where the catalog is: `loading`, `ready` or `error`
     *
     * @property connectorsState
     * @type String
     */
    @tracked connectorsState = 'loading';

    /**
     * Whether the New connection modal is open
     *
     * @property showNew
     * @type Boolean
     */
    @tracked showNew = false;

    pageSize = INTEGRATIONS_PAGE_SIZE;

    constructor() {
        super(...arguments);
        this.urlState = new UrlState(this, { schema: SEARCH_PARAMS, routeName: 'app.workspace.settings.integrations' });
        this.list = new ListLoader({
            store: this.store,
            modelName: 'integrationconnection',
            pageSize: this.pageSize,
            owner: this,
            buildRequest: (values) => buildConnectionsRequest(this.model?.workspace?.id, values)
        });
        this.urlState.onChange(() => this.load());
    }

    /**
     * Whether the user may add a connection
     *
     * @property canCreate
     * @type Boolean
     */
    get canCreate() {
        return this.acl.checkAccess('integrationconnection.create');
    }

    get currentPage() {
        return Math.max(1, Number(this.page) || 1);
    }

    get offset() {
        return (this.currentPage - 1) * this.pageSize;
    }

    get columns() {
        return [
            { key: 'name', role: 'main' },
            { key: 'connector' },
            { key: 'status' },
            { key: 'circuit', role: 'lo' },
            { key: 'failureStreak', role: 'lo' },
            { key: 'modified' }
        ].map((column) => ({ ...column, label: this.intl.t(`views.app.workspace.settings.integrations.columns.${column.key}`) }));
    }

    /**
     * The rows of the page, each with its connector from the catalog
     *
     * @property rows
     * @type Object[]
     */
    get rows() {
        let connectors = this.connectors;
        return this.list.items.map((connection) => ({
            connection,
            connector: findConnector(connectors, connection)
        }));
    }

    /**
     * Loads the first page of the URL and the catalog
     *
     * @method start
     */
    start() {
        if (this.model?.workspace?.id) {
            this.load();
            this.loadConnectors();
        }
    }

    /**
     * Drops the list when the user leaves the tab
     *
     * @method stop
     */
    stop() {
        this.list.reset();
        this.connectors = [];
        this.connectorsState = 'loading';
        this.showNew = false;
    }

    @action
    load() {
        if (!this.model?.workspace?.id) {
            return Promise.resolve();
        }
        return this.list.run({ page: this.currentPage });
    }

    /**
     * Loads the connector catalog (again on retry). A failure leaves it empty and flags the state, so the New
     * connection modal can offer a retry.
     *
     * @method loadConnectors
     * @return {Promise}
     */
    @action
    async loadConnectors() {
        this.connectorsState = 'loading';
        try {
            let records = await this.store.findAll('integrationconnector', { reload: true });
            if (!isDestroying(this) && !isDestroyed(this)) {
                this.connectors = records.slice();
                this.connectorsState = 'ready';
            }
        } catch {
            // the rows fall back to the connector key
            if (!isDestroying(this) && !isDestroyed(this)) {
                this.connectorsState = 'error';
            }
        }
    }

    @action
    openNew() {
        this.showNew = true;
    }

    @action
    closeNew() {
        this.showNew = false;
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
