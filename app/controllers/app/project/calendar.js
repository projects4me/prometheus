/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ProjectRelated from 'prometheus/controllers/prometheus/projectrelated';
import { action } from '@ember/object';
import { inject as controller } from '@ember/controller';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import UrlState from 'prometheus/utils/state/url-state';
import AsyncResource from 'prometheus/utils/state/async-resource';
import { toArray } from 'prometheus/utils/array/to-array';
import { CALENDAR_PARAMS, formatAlso, parseAlso } from 'prometheus/utils/calendar/url-params';
import { DEFAULT_VIEW, VIEWS, addDays, normalizeView, toCalendarDate, today, visibleRange } from 'prometheus/utils/calendar/range';
import { calendarEvents, compareEvents, issueEventId } from 'prometheus/utils/calendar/events';
import { issueCreateSection } from 'prometheus/utils/issue/create-metadata';
import { issueRangeQuery, milestoneRangeQuery, workspaceProjectsQuery } from 'prometheus/utils/calendar/queries';
import SharedCalendars from 'prometheus/utils/calendar/shared-calendars';
import ListLoader from 'prometheus/utils/state/list-loader';
import { shiftIssueDates } from 'prometheus/utils/calendar/shift-dates';
import { DAY_SEGMENTS, defaultSegment, filterEvents, groupByStatus, partitionDay } from 'prometheus/utils/calendar/day-groups';
import { eventTotals } from 'prometheus/utils/calendar/counts';
import { formatCalendarDate } from 'prometheus/utils/calendar/format-date';

/**
 * The rows of a page of the shared calendars list.
 */
const WORKSPACE_PAGE_SIZE = 20;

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
export default class AppProjectCalendarController extends ProjectRelated {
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
     * The saved search in the URL.
     *
     * @property searchId
     * @type String
     */
    @tracked searchId = '';

    /**
     * The ticked shared calendars in the URL: project codes joined with commas.
     *
     * @property also
     * @type String
     */
    @tracked also = '';

    /**
     * The day whose panel is open, in the URL (`YYYY-MM-DD`); empty for none.
     *
     * @property day
     * @type String
     */
    @tracked day = '';

    /**
     * The id of the issue open from the day panel, in the URL; empty for none.
     *
     * @property issue
     * @type String
     */
    @tracked issue = '';

    /**
     * Whether the Calendars sheet (the shared calendars list below 1180px) is open.
     *
     * @property calendarsOpen
     * @type Boolean
     */
    @tracked calendarsOpen = false;

    /**
     * The ezSearch schema of the issues, set by the route; null when it failed to load.
     *
     * @property querySchema
     * @type Object
     */
    @tracked querySchema = null;

    /**
     * The saved searches of the project's issues, set by the route.
     *
     * @property savedsearches
     * @type Array
     */
    @tracked savedsearches = [];

    /**
     * The viewport service: at 860px or less the agenda replaces the grid.
     *
     * @property viewport
     * @type Ember.Service
     */
    @service viewport;

    /**
     * The router, to open an issue.
     *
     * @property router
     * @type Ember.Service
     */
    @service router;

    /**
     * The toasts service, for the progress and result of a drag's save.
     *
     * @property toasts
     * @type Ember.Service
     */
    @service toasts;

    /**
     * The ids of the events whose dragged dates are being saved; they show a saving state and can't be dragged.
     *
     * @property savingEventIds
     * @type Set
     */
    @tracked savingEventIds = new Set();

    /**
     * The validation metadata of the fields of the Add Issue dialog.
     *
     * @property metadata
     * @type Object
     * @protected
     */
    metadata = { sections: [issueCreateSection(this.intl)] };

    /**
     * The project controller, for the members the edit sheet offers.
     *
     * @property projectController
     * @type Ember.Controller
     */
    @controller('app.project') projectController;

    /**
     * The project's open milestones (planned or in progress), set by the route, for the edit sheet.
     *
     * @property milestones
     * @type Array
     */
    @tracked milestones = [];

    /**
     * The segment of the day panel (`due`, `starts`, `ongoing`); empty until chosen, so the panel picks its default.
     *
     * @property daySegment
     * @type String
     */
    @tracked daySegment = '';

    /**
     * The filter text of the day panel; it survives while an issue is open from the day.
     *
     * @property dayFilter
     * @type String
     */
    @tracked dayFilter = '';

