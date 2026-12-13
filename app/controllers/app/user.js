/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PrometheusCreateController from 'prometheus/controllers/prometheus/create';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import UrlState from 'prometheus/utils/state/url-state';
import ListLoader from 'prometheus/utils/state/list-loader';
import {
    DEFAULT_PAGE, DEFAULT_SORT, DEFAULT_ORDER, DEFAULT_GROUP, PAGE_SIZE, BROWSER_PARAMS
} from 'prometheus/utils/user/browser-defaults';
import { buildUserListRequest } from 'prometheus/utils/user/browser-requests';
import { statusUpdateErrorMessage } from 'prometheus/utils/user/status-update-error';

const SAVED_SEARCH_MESSAGES = 'views.app.issue.list.savedsearch';
const LIST_ROUTE = 'app.user';
const INDEX_ROUTE = 'app.user.index';
const PAGE_ROUTE = 'app.user.page';
const CREATE_ROUTE = 'app.user.create';
const PAGE_LOADING_ROUTE = `${PAGE_ROUTE}_loading`;
const STATUS_ORDER = ['active', 'inactive', 'invited', 'disabled'];

/**
 * The controller of the user browser: the page of users listed beside the open user, with its search, paging, sort
 * and grouping.
 *
 * @class AppUserController
 * @namespace Prometheus.Controllers
 * @module App.User
 * @extends PrometheusCreateController
 */
export default class AppUserController extends PrometheusCreateController {
    /**
     * The toasts service, where the page's messages are posted.
     *
     * @property toasts
     * @type {Prometheus.Services.ToastsService}
     * @public
     */
    @service toasts;

    /**
     * The saved searches service.
     *
     * @property savedSearch
     * @type Ember.Service
     * @public
     */
    @service savedSearch;

    /**
     * The query params of the user browser, all kept without refreshing the route. Their URL names differ from the
     * plain ones (`sort`, `order`, `page`, `query`, `searchId`) of the lists elsewhere; the old links keep working.
     *
     * @property queryParams
     * @type Array
     * @public
     */
    queryParams = [
        { query: { as: 'search' } },
        { searchId: { as: 'savedSearch' } },
        { page: { as: 'pageNumber' } },
        { sort: { as: 'sortBy' } },
        { order: { as: 'sortOrder' } },
        'group'
    ];

    /**
     * The Gaia query the list is narrowed by, empty for none
     *
     * @property query
     * @type String
     * @public
     */
    @tracked query = '';

    /**
     * The id of the saved search the query came from, null for none
     *
     * @property searchId
     * @type String
     * @public
     */
    @tracked searchId = null;

    /**
     * The page of the user list, 1 based
     *
     * @property page
     * @type Number
     * @public
     */
    @tracked page = DEFAULT_PAGE;

    /**
     * The field the users are sorted by on the server
     *
     * @property sort
     * @type String
     * @public
     */
    @tracked sort = DEFAULT_SORT;

    /**
     * The direction of the sort, ASC or DESC
     *
     * @property order
     * @type String
     * @public
     */
    @tracked order = DEFAULT_ORDER;

    /**
     * How the loaded page is grouped: none or accountStatus (client side, only the loaded page)
     *
     * @property group
     * @type String
     * @public
     */
    @tracked group = DEFAULT_GROUP;

    /**
     * The number of users a page holds
     *
     * @property pageSize
     * @type Number
     * @public
     */
    pageSize = PAGE_SIZE;

    /**
     * The search, page, sort, order and group of the browser, kept in the URL
     *
     * @property urlState
     * @type UrlState
     * @public
     */
    urlState;

    /**
     * The loader of the user list
     *
     * @property userList
     * @type ListLoader
     * @public
     */
    userList;

    /**
     * The id of the open user, null for none
     *
     * @property selectedUserId
     * @type String
     * @public
     */
    @tracked selectedUserId = null;

    /**
     * The ezSearch schema of the User, null when it could not be loaded
     *
     * @property querySchema
     * @type Object
     * @public
     */
    @tracked querySchema = null;

    /**
     * The saved searches of the users
     *
     * @property savedsearches
     * @type Array
     * @public
     */
    @tracked savedsearches = [];

