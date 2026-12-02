/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import { hashSettled } from 'rsvp';
import { service } from '@ember/service';
import { toArray } from 'prometheus/utils/array/to-array';
import UrlState from 'prometheus/utils/state/url-state';
import { CALENDAR_PARAMS } from 'prometheus/utils/calendar/url-params';

/**
 * The project calendar. The view, date and search live in the URL without refreshing the route; the
 * controller loads the issues and milestones of the visible range and reloads them when it changes.
 *
 * @class Calendar
 * @namespace Prometheus.Routes
 * @module App.Project
 * @extends AppRoute
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class CalendarRoute extends App {
    /**
     * The view, date and search params; changing them does not refresh the route.
     *
     * @property queryParams
     * @type Object
     */
    queryParams = UrlState.queryParamsConfig(CALENDAR_PARAMS);

    /**
     * The ezSearch schema builder.
     *
     * @property querySchema
     * @type Ember.Service
     */
    @service('query-schema') querySchema;

    /**
     * The saved searches loader.
     *
     * @property savedSearch
     * @type Ember.Service
     */
    @service('saved-search') savedSearch;

    /**
     * The search schema and saved searches of the project, kept for the visit.
     *
     * @property searchData
     * @type Object
     * @private
     */
    searchData = null;

    /**
     * The open milestones of the edit sheet, kept for the visit.
     *
     * @property editOptions
     * @type Object
     * @private
     */
    editOptions = null;

    /**
     * Loads the ezSearch schema and the saved searches of the issues once per visit; a failure only drops the search.
     *
     * @method afterModel
     * @return {Promise}
     */
    async afterModel() {
        let projectId = this.trackedProject.getProjectId();
        await Promise.all([this.loadEditOptions(projectId), this.loadSearchData(projectId)]);
    }

    /**
     * Loads the ezSearch schema and the saved searches once per project; a failure only drops the search.
     *
     * @method loadSearchData
     * @param {String} projectId
     * @return {Promise}
     * @private
     */
    async loadSearchData(projectId) {
        if (this.searchData?.projectId === projectId) {
            return;
        }
        let results = await hashSettled({
            schema: this.querySchema.load('Issue', { projectId }),
            savedsearches: this.savedSearch.load('issue', projectId)
        });
        if (results.schema.state === 'rejected') {
            this.errorManager.handleError(results.schema.reason, { moduleName: 'issue' });
        }
        if (results.savedsearches.state === 'rejected') {
            this.errorManager.handleError(results.savedsearches.reason, { moduleName: 'savedsearch' });
        }
        let failed = results.schema.state === 'rejected' || results.savedsearches.state === 'rejected';
        this.searchData = {
            // a failed load is not cached, so the next refresh retries it
            projectId: failed ? null : projectId,
            schema: results.schema.state === 'fulfilled' ? results.schema.value : null,
            savedsearches: results.savedsearches.state === 'fulfilled' ? results.savedsearches.value : []
        };
    }

    /**
     * Loads the open milestones the edit sheet offers, once per visit (as the Gantt loads them). A failure only leaves the sheet's list empty.
     *
     * @method loadEditOptions
     * @param {String} projectId
     * @return {Promise}
     * @private
     */
    async loadEditOptions(projectId) {
        if (this.editOptions?.projectId === projectId) {
            return;
        }
        let milestones = [];
        let failed = false;
        try {
            milestones = toArray(
                await this.store.query('milestone', {
                    query: `((Milestone.projectId : ${projectId}) AND ((Milestone.status : in_progress) OR (Milestone.status : planned)))`,
                    sort: 'Milestone.startDate',
                    order: 'ASC',
                    limit: -1
                })
            );
        } catch (error) {
            failed = true;
            this.errorManager.handleError(error, { moduleName: 'milestone' });
        }
        // a failed load is not cached, so the next visit retries it
        this.editOptions = { projectId: failed ? null : projectId, milestones };
    }

    /**
     * Loads the visible range of the project, its ticked shared calendars and the list of the workspace's other
     * projects (not their issues).
     *
     * @method setupController
     * @param {Prometheus.Controllers.AppProjectCalendarController} controller
     * @private
     */
    setupController(controller) {
        controller.querySchema = this.searchData?.schema ?? null;
        controller.savedsearches = this.searchData?.savedsearches ?? [];
        controller.milestones = this.editOptions?.milestones ?? [];
        controller.load();
        controller.loadWorkspaceProjects();
    }

    /**
     * Leaving the route (or switching project) puts the params back to their defaults and drops the loaded
     * range, so the next visit starts clean.
     *
     * @method resetController
     * @param {Prometheus.Controllers.AppProjectCalendarController} controller
     * @param {Boolean} isExiting
     * @param {Transition} transition
     * @private
     */
    resetController(controller, isExiting, transition) {
        super.resetController(controller, isExiting, transition);
        UrlState.resetController(controller);
        controller.reset();
        if (isExiting) {
            this.searchData = null;
            this.editOptions = null;
        }
    }
}
