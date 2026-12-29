/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { action } from '@ember/object';
import { isDestroyed, isDestroying } from '@ember/destroyable';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import AppController from 'prometheus/controllers/app';
import { circuitView, firstMessage, statusActions } from 'prometheus/utils/workspace/connection-page';

/**
 * The controller of the connection page: the status actions of the head menu, Delete, and what the boxes read.
 * The edit form and the webhook rotation belong to their own components.
 *
 * @class WorkspaceConnectionController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends AppController
 */
export default class WorkspaceConnectionController extends AppController {
    @service router;
    @service acl;
    @service toasts;
    @service intl;
    @service confirmPrompt;
    @service integrationConnectionAdmin;

    /**
     * Whether the Delete dialog is open
     *
     * @property showDelete
     * @type Boolean
     */
    @tracked showDelete = false;

    /**
     * Whether a status change is in flight
     *
     * @property busy
     * @type Boolean
     */
    @tracked busy = false;

    /**
     * The tab of the open route: overview, deliveries or inbox
     *
     * @property activeTab
     * @type String
     */
    get activeTab() {
        let name = this.router.currentRouteName ?? '';
        return ['deliveries', 'inbox'].find((tab) => name.endsWith(`.connection.${tab}`)) ?? 'overview';
    }

    get canReadDeliveries() {
        return this.acl.checkAccess('integrationdelivery.read');
    }

    get canReadInbox() {
        return this.hasTriggers && this.acl.checkAccess('integrationinbox.read');
    }

    get connection() {
        return this.model?.connection;
    }

    get canUpdate() {
        return this.acl.checkAccess('integrationconnection.update');
    }

    /**
     * Whether the New flow action shows: building integration flows needs workflow.create and workspace.update
     *
     * @property canCreateFlow
     * @type Boolean
     */
    get canCreateFlow() {
        return this.acl.checkAccess('workflow.create') && this.acl.checkAccess('workspace.update');
    }

    get canDelete() {
        return this.acl.checkAccess('integrationconnection.delete');
    }

    /**
     * The status actions of the menu for the current status; none without update rights
     *
     * @property statusItems
     * @type String[]
     */
    get statusItems() {
        return this.canUpdate ? statusActions(this.connection?.status) : [];
    }

    get hasMenu() {
        return this.statusItems.length > 0 || this.canDelete;
    }

    get circuit() {
        return circuitView(this.connection ?? {});
    }

    get connectorName() {
        return this.model?.connector?.name ?? this.connection?.connectorKey;
    }

    get connectorVersion() {
        return this.model?.connector?.version ?? this.connection?.connectorVersion;
    }

    get hasTriggers() {
        return (this.model?.connector?.triggers ?? []).length > 0;
    }

    get canReadUsers() {
        return this.acl.checkAccess('user.read');
    }

    /**
     * Opens a tab: its child route, keeping the page's workspace and connection
     *
     * @method openTab
     * @param {String} tab overview, deliveries or inbox
     */
    @action
    openTab(tab) {
        if (tab === this.activeTab) {
            return;
        }
        this.router.transitionTo(`app.workspace.connection.${tab === 'overview' ? 'index' : tab}`, this.model.workspace.shortCode, this.connection.id);
    }

    reset() {
        this.showDelete = false;
        this.busy = false;
    }

    /**
     * Sets a status. Disable asks first. A refusal (Gaia's activate rule, 403, 5xx) shows its message in a toast.
     *
     * @method setStatus
     * @param {String} status active, paused or disabled
     * @return {Promise}
     */
    @action
    async setStatus(status) {
        if (this.busy) {
            return;
        }
        if (status === 'disabled') {
            this.busy = true;
            let confirmed = await this.confirmPrompt.ask({
                message: 'views.app.integration.connection.disableConfirm',
                messageParams: { name: this.connection.name },
                confirmLabel: 'views.app.integration.connection.actions.disabled',
                closeLabel: 'global.form.cancel'
            });
            if (!confirmed || this.gone) {
                if (!this.gone) {
                    this.busy = false;
                }
                return;
            }
        }
        this.busy = true;
        try {
            await this.integrationConnectionAdmin.setStatus(this.connection, status);
            this.toast('success', this.intl.t(`views.app.integration.connection.done.${status}`));
        } catch (error) {
            this.toast('error', firstMessage(error) ?? this.intl.t('views.app.integration.connection.statusFailed'));
        } finally {
            if (!this.gone) {
                this.busy = false;
            }
        }
    }

    /**
     * A test finished: the connection and its health are Gaia's to say now (a pass makes a needs_attention connection
     * active), so the record is read again.
     *
     * @method testFinished
     * @return {Promise}
     */
    @action
    async testFinished() {
        await this.integrationConnectionAdmin.refresh(this.connection);
    }

    @action
    openDelete() {
        this.showDelete = true;
    }

    @action
    closeDelete() {
        this.showDelete = false;
    }

    /**
     * Deletes the connection (Gaia deactivates its service user) and goes back to the Integrations tab. A refusal
     * keeps the dialog open.
     *
     * @method remove
     * @return {Promise<Boolean>} true when it was deleted
     */
    @action
    async remove() {
        let workspace = this.model.workspace;
        try {
            await this.integrationConnectionAdmin.remove(this.connection);
        } catch (error) {
            this.toast('error', firstMessage(error) ?? this.intl.t('views.app.integration.connection.deleteFailed'));
            return false;
        }
        this.toast('success', this.intl.t('views.app.integration.connection.deleted'));
        if (!this.gone) {
            this.showDelete = false;
            this.router.transitionTo('app.workspace.settings.integrations', workspace.shortCode);
        }
        return true;
    }

    toast(kind, text) {
        this.toasts.show({ text, kind });
    }

    get gone() {
        return isDestroying(this) || isDestroyed(this);
    }
}
