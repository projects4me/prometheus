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
import { STUCK_VIEWS, STUCK_PAGE_SIZE, buildStuckRequest, anyOfIds } from 'prometheus/utils/workspace/stuck-runs';

export const SEARCH_PARAMS = {
    view: { default: 'failed', type: 'string' },
    page: { default: 1, type: 'number', resetOnChange: true }
};

/**
 * The controller of the Stuck runs tab: the failed or overdue runs of the workspace, one page at a time, with the
 * workflow, project and run each row names.
 *
 * @class WorkspaceRunsController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends AppController
 */
export default class WorkspaceRunsController extends AppController {
    @service store;
    @service intl;

    queryParams = ['view', 'page'];
    view = 'failed';
    page = 1;

    /**
     * What the rows name besides the attention row: workflows, projects and runs by id
     *
     * @property lookups
     * @type Object
     */
    @tracked lookups = { workflows: {}, projects: {}, runs: {} };

    pageSize = STUCK_PAGE_SIZE;

    constructor() {
        super(...arguments);
        this.urlState = new UrlState(this, { schema: SEARCH_PARAMS, routeName: 'app.workspace.runs' });
        this.list = new ListLoader({
            store: this.store,
            modelName: 'runattention',
            pageSize: this.pageSize,
            owner: this,
            buildRequest: (values) => buildStuckRequest(this.model?.workspace?.id, values)
        });
        this.urlState.onChange(() => this.load());
    }

    /**
     * The view in use, `failed` unless the URL names another known one
     *
     * @property activeView
     * @type String
     */
    get activeView() {
        return STUCK_VIEWS.includes(this.view) ? this.view : STUCK_VIEWS[0];
    }

    get currentPage() {
        return Math.max(1, Number(this.page) || 1);
    }

    get offset() {
        return (this.currentPage - 1) * this.pageSize;
    }

    get viewOptions() {
        return STUCK_VIEWS.map((value) => ({ value, label: this.intl.t(`views.app.workspace.runs.views.${value}`) }));
    }

    get columns() {
        let columns = ['workflow', 'project', 'record', 'reason', 'since', 'deadline'];
        return columns.map((key) => ({ key, label: this.intl.t(`views.app.workspace.runs.columns.${key}`) }));
    }

    /**
     * The rows of the page with what each names
     *
     * @property rows
     * @type Object[]
     */
    get rows() {
        let { workflows, projects, runs } = this.lookups;
        return this.list.items.map((item) => ({
            id: item.id,
            runId: item.runId,
            workflowId: item.workflowId,
            reason: item.reason,
            since: item.since,
            deadline: item.deadline,
            workflow: workflows[item.workflowId],
            project: projects[item.projectId],
            run: runs[item.runId]
        }));
    }

    get emptyMessageKey() {
        return `views.app.workspace.runs.empty${this.activeView === 'failed' ? 'Failed' : 'Overdue'}`;
    }

    /**
     * Loads the first page of the URL's view
     *
     * @method start
     */
    start() {
        if (this.model?.workspace?.id) {
            this.load();
        }
    }

    /**
     * Drops the list when the user leaves the tab
     *
     * @method stop
     */
    stop() {
        this.loadToken = (this.loadToken || 0) + 1;
        this.list.reset();
        this.lookups = { workflows: {}, projects: {}, runs: {} };
    }

    /**
     * Loads the page and then the records its rows name
     *
     * @method load
     * @return {Promise}
     */
    @action
    async load() {
        if (!this.model?.workspace?.id) {
            return;
        }
        let token = (this.loadToken = (this.loadToken || 0) + 1);
        let records = await this.list.run({ view: this.activeView, page: this.currentPage });
        if (!records || isDestroying(this) || isDestroyed(this)) {
            return;
        }
        let items = this.list.items;
        let [workflows, projects, runs] = await Promise.all([
            this.byId('workflow', 'Workflow', items.map((item) => item.workflowId)),
            this.byId('project', 'Project', items.map((item) => item.projectId)),
            this.byId('workflowrun', 'Workflowrun', items.map((item) => item.runId))
        ]);
        if (token === this.loadToken && !isDestroying(this) && !isDestroyed(this)) {
            this.lookups = { workflows, projects, runs };
        }
    }

    /**
     * The records with these ids keyed by id; empty when the query fails, the rows then show without names
     *
     * @method byId
     * @param {String} modelName
     * @param {String} entity
     * @param {Array} ids
     * @return {Promise<Object>}
     * @protected
     */
    async byId(modelName, entity, ids) {
        let options = anyOfIds(entity, ids);
        if (!options) {
            return {};
        }
        try {
            let records = await this.store.query(modelName, options);
            return Object.fromEntries(records.slice().map((record) => [String(record.id), record]));
        } catch {
            return {};
        }
    }

    @action
    changeView(view) {
        this.urlState.set({ view, page: 1 });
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