    /**
     * The issue whose edit sheet is open, or null.
     *
     * @property editIssue
     * @type Prometheus.Models.Issue|null
     */
    @tracked editIssue = null;

    /**
     * The views of the segmented group.
     *
     * @property views
     * @type Array
     */
    views = VIEWS;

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

    /**
     * The issues of the visible range of each ticked project of the workspace (see `utils/calendar/shared-calendars`).
     *
     * @property shared
     * @type SharedCalendars
     */
    shared = new SharedCalendars({
        store: this.store,
        owner: this,
        // No module name: a project the user can't read fails only its own row, never the page
        onError: (error) => this.errorManager.handleLoadError(error)
    });

    /**
     * One page of the other projects of the workspace, for the shared calendars list. It never loads their issues.
     *
     * @property workspaceProjects
     * @type ListLoader
     */
    workspaceProjects = new ListLoader({
        store: this.store,
        modelName: 'project',
        pageSize: WORKSPACE_PAGE_SIZE,
        owner: this,
        buildRequest: ({ workspaceId, projectId, page }) => workspaceProjectsQuery(workspaceId, projectId, page)
    });

    constructor() {
        super(...arguments);
        this.setupSchema();
        this.urlState.onChange(() => this.load());
    }

    /**
     * The view the page shows: the one in the URL when it is valid, otherwise `week`. The agenda
     * (phone and tablet) lists a whole month, so there it is always `month`.
     *
     * @property activeView
     * @type String
     */
    get activeView() {
        if (this.useAgenda) {
            return 'month';
        }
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
        let events = calendarEvents(this.calendar.value ?? {}, { projectCode: this.trackedProject.shortCode ?? null, issuesEditable: true });
        let saving = this.savingEventIds;
        if (saving.size) {
            events = events.map((event) => (saving.has(event.id) ? { ...event, saving: true } : event));
        }
        let shared = this.shared.events;
        return shared.length ? [...events, ...shared].sort(compareEvents) : events;
    }

    /**
     * The issues and milestones of the loaded events, for the toolbar: `{ issues, milestones }`.
     *
     * @property totals
     * @type Object
     */
    get totals() {
        return eventTotals(this.events);
    }

    /**
     * The workspace of this project, null when it is in none (then the list shows only this project).
     *
     * @property workspaceId
     * @type String|null
     */
    get workspaceId() {
        let project = this.trackedProject.getProject();
        // The attribute, or the id of the workspace relationship (as services/workspace-projects reads it)
        return project?.workspaceId || (typeof project?.belongsTo === 'function' ? project.belongsTo('workspace').id() : null) || null;
    }

    /**
     * The ticked shared calendars: the project codes of `also`, without this project's code.
     *
     * @property alsoCodes
     * @type Array
     */
    get alsoCodes() {
        return parseAlso(this.urlState.values.also, [this.trackedProject.shortCode]);
    }

    /**
     * This project, first in the shared calendars list: `{ name, code }`.
     *
     * @property ownCalendar
     * @type Object
     */
    get ownCalendar() {
        let project = this.trackedProject.getProject();
        return { name: project?.name ?? '', code: String(this.trackedProject.shortCode ?? project?.shortCode ?? '').toUpperCase() };
    }

    /**
     * The rows of the shared calendars list, `{ code, name, checked, failed }`: the ticked projects that are not
     * on the loaded page first (so they can be unticked), then the page.
     *
     * @property calendarRows
     * @type Array
     */
    get calendarRows() {
        let ticked = this.alsoCodes;
        let failed = this.shared.failedCodes;
        let own = this.ownCalendar.code;
        let row = (code, name) => ({ code, name, checked: ticked.includes(code), failed: failed.includes(code) });
        let page = this.workspaceProjects.items
            .map((project) => ({ code: String(project.shortCode ?? '').toUpperCase(), name: project.name }))
            .filter((project) => project.code && project.code !== own);
        let onPage = page.map((project) => project.code);
        let offPage = ticked.filter((code) => !onPage.includes(code)).map((code) => row(code, this.shared.projectOf(code)?.name ?? code));
        return [...offPage, ...page.map((project) => row(project.code, project.name))];
    }