    /**
     * The saved search record the save dialog fills
     *
     * @property newSavedsearch
     * @type Object
     * @public
     */
    @tracked newSavedsearch = null;

    /**
     * Whether the save search dialog is shown
     *
     * @property saveSearchDialog
     * @type Boolean
     * @public
     */
    @tracked saveSearchDialog = false;

    /**
     * The query the save search dialog saves
     *
     * @property saveSearchQuery
     * @type String
     * @public
     */
    @tracked saveSearchQuery = '';

    /**
     * Builds the list loader and the URL state; a param change that alters the list request reloads the list
     *
     * @constructor
     */
    constructor() {
        super(...arguments);
        this.userList = new ListLoader({
            store: this.store,
            modelName: 'user',
            pageSize: this.pageSize,
            owner: this,
            buildRequest: values => buildUserListRequest(values)
        });
        this.urlState = new UrlState(this, { schema: BROWSER_PARAMS, routeName: LIST_ROUTE });
        this.urlState.onChange(values => this.paramsChanged(values));
    }

    /**
     * Whether the browser is shown: the users index, a user page or the create form, which opens in the detail pane.
     * The page's loading substate (`app.user.page_loading` while the next user loads) counts too once the list has
     * been loaded, so the skeleton renders in the detail pane and the list stays mounted instead of the whole browser
     * rendering again. Before the list has loaded (a direct visit from the management page) it renders on its own, so
     * no empty list shows while the browser loads.
     *
     * @property isBrowserRoute
     * @type Boolean
     * @public
     */
    get isBrowserRoute() {
        let routeName = this.router.currentRouteName;
        if ([INDEX_ROUTE, PAGE_ROUTE, CREATE_ROUTE].includes(routeName)) {
            return true;
        }
        return routeName === PAGE_LOADING_ROUTE && Boolean(this.userList.params);
    }

    /**
     * The sort choices of the list
     *
     * @property sortOptions
     * @type Array
     * @public
     */
    get sortOptions() {
        return [
            { key: 'User.name', label: this.intl.t('views.app.user.browser.sort.name') },
            { key: 'User.dateJoined', label: this.intl.t('views.app.user.browser.sort.dateJoined') },
            { key: 'User.lastActivityAt', label: this.intl.t('views.app.user.browser.sort.lastActivityAt') }
        ];
    }

    /**
     * The grouping choices of the list
     *
     * @property groupOptions
     * @type Array
     * @public
     */
    get groupOptions() {
        return [
            { key: 'none', label: this.intl.t('views.app.user.browser.group.none') },
            {
                key: 'accountStatus',
                label: this.intl.t('views.app.user.browser.group.accountStatus'),
                groupKey: user => this.statusOf(user),
                groupLabel: key => this.intl.t(`views.app.user.accountStatus.${key}`)
            }
        ];
    }

    /**
     * The sort direction in the lower case the QuickList uses
     *
     * @property listOrder
     * @type String
     * @public
     */
    get listOrder() {
        return String(this.order).toLowerCase();
    }

    /**
     * The loaded users
     *
     * @property users
     * @type Array
     * @public
     */
    get users() {
        return this.userList.items;
    }

    /**
     * The loaded users, ordered by account status when they are grouped by it
     *
     * @property listedUsers
     * @type Array
     * @public
     */
    get listedUsers() {
        if (this.group !== 'accountStatus') {
            return this.users;
        }
        let rank = user => {
            let index = STATUS_ORDER.indexOf(this.statusOf(user));
            return index === -1 ? STATUS_ORDER.length : index;
        };
        return [...this.users].sort((a, b) => rank(a) - rank(b));
    }

    /**
     * The row values of the loaded users, by user id
     *
     * @property rowsById
     * @type Object
     * @public
     */
    get rowsById() {
        let rows = {};
        for (let user of this.users) {
            let status = this.statusOf(user);
            rows[user.id] = {
                status,
                statusVariant: status === 'invited' ? 'warning' : status === 'active' ? 'success' : 'default'
            };
        }
        return rows;
    }

    /**
     * Whether more users follow the loaded page
     *
     * @property hasNext
     * @type Boolean
     * @public
     */
    get hasNext() {
        return this.userList.hasNext;
    }

