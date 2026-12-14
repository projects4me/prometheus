/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import AppController from 'prometheus/controllers/app';

/**
 * The controller of the Agents tab of the workspace Settings: the columns and paging of its four boxes.
 *
 * @class WorkspaceSettingsAgentsController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends AppController
 */
export default class WorkspaceSettingsAgentsController extends AppController {
    @service intl;

    queryParams = ['agentsPage', 'workflowsPage', 'toolserversPage', 'skillsPage'];

    @tracked agentsPage = 1;
    @tracked workflowsPage = 1;
    @tracked toolserversPage = 1;
    @tracked skillsPage = 1;

    /**
     * The number of rows on a page of a box, set by the route
     *
     * @property pageSize
     * @type Number
     */
    pageSize = 10;

    /**
     * The loaded page of each box ({ rows, hasNext, error }), set by the route
     */
    @tracked agents = { rows: [], hasNext: false, error: null };
    @tracked workflows = { rows: [], hasNext: false, error: null };
    @tracked toolservers = { rows: [], hasNext: false, error: null };
    @tracked skills = { rows: [], hasNext: false, error: null };

    /**
     * Builds the columns of a box from the translation keys of the tab.
     *
     * @method columnsOf
     * @param {String} box
     * @param {String[]} keys
     * @return {Object[]}
     * @protected
     */
    columnsOf(box, keys) {
        return keys.map((key) => ({ key, label: this.intl.t(`views.app.workspace.settings.agents.${box}.${key}`) }));
    }

    get agentColumns() {
        return this.columnsOf('agents', ['name', 'model', 'runtime', 'status']);
    }

    get workflowColumns() {
        return this.columnsOf('workflows', ['name', 'status', 'version']);
    }

    get toolserverColumns() {
        return this.columnsOf('toolservers', ['name', 'kind', 'refreshed', 'error']);
    }

    get skillColumns() {
        return this.columnsOf('skills', ['name', 'description', 'version']);
    }

    /**
     * The offset of the first row of a box's shown page, for AppUi::Pager
     *
     * @method offsetOf
     * @param {String} box
     * @return {Number}
     */
    offsetOf(box) {
        return (Math.max(1, Number(this[`${box}Page`]) || 1) - 1) * this.pageSize;
    }

    get agentsOffset() { return this.offsetOf('agents'); }
    get workflowsOffset() { return this.offsetOf('workflows'); }
    get toolserversOffset() { return this.offsetOf('toolservers'); }
    get skillsOffset() { return this.offsetOf('skills'); }

    /**
     * Shows the page of a box that starts at the offset AppUi::Pager asks for.
     *
     * @method changeOffset
     * @param {String} box
     * @param {Number} offset
     */
    @action
    changeOffset(box, offset) {
        this[`${box}Page`] = Math.floor(offset / this.pageSize) + 1;
    }
}