    /**
     * The page of the shared calendars list, as the pager takes it: `{ offset, limit, hasMore, count }`.
     *
     * @property calendarsPage
     * @type Object
     */
    get calendarsPage() {
        let page = Number(this.workspaceProjects.params?.page) || 1;
        return {
            offset: (page - 1) * WORKSPACE_PAGE_SIZE,
            limit: WORKSPACE_PAGE_SIZE,
            hasMore: this.workspaceProjects.hasNext,
            count: this.workspaceProjects.items.length
        };
    }

    /**
     * Whether the newest page of the shared calendars list failed to load.
     *
     * @property calendarsListError
     * @type Boolean
     */
    get calendarsListError() {
        return Boolean(this.workspaceProjects.error);
    }

    /**
     * How many calendars the page shows: this project and the ticked ones, for the Calendars button.
     *
     * @property calendarCount
     * @type Number
     */
    get calendarCount() {
        return this.alsoCodes.length + 1;
    }

    /**
     * The project's issue statuses the edit sheet offers.
     *
     * @property statuses
     * @type Array
     */
    get statuses() {
        return this.projectController.issueStatuses ?? [];
    }

    /**
     * The names of the project's issue statuses in the order set in Settings: the order of the day popover's groups.
     *
     * @property statusOrder
     * @type Array
     */
    get statusOrder() {
        return [...toArray(this.statuses)].sort((a, b) => a.sortOrder - b.sortOrder).map((status) => status.name);
    }

    /**
     * The members the edit sheet offers as assignees.
     *
     * @property members
     * @type Array
     */
    get members() {
        return this.projectController.members ?? [];
    }