    /**
     * Whether the list is loading
     *
     * @property isListLoading
     * @type Boolean
     * @public
     */
    get isListLoading() {
        return this.userList.isLoading;
    }

    /**
     * The error of the last list load, null for none
     *
     * @property listError
     * @type Object
     * @public
     */
    get listError() {
        return this.userList.error;
    }

    /**
     * Whether a list has loaded without an error
     *
     * @property isListLoaded
     * @type Boolean
     * @public
     */
    get isListLoaded() {
        return Boolean(this.userList.params) && !this.userList.isLoading && !this.userList.error;
    }

    /**
     * The saved searches in the shape of the ezSearch bar
     *
     * @property ezSavedSearches
     * @type Array
     * @public
     */
    get ezSavedSearches() {
        return this.savedsearches.map(search => ({
            id: search.get('id'),
            name: search.get('name'),
            query: search.get('searchquery')
        }));
    }

    /**
     * The lower case account status of a user, none when it has no known one
     *
     * @method statusOf
     * @param {Object} user
     * @returns {String}
     * @protected
     */
    statusOf(user) {
        let status = String(user.accountStatus || '').toLowerCase();
        return STATUS_ORDER.includes(status) ? status : 'none';
    }

    /**
     * Reloads the list when the changed params alter the list request
     *
     * @method paramsChanged
     * @param {Object} values
     * @returns {Promise|undefined}
     * @protected
     */
    paramsChanged(values) {
        if (this.userList.params && this.isSameRequest(values, this.userList.params)) {
            return;
        }
        return this.loadList(values);
    }

    /**
     * Whether two browser values make the same list request
     *
     * @method isSameRequest
     * @param {Object} a
     * @param {Object} b
     * @returns {Boolean}
     * @protected
     */
    isSameRequest(a, b) {
        return JSON.stringify(buildUserListRequest(a)) === JSON.stringify(buildUserListRequest(b));
    }

    /**
     * Shows the first page the route loaded; a failed one is loaded again so the list shows the error and a retry
     *
     * @method showFirstPage
     * @param {Object} values
     * @param {Object} firstPage `{ records }` or `{ error }`
     * @returns {Promise|undefined}
     * @public
     */
    showFirstPage(values, firstPage) {
        if (firstPage?.error) {
            return this.loadList(values);
        }
        this.userList.seed(firstPage?.records, values);
    }

    /**
     * Loads the list for the browser values
     *
     * @method loadList
     * @param {Object} values
     * @returns {Promise}
     * @protected
     */
    async loadList(values) {
        this.afterListLoad(await this.userList.run(values));
    }

    /**
     * Loads the list again, for the retry of the error state
     *
     * @method reloadList
     * @returns {Promise}
     * @public
     */
    @action
    async reloadList() {
        this.afterListLoad(await this.userList.retry());
    }

    /**
     * Opens the first user once a list has loaded and the index is shown
     *
     * @method afterListLoad
     * @param {Array} records The loaded users, empty or undefined when the load failed
     * @protected
     */
    afterListLoad(records) {
        if (!records || this.isDestroying || this.isDestroyed) {
            return;
        }
        this.openFirstUser();
    }

    /**
     * Opens the first listed user in place of the index
     *
     * @method openFirstUser
     * @public
     */
    openFirstUser() {
        let first = this.users[0];
        if (first && !this.selectedUserId && this.router.currentRouteName === INDEX_ROUTE) {
            this.router.replaceWith(PAGE_ROUTE, first.id);
        }
    }

    /**
     * Sorts the list; a new sort field starts ascending by name and descending otherwise
     *
     * @method sortList
     * @param {String} key
     * @param {String} order
     * @public
     */
    @action
    sortList(key, order) {
        let next = key === this.sort ? order : key === 'User.name' ? 'asc' : 'desc';
        this.urlState.set({ sort: key, order: next.toUpperCase() });
    }

    /**
     * Groups the loaded page
     *
     * @method groupList
     * @param {String} key
     * @public
     */
    @action
    groupList(key) {
        this.urlState.set({ group: key, page: this.page });
    }

    /**
     * Shows another page of the list
     *
     * @method changePage
     * @param {Number} page
     * @public
     */
    @action
    changePage(page) {
        this.urlState.set({ page });
    }

