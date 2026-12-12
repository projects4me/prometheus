/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PrometheusListController from "prometheus/controllers/prometheus/list";
import { action } from '@ember/object';
import { htmlSafe } from '@ember/template';
import format from "prometheus/utils/data/format";
import { inject as controller } from '@ember/controller';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import UrlState from 'prometheus/utils/state/url-state';
import Selection from 'prometheus/utils/state/selection';
import { group, condition } from 'prometheus/utils/query/ast';
import { serialize } from 'prometheus/utils/query/serializer';
import { issueStatusLabel } from 'prometheus/utils/issue-status/label';

import { objectAt } from 'prometheus/utils/array/object-at';
/**
 * This controller is used to provide the interaction between the template and
 * the route. The basic features that this controller provide are pagination,
 * sorting and filtering the data.
 *
 * @class AppProjectIssueIndexController
 * @namespace Prometheus.Controllers
 * @module App.Project.Issue
 * @extends PrometheusListController
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class AppProjectIssueIndexController extends PrometheusListController {
    /**
     * Toasts service, shows the messages to the user
     *
     * @property toasts
     * @type Service
     * @private
     */
    @service toasts;
    @service viewport;


    /**
     * The ezSearch schema of the issues, loaded by the route.
     *
     * @property querySchema
     * @type Object
     */
    @tracked querySchema = null;

    /**
     * What the shared ezSearch saved-search actions need for issues.
     *
     * @method savedSearchContext
     * @return {Object}
     */
    savedSearchContext() {
        return {
            relatedTo: 'issue',
            messagePrefix: 'views.app.issue.list.savedsearch',
            projectId: this.appProjectController.projectId,
        };
    }

    /**
     * This property stores the field on which the page if currently sored on
     *
     * @property sort
     * @type String
     * @for Issue
     * @private
     */
    sort = 'Issue.issueNumber';

    @controller('app.project.index')
    appProjectIndexController;

    /**
     * The currently selected issue for displaying in the sidebar
     *
     * @property selectedIssue
     * @type Object
     * @for AppProjectIssueIndexController
     */
    @tracked selectedIssue = null;

    @service tags;

    /**
     * The tags of the issues on the page: a Map of issue id to its tags, sorted by name.
     *
     * @property tagsByIssue
     * @type Map
     */
    @tracked tagsByIssue = new Map();

    /**
     * The tags of an issue of the page, for the chips of the Overview cell.
     *
     * @method tagsOf
     * @param {Prometheus.Models.Issue} issue
     * @return {Array<Prometheus.Models.Tag>}
     */
    tagsOf = (issue) => this.tagsByIssue.get(String(issue.id)) ?? [];

    /**
     * Loads the tags of the issues of the page with one request. A failed load leaves the chips out.
     *
     * @method loadTags
     * @param {Array} issues The issues of the page
     */
    async loadTags(issues) {
        let token = (this._tagsLoad = (this._tagsLoad ?? 0) + 1);
        let loaded = new Map();
        try {
            loaded = await this.tags.forRecords('issue', (issues?.slice() ?? []).map((issue) => issue.id));
        } catch {
            Logger.debug('AppProjectIssueIndexController::loadTags failed');
        }
        if (token !== this._tagsLoad || this.isDestroying || this.isDestroyed) {
            return;
        }
        this.tagsByIssue = loaded;
    }

    /**
     * The tags a chip shows: the first three, and the rest as a +n chip.
     *
     * @method visibleTags
     */
    visibleTags = (issue) => this.tagsOf(issue).slice(0, 3);

    /**
     * @method hiddenTags
     * @return {Array<Prometheus.Models.Tag>} the tags beyond the first three
     */
    hiddenTags = (issue) => this.tagsOf(issue).slice(3);

    /**
     * @method hiddenTitle
     * @return {String} the names of the hidden tags, for the title of the +n chip
     */
    hiddenTitle = (issue) => this.hiddenTags(issue).map((tag) => tag.tag).join(', ');

    /**
     * Filters the list by the tag, replacing the search text the same way a typed `tag = x` does.
     *
     * @method filterByTag
     * @param {String} name
     */
    @action filterByTag(name) {
        let tree = group('AND', [group('AND', [condition('tag.tag', ':', name)])]);
        this.applyQuery(serialize(tree).query);
    }


    /**
     * This function is used to navigate the user to the detail page for the issues
     *
     * @method openDetail
     * @param {Prometheus.Models.Issue} issue the issue model to which we have to navigate to
     * @public
     */
    @action openDetail(issue) {
        Logger.debug("AppProjectIssueController::openDetail");
        this.router.transitionTo('app.project.issue.page', issue.issueNumber);
        Logger.debug("-AppProjectIssueController::openDetail");
    }

    /**
     * This function is used to save a search
     *
     * @method saveSearch
     * @public
     */
    @action saveSearch() {
        Logger.debug('Prometheus.Controllers.Project.Issue->openSaveSearch');
        let _self = this;
        let query = _self.get('query');
        Logger.debug(_self);

        if (query !== null) {
            let _savedSearch = _self.get('newSavedsearch');
            _savedSearch.set('relatedTo', 'issue');
            _savedSearch.set('searchquery', query);
            _savedSearch.set('projectId', _self.appProjectController.projectId);

            _savedSearch.save().then(function (data) {
                _self.savedsearches = [...(_self.savedsearches || []), data];
                _self.set('newSavedsearch', {});

                _self.toasts.show({ kind: 'success', text: _self.intl.t("views.app.issue.list.savedsearch.added", { name: data.get('name') }) });

            });
        } else {

            _self.toasts.show({ kind: 'error', text: _self.intl.t("views.app.issue.list.savedsearch.missing") });

        }

        _self.send('removeSaveSearchDialog');

        Logger.debug('-Prometheus.Controllers.Project.Issue->openSaveSearch');
    }

    /**
     * This function is used to copy a public saved search
     *
     * @method copySearch
     * @public
     */
    @action copySearch(search) {
        Logger.debug('Prometheus.Controllers.Project.Issue->copySearch');
        let _self = this;
        Logger.debug(search);

        let _savedSearch = _self.get('newSavedsearch');
        _savedSearch.set('relatedTo', 'issue');
        _savedSearch.set('searchquery', search.get('searchquery'));
        _savedSearch.set('projectId', _self.appProjectController.projectId);
        _savedSearch.set('name', search.get('name'));
        _savedSearch.set('public', 0);

        _savedSearch.save().then(function (data) {
            _self.savedsearches = [...(_self.savedsearches || []), data];
            let newSavedSearch = _self.get('store').createRecord('savedsearch');
            _self.set('newSavedsearch', newSavedSearch);

            _self.toasts.show({ kind: 'success', text: _self.intl.t("views.app.issue.list.savedsearch.copied", { name: data.get('name') }) });

        });

        Logger.debug('-Prometheus.Controllers.Project.Issue->copySearch');
    }

    /**
     * This function is used to delete a saved search
     *
     * @method deleteSearch
     * @public
     */
    @action deleteSearch(search) {
        Logger.debug('Prometheus.Controllers.Project.Issue->deleteSearch');
        let _self = this;
        let toBeDeleted = _self.get('savedsearches').find((item) => item.id === search.get('id'));

        let deleting = _self.toasts.show({
            kind: 'info',
            text: _self.intl.t("views.app.issue.list.savedsearch.delete", { name: search.get('name') }),
            actionLabel: _self.intl.t("views.app.issue.list.savedsearch.confirmdelete"),
            onAction: function () {
                // destroy the record, then confirm in the same toast
                toBeDeleted.destroyRecord().then(function () {
                            // remove from the view by updating the model
                            _self.savedsearches = (_self.savedsearches || []).filter((item) => item !== toBeDeleted);

                    deleting.update({
                        kind: 'success',
                        text: _self.intl.t("views.app.issue.list.savedsearch.deleted", { name: search.get('name') })
                    });
                });
            }
        });

        Logger.debug('-Prometheus.Controllers.Project.Issue->deleteSearch');
    }

    /**
     * The translated list of the issue statuses.
     * 
     * @type {Object}
     * @for AppProjectIssueIndexController
     * @public
     */
    get statuses() {
        return this.issueStatuses?.reduce((acc, status) => {
            acc[status.name] = issueStatusLabel(this.intl, status.name);
            return acc;
        }, {});
    }

    /**
     * This is a computed property that returns a formatted list of issue statuses
     * with their translated labels. The statuses are formatted using the format utility
     * to create a select-friendly list with translated status names.
     *
     * @property statusOptions
     * @type {Array}
     * @for AppProjectIssueIndexController
     * @public
     */
    get statusOptions() {
        return (new format(this)).getIssueStatusList(this.appProjectController.issueStatuses);
    }

    /**
     * This property returns a list of issue statuses by their name.
     *
     * @property statusOptionsByName
     * @type {Object}
     * @for AppProjectIssueIndexController
     * @public
     */
    get statusOptionsByName() {
        return (new format(this)).getIssueStatusList(this.appProjectController.issueStatuses, 'name');
    }

    /**
     * This property contains a formatted list of milestones.
     *
     * @property milestonesOptions
     * @type {Array}
     * @for AppProjectIssueIndexController
     * @public
     */
    get milestonesOptions() {
        let milestones = (new format(this)).getSelectList(this.milestones, {name: 'name'});
        return milestones.map(item => {
            return {
                label: htmlSafe(item.name).toHTML(),
                value: htmlSafe(item.name).toHTML(),
            };
        });
    }

    /**
     * This property contains a formatted list of users.
     *
     * @property usersOptions
     * @type {Array}
     * @for AppProjectIssueIndexController
     * @public
     */
    get usersOptions() {
        let users = (new format(this)).getSelectList(this.appProjectController.members, {name: 'name'});
        return users.map(item => {
            return {
                label: htmlSafe(item.name).toHTML(),
                value: htmlSafe(item.name).toHTML(),
            };
        });
    }

    /**
     * This is a computed property that returns a formatted list of issue types.
     *
     * @property issueTypeOptions
     * @type {Array}
     * @for AppProjectIssueIndexController
     * @public
     */
    get issueTypeOptions() {
        let map = {
            name: 'name',
        };
        let list = (new format(this)).getSelectList(this.appProjectController.issuetypes, map);
        return list.map(item => {
            return {
                label: htmlSafe(item.name).toHTML(),
                value: htmlSafe(item.name).toHTML(),
            };
        });
    }

    /**
     * This is a computed property that returns a formatted list of issue priorities.
     *
     * @property priorityOptions
     * @type {Array}
     * @for AppProjectIssueIndexController
     * @public
     */
    get priorityOptions() {
        return (new format(this)).getList('views.app.issue.lists.priority');
    }

    /**
     * This is a computed property that returns a formatted list of milestones.
     *
     * @property milestoneOptions
     * @type {Array}
     * @for AppProjectIssueIndexController
     * @public
     */
    get milestoneOptions() {
        return (new format(this)).getSelectList(this.milestones, false, {isRequired: true});
    }

    /**
     * The table's columns. Subject is the main column (the card title on phones); Start date is a `lo` column.
     *
     * @property columns
     * @type Array
     */
    get columns() {
        let t = (key) => this.intl.t(`views.app.issue.list.${key}`);
        return [
            { key: 'subject', label: t('subject'), sortable: true, sortKey: 'Issue.issueNumber', role: 'main' },
            { key: 'status', label: t('status') },
            { key: 'priority', label: t('priority'), role: 'opt' },
            { key: 'issuetype', label: t('issuetype'), sortable: true, sortKey: 'issuetype.name', role: 'opt' },
            { key: 'assignee', label: t('assignee'), sortable: true, sortKey: 'Issue.assignee', role: 'opt' },
            { key: 'milestone', label: t('milestone'), sortable: true, sortKey: 'issuemilestone.name', role: 'opt' },
            { key: 'startDate', label: t('startDate'), sortable: true, sortKey: 'Issue.startDate', role: 'lo' },
            { key: 'endDate', label: t('due'), sortable: true, sortKey: 'Issue.endDate', role: 'end' }
        ];
    }

    /**
     * The field the bulk modal sets on the selected issues: `status`, `priority` or `milestone`, null when closed.
     *
     * @property bulkField
     * @type String|null
     */
    @tracked bulkField = null;

    /**
     * True while a bulk save or delete runs, so a second click does not start another loop.
     *
     * @property bulkPending
     * @type Boolean
     */
    @tracked bulkPending = false;

    /**
     * The value picked in the bulk modal.
     *
     * @property bulkValue
     * @type String|null
     */
    @tracked bulkValue = null;

    /**
     * The options of the bulk modal's field.
     *
     * @property bulkOptions
     * @type Array
     */
    get bulkOptions() {
        return {
            status: this.statusOptions,
            priority: this.priorityOptions,
            milestone: this.milestoneOptions
        }[this.bulkField] ?? [];
    }

    /**
     * The selected option of the bulk modal's field.
     *
     * @property bulkSelected
     * @type Object|undefined
     */
    get bulkSelected() {
        return this.bulkOptions.find((option) => String(option.value) === String(this.bulkValue));
    }

    /**
     * Closes a dropdown menu, then runs the chosen action.
     *
     * @method menuAction
     * @param {Function} close closes the dropdown
     * @param {Function} action the chosen menu action
     */
    @action menuAction(close, action) {
        close();
        return action();
    }

    /**
     * Opens the bulk modal for one field.
     *
     * @method openBulk
     * @param {String} field `status`, `priority` or `milestone`
     */
    @action openBulk(field) {
        this.bulkValue = null;
        this.bulkField = field;
    }

    /**
     * @method closeBulk
     */
    @action closeBulk() {
        this.bulkField = null;
        this.bulkValue = null;
    }

    /**
     * @method pickBulkValue
     * @param {Object} option the option picked
     */
    @action pickBulkValue(option) {
        this.bulkValue = option?.value ?? null;
    }

    /**
     * Sets the bulk field on every selected issue, one save each. The selection stays when a save fails.
     *
     * @method applyBulk
     */
    @action async applyBulk() {
        if (!this.bulkValue || this.bulkPending) {
            return;
        }
        this.bulkPending = true;
        let field = { status: 'statusId', priority: 'priority', milestone: 'milestoneId' }[this.bulkField];
        let ids = this.selection.ids;
        let messenger = this.toasts.show({ kind: 'info', text: this.intl.t('views.app.module.list.massUpdate.updating', { moduleName: 'issues' }), duration: 0 });
        let saved = 0;
        let failed = false;
        for (let id of ids) {
            let issue = this.store.peekRecord('issue', id);
            if (!issue) {
                continue;
            }
            try {
                issue.set(field, this.bulkValue);
                if (this.bulkField === 'milestone') {
                    issue.set('issuemilestone', this.store.peekRecord('milestone', this.bulkValue));
                }
                await issue.save();
                saved++;
            } catch {
                issue.rollbackAttributes();
                failed = true;
                break;
            }
        }
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.bulkPending = false;
        if (failed) {
            messenger.update({ kind: 'error', text: this.intl.t('views.app.module.list.massUpdate.error', { moduleName: 'issues' }) });
            return;
        }
        messenger.update({ kind: 'success', text: this.intl.t('views.app.module.list.massUpdate.updated', { moduleName: 'Issues', count: saved }), duration: 3000 });
        this.closeBulk();
    }

    /**
     * Deletes the selected issues after a confirm dialog naming the count.
     *
     * @method deleteSelected
     */
    @action async deleteSelected() {
        let ids = this.selection.ids;
        if (ids.length === 0 || this.bulkPending) {
            return;
        }
        let moduleName = this.intl.t('global.module.plural.issue');
        let confirmed = await this.confirmPrompt.ask({
            message: 'views.app.module.list.delete.messageSelected',
            messageParams: { moduleName, count: ids.length, htmlSafe: true },
            confirmLabel: 'views.app.module.list.delete.confirmDeleteSelected',
            confirmParams: { moduleName, htmlSafe: true },
            closeLabel: 'views.app.module.list.delete.onsecondthought'
        });
        if (!confirmed || this.isDestroying || this.isDestroyed) {
            return;
        }
        this.bulkPending = true;
        let toast = this.toasts.show({ text: this.intl.t('views.app.module.list.delete.deleting', { moduleName }), kind: 'info', duration: 0 });
        let deleted = 0;
        let failed = false;
        for (let id of ids) {
            let issue = this.store.peekRecord('issue', id);
            if (issue) {
                try {
                    await issue.destroyRecord();
                    deleted++;
                } catch {
                    issue.rollbackAttributes();
                    failed = true;
                    break;
                }
            }
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            this.selection.set([id], false);
        }
        this.bulkPending = false;
        if (failed) {
            toast.update({ text: this.intl.t('views.app.module.list.delete.error', { moduleName }), kind: 'error', duration: 4000 });
        } else {
            toast.update({ text: this.intl.t('views.app.module.list.delete.deletedSelected', { moduleName, count: deleted, htmlSafe: true }), kind: 'success', duration: 3000 });
        }
        if (this.selectedIssue && !this.store.peekRecord('issue', this.selectedIssue.id)) {
            this.closeIssue();
        }
    }

    /**
     * Clears the search, for the empty state's Clear filters.
     *
     * @method clearFilters
     */
    @action clearFilters() {
        this.applyQuery('');
    }

    /**
     * Runs the list query again, for the error state's Try again.
     *
     * @method retry
     */
    @action retry() {
        this.router.refresh();
    }

    /**
     * This action routes to the issue comments page and scrolls to the conversation section.
     * 
     * @method routeToIssueComments
     * @param {Prometheus.Models.Issue} issue
     * @public
     * @action
     */
    @action routeToIssueComments(issue) {
        Logger.debug('AppProjectIssueIndexController::routeToIssueComments');
        this.settings.scrollToElement = true;
        this.router.transitionTo('app.project.issue.page', issue.issueNumber);
        Logger.debug('-AppProjectIssueIndexController::routeToIssueComments');
    }

    /**
     * This action helps us set a static field value.
     * Since PrometheusListController doesn't have this method, we need to add it here.
     *
     * @method selectStatic
     * @param {Object} obj
     * @param {String} field
     * @param {Object} target
     * @public
     */
    @action selectStatic(obj, field, target) {
        obj.set(field, target);
    }

    /**
     * The query params of the list; `issue` is the number of the issue open in the quick view.
     *
     * @property queryParams
     * @type Array
     */
    queryParams = ['sort', 'order', 'page', 'query', 'searchId', 'issue'];

    /**
     * The number of the issue whose quick view is open, 0 for none. Kept in the URL so Back closes it and a
     * refresh reopens it.
     *
     * @property issue
     * @type Number
     */
    @tracked issue = 0;

    /**
     * The typed URL state of the open quick view.
     *
     * @property urlState
     * @type UrlState
     */
    urlState = new UrlState(this, {
        schema: { issue: { default: 0, type: 'number' } },
        routeName: 'app.project.issue.index'
    });

    constructor() {
        super(...arguments);
        this.urlState.onChange((values) => this.showIssueFromUrl(values.issue));
    }

    /**
     * The rows selected in the list, kept across pages and shared by the table and the toolbars.
     *
     * @property selection
     * @type Selection
     */
    selection = new Selection();

    /**
     * The ids of the rows the quick view walks with previous and next: the rows the list had when it opened.
     *
     * @property quickViewOrder
     * @type Array
     */
    @tracked quickViewOrder = [];

    /**
     * Whether the list failed to load, so the error state with Try again shows.
     *
     * @property loadFailed
     * @type Boolean
     */
    get loadFailed() {
        return !this.model;
    }

    /**
     * Finds a loaded issue by its number.
     *
     * @method findIssueByNumber
     * @param {Number} number
     * @return {Prometheus.Models.Issue|undefined}
     * @private
     */
    findIssueByNumber(number) {
        return (this.model || []).find((issue) => Number(issue.issueNumber) === Number(number));
    }

    /**
     * Opens (or closes, for 0) the quick view for the number in the URL, without writing the URL again. A number
     * that is not on this page is loaded; one that does not exist is dropped from the URL.
     *
     * @method showIssueFromUrl
     * @param {Number} number 0 for none
     */
    async showIssueFromUrl(number) {
        if (!number) {
            this.closeIssue(false);
            return;
        }
        if (Number(this.selectedIssue?.issueNumber) === number) {
            return;
        }
        let issue = this.findIssueByNumber(number);
        if (!issue) {
            let projectId = this.trackedProject.getProjectId();
            try {
                let result = await this.store.query('issue', {
                    query: `((Issue.issueNumber : ${number}) AND (Issue.projectId : ${projectId}))`,
                    rels: 'assignedTo,issuemilestone,issuetype,issuestatus',
                    limit: 1
                });
                issue = objectAt(result, 0);
            } catch {
                issue = null;
            }
            if (this.isDestroying || this.isDestroyed || Number(this.issue) !== number) {
                return;
            }
        }
        if (!issue) {
            this.urlState.set({ issue: 0 });
            return;
        }
        this.openIssue(issue, false);
    }

    /**
     * Opens the issue in the quick view. Each open adds a history entry, so Back closes it.
     *
     * @method openIssue
     * @param {Prometheus.Models.Issue} issue
     * @param {Boolean} [writeUrl=true]
     */
    @action openIssue(issue, writeUrl = true) {
        if (!issue) {
            return;
        }
        if (!this.selectedIssue) {
            this.quickViewOrder = (this.model || []).map((row) => String(row.id));
        }
        this.selectedIssue = issue;
        if (writeUrl !== false) {
            this.urlState.set({ issue: Number(issue.issueNumber) || 0 });
        }
    }

    /**
     * Click on a subject: the quick view opens; Ctrl/Cmd-click opens the issue page instead.
     *
     * @method openFromSubject
     * @param {Prometheus.Models.Issue} issue
     * @param {MouseEvent} event
     */
    @action openFromSubject(issue, event) {
        if (event?.ctrlKey || event?.metaKey) {
            window.open(this.router.urlFor('app.project.issue.page', issue.issueNumber), '_blank', 'noopener');
            return;
        }
        this.openIssue(issue);
    }

    /**
     * Previous and next move the quick view to another issue of the list and replace the history entry.
     *
     * @method navigateIssue
     * @param {String} id the id of the issue to show
     */
    @action navigateIssue(id) {
        let issue = (this.model || []).find((row) => String(row.id) === String(id));
        if (issue) {
            this.selectedIssue = issue;
            this.router.replaceWith({ queryParams: { issue: Number(issue.issueNumber) } });
        }
    }

    /**
     * Closes the quick view.
     *
     * @method closeIssue
     * @param {Boolean} [writeUrl=true]
     */
    @action closeIssue(writeUrl = true) {
        if (writeUrl !== false) {
            this.urlState.set({ issue: 0 });
        }
        this.selectedIssue = null;
        this.quickViewOrder = [];
    }

    /**
     * Whether the row is the one open in the quick view.
     *
     * @method isOpen
     * @param {Prometheus.Models.Issue} issue
     * @return {Boolean}
     */
    isOpen = (issue) => Boolean(this.selectedIssue) && String(this.selectedIssue.id) === String(issue.id);

    /**
     * The issue preview service notification clicks are routed through.
     *
     * @property issuePreview
     * @type Prometheus.Services.IssuePreviewService
     * @public
     */
    @service issuePreview;

    /**
     * Disposer returned by issuePreview.register() for this screen.
     *
     * @property issuePreviewDisposer
     * @type Function|null
     * @private
     */
    issuePreviewDisposer = null;

    /**
     * Finds an issue among the rows currently loaded in the list.
     *
     * @method findLoadedIssue
     * @param {String} issueId Issue id
     * @returns {Object|undefined}
     * @private
     */
    findLoadedIssue(issueId) {
        return (this.model || []).find((issue) => String(issue.id) === String(issueId));
    }

    /**
     * Registers the list as the issue preview target: an issue in a loaded
     * row opens in the list's quick view.
     *
     * @method registerIssuePreview
     * @returns {void}
     * @public
     */
    registerIssuePreview() {
        this.unregisterIssuePreview();
        this.issuePreviewDisposer = this.issuePreview.register(this, {
            hasIssue: (issueId) => Boolean(this.findLoadedIssue(issueId)),
            open: (issueId) => this.openIssue(this.findLoadedIssue(issueId))
        });
    }

    /**
     * Disposes the list's issue preview registration.
     *
     * @method unregisterIssuePreview
     * @returns {void}
     * @public
     */
    unregisterIssuePreview() {
        this.issuePreviewDisposer?.();
        this.issuePreviewDisposer = null;
    }
}