    /**
     * The title of the visible period: "November 2026", "9 – 15 Nov 2026" or "Wed 11 Nov 2026".
     *
     * @property rangeTitle
     * @type String
     */
    get rangeTitle() {
        let { view, date, first, last } = this.range;
        let format = (day, options) =>
            new Intl.DateTimeFormat(this.intl.primaryLocale, { ...options, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
        if (view === 'month') {
            return format(date, { month: 'long', year: 'numeric' });
        }
        if (view === 'day') {
            return format(date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
        }
        let sameMonth = first.slice(0, 7) === last.slice(0, 7);
        let start = format(first, sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'short' });
        return `${start} – ${format(last, { day: 'numeric', month: 'short', year: 'numeric' })}`;
    }

    /**
     * The day whose panel is open (`YYYY-MM-DD`), or null; a malformed `day` in the URL counts as none.
     *
     * @property openDayDate
     * @type String|null
     */
    get openDayDate() {
        return toCalendarDate(this.urlState.values.day) ?? null;
    }

    /**
     * The id of the issue open from the day panel, or null; anything but the id of an issue of the open day counts
     * as none (a mistyped link, another project's issue).
     *
     * @property openIssueId
     * @type String|null
     */
    get openIssueId() {
        let id = String(this.urlState.values.issue ?? '');
        return id && this.dayEvents.some((event) => event.kind !== 'milestone' && String(event.record?.id) === id) ? id : null;
    }

    /**
     * The events that cover the open day, in date order.
     *
     * @property dayEvents
     * @type Array
     */
    get dayEvents() {
        let day = this.openDayDate;
        return day ? this.events.filter((event) => event.start <= day && event.end >= day) : [];
    }

    /**
     * The open day as the panel's heading, e.g. "Thu 17 December".
     *
     * @property dayTitle
     * @type String
     */
    get dayTitle() {
        let day = this.openDayDate;
        return day ? formatCalendarDate(this.intl.primaryLocale || 'en-us', day, { weekday: 'short', day: 'numeric', month: 'long' }) : '';
    }

    /**
     * The "Back to <day>" label of the quick view: the day's title and its count.
     *
     * @property dayBackLabel
     * @type String
     */
    get dayBackLabel() {
        return this.intl.t('views.app.calendar.day.back', { title: this.dayTitle, count: this.dayEvents.length });
    }

    /**
     * The issue ids in the order the day panel lists them (shown segment, filter and status groups), for the quick
     * view's up and down; the same on a reload, as it is worked out from the URL state.
     *
     * @property dayOrder
     * @type Array
     */
    get dayOrder() {
        let parts = partitionDay(this.dayEvents, this.openDayDate);
        let segment = DAY_SEGMENTS.includes(this.daySegment) ? this.daySegment : defaultSegment(parts);
        return groupByStatus(filterEvents(parts[segment], this.dayFilter), this.statusOrder)
            .flatMap((group) => group.events)
            .filter((event) => event.kind !== 'milestone' && event.record?.id)
            .map((event) => String(event.record.id));
    }

    /**
     * Whether the agenda shows instead of the grid (860px or less).
     *
     * @property useAgenda
     * @type Boolean
     */
    get useAgenda() {
        return this.viewport.isPhone || this.viewport.isTablet;
    }

    /**
     * Whether the first load is still running: nothing is loaded yet to keep on screen.
     *
     * @property isFirstLoad
     * @type Boolean
     */
    get isFirstLoad() {
        return this.calendar.isLoading && !this.calendar.value;
    }

    /**
     * Whether the load finished and the range has no event.
     *
     * @property isEmpty
     * @type Boolean
     */
    get isEmpty() {
        return Boolean(this.calendar.value) && !this.calendar.isLoading && !this.loadError && this.events.length === 0;
    }

    /**
     * Whether the range is loading.
     *
     * @property isLoading
     * @type Boolean
     */
    get isLoading() {
        return this.calendar.isLoading || this.shared.isLoading;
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
        this.shared.sync(this.alsoCodes, { workspaceId: this.workspaceId, first, last, search: this.urlState.values.query });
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
        this.shared.reset();
        this.workspaceProjects.reset();
        this.calendarsOpen = false;
        this.editIssue = null;
        this.addIssueDefaults = null;
        this.daySegment = '';
        this.dayFilter = '';
        this.savingEventIds = new Set();
    }

    /**
     * Loads a page of the other projects of the workspace for the shared calendars list; nothing when the project
     * is in no workspace. Their issues load only when ticked.
     *
     * @method loadWorkspaceProjects
     * @param {Number} [page=1]
     * @return {Promise}
     */
    async loadWorkspaceProjects(page = 1) {
        let workspaceId = this.workspaceId;
        if (!workspaceId) {
            this.workspaceProjects.reset();
            return;
        }
        let projects = await this.workspaceProjects.run({ workspaceId, projectId: this.trackedProject.getProjectId(), page });
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.shared.remember(projects);
    }

    /**
     * Shows another page of the shared calendars list.
     *
     * @method changeCalendarsPage
     * @param {Number} offset the first row of the page
     * @return {Promise}
     */
    @action changeCalendarsPage(offset) {
        return this.loadWorkspaceProjects(Math.floor(Number(offset) / WORKSPACE_PAGE_SIZE) + 1);
    }

    /**
     * Loads the shared calendars list again after it failed.
     *
     * @method retryCalendars
     * @return {Promise}
     */
    @action retryCalendars() {
        return this.loadWorkspaceProjects(Number(this.workspaceProjects.params?.page) || 1);
    }

    /**
     * Ticks or unticks a shared calendar: the URL changes and the page loads or drops that project.
     *
     * @method toggleCalendar
     * @param {String} code the project code
     * @param {Boolean} checked
     */
    @action toggleCalendar(code, checked) {
        let codes = this.alsoCodes.filter((ticked) => ticked !== code);
        if (checked) {
            codes.push(code);
        }
        this.urlState.set({ also: formatAlso(codes) });
    }

    /**
     * Loads a shared calendar again after its load failed.
     *
     * @method retryCalendar
     * @param {String} code
     * @return {Promise}
     */
    @action retryCalendar(code) {
        return this.shared.retry(code);
    }

    /**
     * Opens the Calendars sheet.
     *
     * @method openCalendars
     */
    @action openCalendars() {
        this.calendarsOpen = true;
    }

    /**
     * Closes the Calendars sheet.
     *
     * @method closeCalendars
     */
    @action closeCalendars() {
        this.calendarsOpen = false;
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
     * Moves the date by a month, a week or a day, as the view says.
     *
     * @method step
     * @param {Number} direction `-1` for the previous period, `1` for the next
     */
    @action step(direction) {
        let { view, date } = this.range;
        if (view !== 'month') {
            this.setDate(addDays(date, direction * (view === 'week' ? 7 : 1)));
            return;
        }
        let [year, month, day] = date.split('-').map(Number);
        let target = new Date(Date.UTC(year, month - 1 + direction, 1));
        let lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
        let pad = (n) => String(n).padStart(2, '0');
        this.setDate(`${target.getUTCFullYear()}-${pad(target.getUTCMonth() + 1)}-${pad(Math.min(day, lastDay))}`);
    }

    /**
     * Jumps to today.
     *
     * @method goToday
     */
    @action goToday() {
        this.setDate(today());
    }

    /**
     * Runs a query from ezSearch; the range loads again with it ANDed in.
     *
     * @method applyQuery
     * @param {String} query The Gaia query, empty for none
     */
    @action applyQuery(query) {
        this.urlState.set({ query: query || '' });
    }

    /**
     * Marks a saved search as the active one, or clears the mark.
     *
     * @method selectSavedSearch
     * @param {Object|null} search The picked item or null
     */
    @action selectSavedSearch(search) {
        this.urlState.set({ searchId: search ? String(search.id) : '' });
    }

    /**
     * Opens an event: an issue opens in the edit sheet, a milestone opens the board on it, and a read-only
     * issue opens its issue page.
     *
     * @method openEvent
     * @param {Object} event The calendar event
     */
    @action openEvent(event) {
        if (event?.kind === 'milestone' && event.milestone?.id) {
            this.router.transitionTo('app.project.board', { queryParams: { milestone: event.milestone.id } });
            return;
        }
        if (event?.kind !== 'issue') {
            return;
        }
        let record = event.readOnly ? null : this.issueOf(event);
        if (record) {
            this.editIssue = record;
        } else if (event.number != null && event.shared && event.projectCode) {
            // An issue of a shared calendar opens in its own project
            this.router.transitionTo('app.project.issue.page', String(event.projectCode).toLowerCase(), event.number);
        } else if (event.number != null) {
            this.router.transitionTo('app.project.issue.page', event.number);
        }
    }

    /**
     * The loaded issue record of an issue event.
     *
     * @method issueOf
     * @param {Object} event
     * @return {Prometheus.Models.Issue|null}
     * @private
     */
    issueOf(event) {
        return (this.calendar.value?.issues ?? []).find((issue) => issueEventId(issue.id) === event.id) ?? null;
    }

    /**
     * Opens the day panel of a day (and closes an open issue).
     *
     * @method openDay
     * @param {String} date `YYYY-MM-DD`
     */
    @action openDay(date) {
        let day = toCalendarDate(date);
        if (!day) {
            return;
        }
        if (day !== this.openDayDate) {
            this.daySegment = '';
            this.dayFilter = '';
        }
        this.urlState.set({ day, issue: '' });
    }

    /**
     * Goes to the previous or next day in the panel; when that day is outside the visible range the range moves to it.
     *
     * @method stepDay
     * @param {Number} direction `-1` or `1`
     */
    @action stepDay(direction) {
        let day = this.openDayDate;
        if (!day) {
            return;
        }
        let target = addDays(day, direction);
        let { first, last } = this.range;
        this.daySegment = '';
        let values = { day: target, issue: '' };
        if (target < first || target > last) {
            values.date = target === today() ? '' : target;
        }
        this.urlState.set(values);
    }

    /**
     * Closes the day panel, and an issue open from it.
     *
     * @method closeDay
     */
    @action closeDay() {
        this.urlState.set({ day: '', issue: '' });
    }

    /**
     * Opens an issue of the day panel in the quick view, keeping the day.
     *
     * @method openIssueFromDay
     * @param {Object} event The calendar event; a milestone or an event without a record opens like on the other views
     */
    @action openIssueFromDay(event) {
        if (event?.kind === 'milestone') {
            this.openEvent(event);
            return;
        }
        let id = event?.record?.id;
        if (id) {
            this.urlState.set({ issue: String(id) });
        } else {
            this.openEvent(event);
        }
    }

    /**
     * Quick view previous / next: opens that issue, keeping the day.
     *
     * @method navigateDayIssue
     * @param {String} id
     */
    @action navigateDayIssue(id) {
        this.urlState.set({ issue: String(id) });
    }

    /**
     * Back from the issue to the day panel.
     *
     * @method backToDay
     */
    @action backToDay() {
        this.urlState.set({ issue: '' });
    }

    /**
     * Keeps the day panel's segment.
     *
     * @method setDaySegment
     * @param {String} name
     */
    @action setDaySegment(name) {
        this.daySegment = name;
    }

    /**
     * Keeps the day panel's filter text.
     *
     * @method setDayFilter
     * @param {String} text
     */
    @action setDayFilter(text) {
        this.dayFilter = text;
    }

    /**
     * Moves a dragged issue by a number of days, keeping its length, and saves it at once. A toast shows the
     * progress and the result; a failed save restores the issue's dates, so the event goes back.
     *
     * @method moveEvent
     * @param {Object} event The calendar event that was dragged
     * @param {Number} days The days to move, negative for earlier
     * @return {Promise}
     */
    @action async moveEvent(event, days) {
        let issue = event?.kind === 'issue' && !event.readOnly && !event.saving && !this.savingEventIds.has(event.id) ? this.issueOf(event) : null;
        let moved = issue && days ? shiftIssueDates({ startDate: issue.startDate, endDate: issue.endDate }, days) : null;
        if (!moved) {
            return;
        }
        let issueNumber = issue.issueNumber;
        let toast = this.toasts.show({ kind: 'info', text: this.intl.t('views.app.calendar.move.saving', { issueNumber }), duration: 0 });
        this.setSaving(event.id, true);
        try {
            issue.setProperties(moved);
            await issue.save();
            toast.update({ kind: 'success', text: this.intl.t('views.app.calendar.move.saved', { issueNumber, dates: this.datesText(issue) }) });
        } catch {
            issue.rollbackAttributes();
            toast.update({ kind: 'error', text: this.intl.t('views.app.calendar.move.failed', { issueNumber }) });
        } finally {
            this.setSaving(event.id, false);
        }
    }

    /**
     * Marks an event as being saved, or not.
     *
     * @method setSaving
     * @param {String} id The event id
     * @param {Boolean} saving
     * @private
     */
    setSaving(id, saving) {
        let ids = new Set(this.savingEventIds);
        if (saving) {
            ids.add(id);
        } else {
            ids.delete(id);
        }
        this.savingEventIds = ids;
    }

    /**
     * An issue's dates for a toast: "9 Dec 2026", or "9 Dec 2026 – 10 Dec 2026".
     *
     * @method datesText
     * @param {Prometheus.Models.Issue} issue
     * @return {String}
     * @private
     */
    datesText(issue) {
        let format = (day) => day && formatCalendarDate(this.intl.primaryLocale || 'en-us', day, { day: 'numeric', month: 'short', year: 'numeric' });
        let [start, end] = [issue.startDate, issue.endDate].map((value) => format(toCalendarDate(value)));
        return start && end && start !== end ? `${start} – ${end}` : (start ?? end);
    }

    /**
     * The defaults of the issue the Add Issue dialog creates, or null when it is closed: the day clicked is its
     * start and its end.
     *
     * @property addIssueDefaults
     * @type Object
     * @public
     */
    @tracked addIssueDefaults = null;

    /**
     * Opens the Add Issue dialog for a day.
     *
     * @method addIssue
     * @param {String} date `YYYY-MM-DD`
     * @action
     */
    @action addIssue(date) {
        // The dialog's status field is read-only: a new issue starts in the first status of the workflow
        let [status] = toArray(this.statuses).sort((a, b) => a.sortOrder - b.sortOrder);
        this.addIssueDefaults = { startDate: date, endDate: date, statusId: status?.id, status: status?.name };
    }

    /**
     * Closes the Add Issue dialog.
     *
     * @method closeAddIssue
     * @action
     */
    @action closeAddIssue() {
        this.addIssueDefaults = null;
    }

    /**
     * Adds the issue the dialog created to the calendar, so it shows without a reload.
     *
     * @method issueCreated
     * @param {Object} issue
     * @action
     */
    @action issueCreated(issue) {
        let value = this.calendar.value;
        if (value) {
            this.calendar.value = { ...value, issues: [...value.issues, issue] };
        }
    }

    /**
     * Closes the edit sheet; the event already shows what was saved.
     *
     * @method closeEditSheet
     */
    @action closeEditSheet() {
        this.editIssue = null;
    }

    /**
     * Goes from the edit sheet to the issue page.
     *
     * @method openIssuePage
     * @param {Prometheus.Models.Issue} issue
     */
    @action openIssuePage(issue) {
        this.editIssue = null;
        this.router.transitionTo('app.project.issue.page', issue.issueNumber);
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