    /**
     * Applies the query of the search bar
     *
     * @method applyQuery
     * @param {String} query
     * @public
     */
    @action
    applyQuery(query) {
        this.urlState.set({ query: query || '' });
    }

    /**
     * Keeps the saved search the query came from
     *
     * @method selectSavedSearch
     * @param {Object} search
     * @public
     */
    @action
    selectSavedSearch(search) {
        this.searchId = search ? String(search.id) : null;
    }

    /**
     * Shows the dialog that saves the query as a search
     *
     * @method showEzSaveSearchDialog
     * @param {String} query
     * @public
     */
    @action
    showEzSaveSearchDialog(query) {
        this.saveSearchQuery = query;
        this.saveSearchDialog = true;
    }

    /**
     * Closes the save search dialog
     *
     * @method removeSaveSearchDialog
     * @public
     */
    @action
    removeSaveSearchDialog() {
        this.saveSearchDialog = false;
    }

    /**
     * Saves the query of the dialog as a search of the users
     *
     * @method saveEzSearch
     * @returns {Promise}
     * @public
     */
    @action
    async saveEzSearch() {
        let query = this.saveSearchQuery;
        if (!query) {
            this.notify('error', this.intl.t(`${SAVED_SEARCH_MESSAGES}.missing`));
            this.removeSaveSearchDialog();
            return;
        }
        try {
            let data = await this.savedSearch.create(this.newSavedsearch, { relatedTo: 'user', query });
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            this.savedsearches = [...this.savedsearches, data];
            this.newSavedsearch = this.store.createRecord('savedsearch');
            this.notify('success', this.intl.t(`${SAVED_SEARCH_MESSAGES}.added`, { name: data.get('name'), htmlSafe: true }));
        } catch (error) {
            this.errorManager.handleError(error, { moduleName: 'savedsearch' });
        }
        if (!this.isDestroying && !this.isDestroyed) {
            this.removeSaveSearchDialog();
        }
    }

    /**
     * Updates the query of a saved search
     *
     * @method updateEzSavedSearch
     * @param {Object} search
     * @param {String} query
     * @returns {Promise}
     * @public
     */
    @action
    async updateEzSavedSearch(search, query) {
        let record = this.savedsearches.find(item => String(item.get('id')) === String(search.id));
        if (!record) {
            return;
        }
        try {
            await this.savedSearch.update(record, query);
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            this.savedsearches = [...this.savedsearches];
            this.notify('success', this.intl.t(`${SAVED_SEARCH_MESSAGES}.updated`, { name: record.get('name'), htmlSafe: true }));
        } catch (error) {
            record.rollbackAttributes();
            this.errorManager.handleError(error, { moduleName: 'savedsearch' });
        }
    }

    /**
     * Puts the browser back to its defaults
     *
     * @method resetBrowser
     * @public
     */
    resetBrowser() {
        UrlState.resetController(this);
        this.userList.reset();
        this.selectedUserId = null;
        this.selectedIds = [];
        this.searchId = null;
    }

    /**
     * The ids of the users ticked in the list, kept by the list's selection
     *
     * @property selectedIds
     * @type Array
     * @public
     */
    @tracked selectedIds = [];

    /**
     * Whether the bulk status switch is waiting for the users to save
     *
     * @property massStatusBusy
     * @type Boolean
     * @public
     */
    @tracked massStatusBusy = false;

    /**
     * Keeps the ids the list reports as selected
     *
     * @method selectUsers
     * @param {Array} ids
     * @public
     */
    @action
    selectUsers(ids) {
        this.selectedIds = ids;
    }

    /**
     * The loaded users that are ticked
     *
     * @method getSelectedUsers
     * @returns {Array}
     * @public
     */
    getSelectedUsers() {
        return this.selectedIds.map(id => this.store.peekRecord('user', id)).filter(Boolean);
    }

    /**
     * Whether every ticked user is active, which is how the bulk status switch shows
     *
     * @property allSelectedActive
     * @type Boolean
     * @public
     */
    get allSelectedActive() {
        let users = this.getSelectedUsers();
        return users.length > 0 && users.every(user => user.accountStatus === 'active');
    }

