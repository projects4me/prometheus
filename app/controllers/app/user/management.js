/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PrometheusListController from "prometheus/controllers/prometheus/list";
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import Selection from 'prometheus/utils/state/selection';

/**
 * The controller for user management page.
 *
 * @class AppUserManagementController
 * @namespace Prometheus.Controllers
 * @module App.Users
 * @extends Prometheus
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class AppUserManagementController extends PrometheusListController {
    /**
     * The toasts service, where the page's messages are posted.
     *
     * @property toasts
     * @type {Prometheus.Services.ToastsService}
     * @public
     */
    @service toasts;


    /**
     * This function is used to search the user by its name.
     *
     * @method searchUserByName
     * @public
     */
    @action searchUserByName(query) {
        let updatedQuery = `((User.name CONTAINS ${query}))`;

        //this.query is present inside PrometheusList controller
        this.set('query', updatedQuery);
    }

    /**
     * This function is used to update the account status of a user.
     *
     * @method changeUserStatus
     * @param {Event} evt
     * @param {Prometheus.Models.User} user
     * @public
     */
    @action
    async changeUserStatus(user, evt) {
        let accountStatus = (evt.target.checked) ? 'active' : 'inactive';
        let previousStatus = user.accountStatus;

        //disable switch element until the model is updated
        evt.target.disabled = true;
        this.toggleCursorStyle(evt.target.nextElementSibling, 'wait', 'wait');

        try {
            user.set('accountStatus', accountStatus);
            await user.save();
        } catch (error) {
            user.rollbackAttributes();
            evt.target.checked = previousStatus === 'active';
            this.showStatusUpdateError(error);
        } finally {
            evt.target.disabled = false;
            this.toggleCursorStyle(evt.target.nextElementSibling, 'pointer', 'auto');
        }
    }

    /**
     * This function is used to update the account status of multiple users.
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
            (user) => ['active', 'inactive'].includes(user.accountStatus) && user.accountStatus !== accountStatus
        );
        let previousStatuses = usersToUpdate.map((user) => ({
            user,
            accountStatus: user.accountStatus,
        }));

        if (this.massStatusBusy || !usersToUpdate.length) {
            switchEl.checked = this.allSelectedActive;
            return;
        }

        this.massStatusBusy = true;
        switchEl.disabled = true;

        try {
            await Promise.all(
                usersToUpdate.map(async (user) => {
                    user.set('accountStatus', accountStatus);
                    await user.save();
                })
            );
        } catch (error) {
            previousStatuses.forEach(({ user, accountStatus: priorStatus }) => {
                if (user.accountStatus !== priorStatus) {
                    user.rollbackAttributes();
                }
            });
            this.showStatusUpdateError(error);
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.massStatusBusy = false;
                switchEl.disabled = false;
                switchEl.checked = this.allSelectedActive;
            }
        }
    }

    /**
     * Show a toast for a failed account-status update.
     *
     * @param {Object} error
     */
    showStatusUpdateError(error) {
        let message = this.extractStatusUpdateErrorMessage(error)
            || this.intl.t('views.app.user.management.list.statusUpdateFailed');

        this.toasts.show({ kind: 'error', text: message });
    }

    /**
     * Prefer the backend error string when present.
     *
     * @param {Object} error
     * @returns {String|null}
     */
    extractStatusUpdateErrorMessage(error) {
        if (!error) {
            return null;
        }

        if (typeof error.errors === 'string' && error.errors) {
            return error.errors;
        }

        if (typeof error.message === 'string'
            && error.message
            && error.message !== 'Adapter operation failed') {
            return error.message;
        }

        return null;
    }

    /**
     * The users selected in the list, shared by the table and the toolbar and kept across pages.
     *
     * @property selection
     * @type Prometheus.Utils.State.Selection
     */
    selection = new Selection();

    /**
     * The columns of the list's `<AppUi::DataTable>`; the template's cell block draws them.
     *
     * @property columns
     * @type Array
     */
    get columns() {
        return [
            { key: 'name', label: this.intl.t('views.app.user.management.list.profile'), sortable: true, sortKey: 'User.name', role: 'main', subKey: 'title' },
            { key: 'email', label: this.intl.t('views.app.user.management.list.emailaddress'), sortable: true, sortKey: 'User.email', role: 'lo' },
            { key: 'dateJoined', label: this.intl.t('views.app.user.management.list.dateJoined'), sortable: true, sortKey: 'User.dateJoined', role: 'lo' },
            { key: 'lastActivityAt', label: this.intl.t('views.app.user.management.list.lastActivityAt'), sortable: true, sortKey: 'User.lastActivityAt', role: 'opt' },
            { key: 'accountStatus', label: this.intl.t('views.app.user.management.list.accountStatus'), sortable: true, sortKey: 'User.accountStatus', role: 'end' }
        ];
    }

    /**
     * Whether every selected user is active, which is how the bulk status switch shows.
     *
     * @property allSelectedActive
     * @type Boolean
     */
    get allSelectedActive() {
        let users = this.getSelectedUsers();

        return users.length > 0 && users.every((user) => user.accountStatus === 'active');
    }

    /**
     * Whether the bulk status switch is waiting for the users to save.
     *
     * @property massStatusBusy
     * @type Boolean
     */
    @tracked massStatusBusy = false;

    /**
     * This function returns the loaded users that are selected.
     *
     * @method getSelectedUsers
     * @returns Array
     */
    getSelectedUsers() {
        return this.selection.ids
            .map((id) => this.store.peekRecord('user', id))
            .filter(Boolean);
    }

    /**
     * The ids of the selected users, for the shared delete.
     *
     * @method getSelectedIds
     * @returns Array
     */
    getSelectedIds() {
        return this.selection.ids;
    }

    /**
     * How many users are selected, for the shared delete.
     *
     * @property checkboxCount
     * @type Number
     */
    get checkboxCount() {
        return this.selection.count;
    }

    /**
     * Deletes the selected users after the confirmation, then drops the ones that are gone from the selection.
     *
     * @method deleteSelectedUsers
     * @public
     */
    @action
    async deleteSelectedUsers() {
        await this.deleteSelected();

        let gone = this.selection.ids.filter((id) => !this.store.peekRecord('user', id));
        this.selection.set(gone, false);
    }

    /**
     * This function is used to change style of the cursor of input element and document body 
     * depending upon the state of the model.
     * 
     * @param {Element} el
     * @param {String} elCursorStyle
     * @param {String} bodyCursorStyle
     */
    toggleCursorStyle(el, elCursorStyle, bodyCursorStyle) {
        el.style.cursor = elCursorStyle;
        document.body.style.cursor = bodyCursorStyle;
    }
}
