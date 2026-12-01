/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PrometheusController from 'prometheus/controllers/prometheus';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import UrlState from 'prometheus/utils/state/url-state';
import AsyncResource from 'prometheus/utils/state/async-resource';
import { toArray } from 'prometheus/utils/array/to-array';
import { CALENDAR_PARAMS } from 'prometheus/utils/calendar/url-params';
import { DEFAULT_VIEW, normalizeView, toCalendarDate, today, visibleRange } from 'prometheus/utils/calendar/range';
import { calendarEvents } from 'prometheus/utils/calendar/events';
import { issueRangeQuery, milestoneRangeQuery } from 'prometheus/utils/calendar/queries';

/**
 * The calendar page's state: the view and date from the URL, the visible range they give, and the issues
 * and milestones of that range, reloaded when the range or the search changes.
 *
 * @class AppProjectCalendarController
 * @namespace Prometheus.Controllers
 * @module App.Project
 * @extends Prometheus
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class AppProjectCalendarController extends PrometheusController {
    /**
     * @property queryParams
     * @type Array
     */
    queryParams = Object.keys(CALENDAR_PARAMS);

    /**
     * The view in the URL, `month` by default.
     *
     * @property view
     * @type String
     */
    @tracked view = DEFAULT_VIEW;

    /**
     * The date in the URL (`YYYY-MM-DD`); empty for today.
     *
     * @property date
     * @type String
     */
    @tracked date = '';

    /**
     * The active search in the URL, in Gaia's query syntax.
     *
     * @property query
     * @type String
     */
    @tracked query = '';

    /**
     * The typed URL state of the view, date and search.
     *
     * @property urlState
     * @type UrlState
     */
    urlState = new UrlState(this, { schema: CALENDAR_PARAMS, routeName: 'app.project.calendar' });

    /**
     * The issues and milestones of the visible range: `{ issues, milestones }`. The newest load wins; an
     * error stays in `calendar.error` for the page's error state.
     *
     * @property calendar
     * @type AsyncResource
     */
    calendar = new AsyncResource({ owner: this, load: (request) => this.loadRange(request) });

    constructor() {
        super(...arguments);
        this.urlState.onChange(() => this.load());
    }

    /**
     * The view the page shows: the one in the URL when it is valid, otherwise `month`.
     *
     * @property activeView
     * @type String
     */
    get activeView() {
        return normalizeView(this.urlState.values.view);
    }

    /**
     * The date the page shows: the one in the URL when it is a valid date, otherwise today.
     *
     * @property activeDate
     * @type String
     */
    get activeDate() {
        return toCalendarDate(this.urlState.values.date) ?? today();
    }

    /**
     * The first and last day the view shows: `{ view, date, first, last }`.
     *
     * @property range
     * @type Object
     */
    get range() {
        return visibleRange(this.activeView, this.activeDate);
    }

    /**
     * The events of the loaded range, in date order (see `utils/calendar/events`).
     *
     * @property events
     * @type Array
     */
    get events() {
        return calendarEvents(this.calendar.value ?? {}, { projectCode: this.trackedProject.shortCode ?? null });
    }

    /**
     * Whether the range is loading.
     *
     * @property isLoading
     * @type Boolean
     */
    get isLoading() {
        return this.calendar.isLoading;
    }

    /**
     * The error of the newest load, null when it succeeded.
     *
     * @property loadError
     * @type Object
     */
    get loadError() {
        return this.calendar.error;
    }

    /**
     * Loads the issues and milestones of the visible range of the tracked project, unless the newest load
     * already covers the same project, range and search and did not fail.
     *
     * @method load
     * @return {Promise}
     */
    load() {
        let { first, last } = this.range;
        let request = {
            projectId: this.trackedProject.getProjectId(),
            first,
            last,
            search: this.urlState.values.query
        };
        let previous = this.calendar.hasParams ? this.calendar.params : null;
        if (previous && !this.calendar.error && sameRequest(previous, request)) {
            return Promise.resolve(this.calendar.value);
        }
        return this.calendar.run(request);
    }

    /**
     * Loads the range's issues and milestones together. A failure goes through the error manager (expired
     * session, no access) and is then thrown again so `calendar` keeps it.
     *
     * @method loadRange
     * @param {Object} request `{ projectId, first, last, search }`
     * @return {Promise<Object>} `{ issues, milestones }`
     * @private
     */
    async loadRange({ projectId, first, last, search }) {
        let range = { first, last };
        try {
            let [issues, milestones] = await Promise.all([
                this.store.query('issue', issueRangeQuery(projectId, range, search)),
                this.store.query('milestone', milestoneRangeQuery(projectId, range))
            ]);
            return { issues: toArray(issues), milestones: toArray(milestones) };
        } catch (error) {
            this.errorManager.handleLoadError(error, { moduleName: 'issue' });
            throw error;
        }
    }

    /**
     * Clears the loaded range, so the next visit loads again.
     *
     * @method reset
     */
    reset() {
        this.calendar.reset();
    }

    /**
     * Shows another view.
     *
     * @method setView
     * @param {String} view `month`, `week` or `day`
     */
    @action setView(view) {
        this.urlState.set({ view: normalizeView(view) });
    }

    /**
     * Shows another date; today clears the param.
     *
     * @method setDate
     * @param {String} date `YYYY-MM-DD`
     */
    @action setDate(date) {
        let day = toCalendarDate(date);
        this.urlState.set({ date: !day || day === today() ? '' : day });
    }

    /**
     * Loads the range again after an error.
     *
     * @method retry
     * @return {Promise}
     */
    @action retry() {
        return this.calendar.retry();
    }
}

/**
 * Whether two load requests ask for the same project, range and search.
 */
function sameRequest(a, b) {
    return a.projectId === b.projectId && a.first === b.first && a.last === b.last && a.search === b.search;
}