    /**
     * Activates or deactivates the ticked users with the bulk switch
     *
     * @method changeMultipleUserStatus
     * @param {Event} evt
     * @public
     */
    @action
    async changeMultipleUserStatus(evt) {
        let switchEl = evt.target;
        let accountStatus = switchEl.checked ? 'active' : 'inactive';

        // Invited and disabled accounts have no status switch of their own, so the bulk switch leaves them alone.
        let usersToUpdate = this.getSelectedUsers().filter(
            user => ['active', 'inactive'].includes(user.accountStatus) && user.accountStatus !== accountStatus
        );

        if (this.massStatusBusy || !usersToUpdate.length) {
            switchEl.checked = this.allSelectedActive;
            return;
        }

        this.massStatusBusy = true;
        switchEl.disabled = true;

        let results = await Promise.allSettled(usersToUpdate.map(async user => {
            user.set('accountStatus', accountStatus);
            await user.save();
        }));
        let failed = results.filter(result => result.status === 'rejected');

        try {
            results.forEach((result, index) => {
                if (result.status === 'rejected') {
                    usersToUpdate[index].rollbackAttributes();
                }
            });
            if (failed.length) {
                this.showStatusUpdateError(failed[0].reason);
            }
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.massStatusBusy = false;
                switchEl.disabled = false;
                switchEl.checked = this.allSelectedActive;
            }
        }
    }

    /**
     * Posts a failed account-status update as an error toast
     *
     * @method showStatusUpdateError
     * @param {Object} error
     * @public
     */
    showStatusUpdateError(error) {
        let text = statusUpdateErrorMessage(error, this.intl.t('views.app.user.management.list.statusUpdateFailed'));
        this.toasts.show({ kind: 'error', text });
    }

    /**
     * Deletes the ticked users after the confirmation, then reloads the list; when the open user is gone the first
     * listed user opens
     *
     * @method deleteSelectedUsers
     * @param {Function} clearSelection Unticks every user of the list
     * @public
     */
    @action
    async deleteSelectedUsers(clearSelection) {
        let ids = [...this.selectedIds];
        if (!ids.length) {
            return;
        }
        let plural = this.intl.t('global.module.plural.user');
        let confirmed = await this.confirmPrompt.ask({
            message: 'views.app.module.list.delete.messageSelected',
            messageParams: { moduleName: plural, count: ids.length, htmlSafe: true },
            confirmLabel: 'views.app.module.list.delete.confirmDeleteSelected',
            confirmParams: { moduleName: plural, htmlSafe: true },
            closeLabel: 'views.app.module.list.delete.onsecondthought'
        });
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        if (!confirmed) {
            this.toasts.show({ text: this.intl.t('views.app.module.list.delete.deletecancel'), kind: 'success', duration: 3000 });
            return;
        }

        let toast = this.toasts.show({
            text: this.intl.t('views.app.module.list.delete.deleting', { moduleName: plural }),
            kind: 'info',
            duration: 0
        });
        let failed = false;
        for (let id of ids) {
            let record = this.store.peekRecord('user', id);
            try {
                await record?.destroyRecord();
            } catch {
                record?.rollbackAttributes();
                failed = true;
            }
        }
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        toast.update(failed
            ? { text: this.intl.t('views.app.module.list.delete.error', { moduleName: plural }), kind: 'error', duration: 4000 }
            : { text: this.intl.t('views.app.module.list.delete.deleted', { moduleName: plural }), kind: 'success', duration: 3000 });
        clearSelection?.();
        await this.userDeleted();
    }

    /**
     * Reloads the list after users were deleted; when the open user is gone the first listed user opens
     *
     * @method userDeleted
     * @returns {Promise}
     * @public
     */
    async userDeleted() {
        let openId = this.selectedUserId;
        await this.reloadList();
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        if (openId && !this.store.peekRecord('user', openId)) {
            this.selectedUserId = null;
            this.router.transitionTo(INDEX_ROUTE);
        }
    }

    /**
     * Posts a message through the toasts
     *
     * @method notify
     * @param {String} type
     * @param {String} message
     * @protected
     */
    notify(type, message) {
        this.toasts.show({ kind: type, text: message });
    }
}
