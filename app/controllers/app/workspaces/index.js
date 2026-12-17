import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { inject as controller } from '@ember/controller';
import PrometheusListController from 'prometheus/controllers/prometheus/list';

/**
 * The controller of the workspaces list
 *
 * @class Index
 * @namespace Prometheus.Controllers.Workspaces
 * @module App
 * @extends PrometheusListController
 */
export default class AppWorkspacesIndexController extends PrometheusListController {
    @controller('app') appController;

    @tracked querySchema = null;

    /**
     * Whether the New workspace modal dialog is open
     *
     * @property creatingWorkspace
     * @type Boolean
     * @public
     */
    @tracked creatingWorkspace = false;

    sort = 'Workspace.name';
    order = 'asc';

    /**
     * The users available to pick as the workspace manager, formatted for `FormFields::FieldRelate`.
     *
     * @property usersList
     * @type Array
     * @public
     */
    get usersList() {
        return this.appController.usersList;
    }

    get columns() {
        return [
            { key: 'name', label: this.intl.t('views.app.workspace.list.name'), sortable: true, sortKey: 'Workspace.name', role: 'main' },
            { key: 'shortCode', label: this.intl.t('views.app.workspace.list.shortCode'), sortable: true, sortKey: 'Workspace.shortCode' },
            { key: 'projectCount', label: this.intl.t('views.app.workspace.list.projects'), sortable: true, sortKey: 'Workspace.projectCount' },
            { key: 'memberCount', label: this.intl.t('views.app.workspace.list.members'), sortable: true, sortKey: 'Workspace.memberCount' },
            { key: 'createdBy', label: this.intl.t('views.app.workspace.list.createdBy'), sortable: true, sortKey: 'createdBy.name' },
            { key: 'dateCreated', label: this.intl.t('views.app.workspace.list.createdOn'), sortable: true, sortKey: 'Workspace.dateCreated', role: 'lo' }
        ];
    }

    /**
     * Opens the New workspace dialog
     *
     * @method openCreateDialog
     * @public
     */
    @action
    openCreateDialog() {
        this.creatingWorkspace = true;
    }

    /**
     * Closes the New workspace dialog
     *
     * @method closeCreateDialog
     * @public
     */
    @action
    closeCreateDialog() {
        this.creatingWorkspace = false;
    }

    /**
     * Goes to the newly created workspace's Overview; leaving the route closes the dialog via `resetController`
     *
     * @method workspaceCreated
     * @param {Workspace} workspace
     * @return {Transition}
     * @public
     */
    @action
    workspaceCreated(workspace) {
        return this.router.transitionTo('app.workspace.index', workspace.shortCode);
    }
}
