/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { service } from "@ember/service";
import PrometheusListController from "prometheus/controllers/prometheus/list";
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import format from "prometheus/utils/data/format";
import { workspaceIdOf, withWorkspace } from "prometheus/utils/project/workspace-filter";

/**
 * This controller is used for the project list
 *
 * @class AppProjectsIndexController
 * @namespace Prometheus.Controllers
 * @module App.Projects
 * @extends List
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class AppProjectsIndexController extends PrometheusListController {
    /**
     * Toasts service, shows the messages to the user
     *
     * @property toasts
     * @type Service
     * @private
     */
    @service toasts;


    /**
     * The ezSearch schema of the projects, loaded by the route.
     *
     * @property querySchema
     * @type Object
     */
    @tracked querySchema = null;

    /**
     * The workspaces seen in the listed projects, kept while filtering so the buttons stay.
     *
     * @property knownWorkspaces
     * @type Map
     */
    @tracked knownWorkspaces = new Map();

    /**
     * The id of the workspace the list is filtered by, null for all
     *
     * @property activeWorkspaceId
     * @type String
     */
    get activeWorkspaceId() {
        return workspaceIdOf(this.query);
    }

    /**
     * The workspaces to filter by: those of the listed projects, with the ones seen before
     *
     * @property workspaceOptions
     * @type Array
     */
    get workspaceOptions() {
        let known = new Map(this.knownWorkspaces);
        for (let project of this.model?.slice?.() ?? []) {
            let workspace = project.belongsTo('workspace').value();
            if (workspace) {
                known.set(String(workspace.id), workspace);
            }
        }
        return [...known.values()].sort((a, b) => String(a.name).localeCompare(String(b.name)));
    }

    /**
     * Whether there are too many workspaces for buttons
     *
     * @property manyWorkspaces
     * @type Boolean
     */
    get manyWorkspaces() {
        return this.workspaceOptions.length > 5;
    }

    /**
     * Filters the list by a workspace, empty for all
     *
     * @method filterByWorkspace
     * @param {String|null} workspaceId
     */
    @action filterByWorkspace(workspaceId) {
        this.knownWorkspaces = new Map(this.workspaceOptions.map(w => [String(w.id), w]));
        this.applyQuery(withWorkspace(this.query, workspaceId));
    }

    /**
     * Filters the list by the workspace chosen in the relate field
     *
     * @method selectWorkspace
     * @param {Workspace|null} workspace
     */
    @action selectWorkspace(workspace) {
        this.filterByWorkspace(workspace ? workspace.id : null);
    }

    /**
     * What the shared ezSearch saved-search actions need for projects.
     *
     * @method savedSearchContext
     * @return {Object}
     */
    savedSearchContext() {
        return { relatedTo: 'project', messagePrefix: 'views.app.project.list.savedsearch' };
    }

    /**
     * This property stores the field on which the page if currently sored on
     *
     * @property sort
     * @for Index
     * @type String
     * @private
     */
    sort = 'Project.dateModified';

    /**
     * Adds a row to the selection of the current page or removes it. The table draws buttons, not checkboxes,
     * so `isAllSelected` (every row of the page selected) is counted from the ids, not read from the DOM.
     *
     * @method selectRow
     * @param {String} id the id of the row's record
     * @param {Boolean} isChecked whether the row is now selected
     * @public
     */
    @action selectRow(id, isChecked) {
        this.setRowsSelected([id], isChecked);
    }

    /**
     * Selects or deselects every shown row; the table's header checkbox reports this.
     *
     * @method selectRows
     * @param {Array} rows the rows shown
     * @param {Boolean} isChecked whether they are now selected
     * @public
     */
    @action selectRows(rows, isChecked) {
        this.setRowsSelected(Array.from(rows).map((row) => String(row.id)), isChecked);
    }

    /**
     * Updates the current page's selected ids in one pass, then the counts.
     *
     * @method setRowsSelected
     * @param {Array} ids the ids to select or deselect
     * @param {Boolean} isChecked whether they are now selected
     * @private
     */
    setRowsSelected(ids, isChecked) {
        let page = this.page.toString();
        let current = this.selectedIds[page] || [];
        let next = isChecked ? [...new Set([...current, ...ids])] : current.filter((item) => !ids.includes(item));

        if (next.length) {
            this.selectedIds[page] = next;
        } else {
            delete this.selectedIds[page];
        }
        let shown = Array.from(this.model).map((row) => String(row.id));
        this.isAllSelected = shown.length > 0 && shown.every((id) => next.includes(id));
        this.selectedCount = this.getTotalSelectedCount();
    }

    /**
     * The columns of the list's `<AppUi::DataTable>`; the template's cell block draws them.
     *
     * @property columns
     * @type Array
     */
    get columns() {
        let t = (key) => this.intl.t(`views.app.project.list.${key}`);
        return [
            { key: 'name', label: t('name'), sortable: true, sortKey: 'Project.name', role: 'main' },
            { key: 'workspace', label: t('workspace'), role: 'lo' },
            { key: 'openIssueCount', label: t('openIssues') },
            { key: 'activeMilestoneName', label: t('activeMilestone'), role: 'lo' },
            { key: 'manager', label: t('manager'), sortable: true, sortKey: 'manager.name', role: 'lo' },
            { key: 'status', label: t('status'), sortable: true, sortKey: 'Project.status' },
            { key: 'members', label: t('members'), role: 'lo' },
            { key: 'dateModified', label: t('date'), sortable: true, sortKey: 'Project.dateModified', role: 'lo' }
        ];
    }

    /**
     * Formatted project status options for the mass update dialog.
     *
     * @property statusOptions
     * @type {Array}
     * @for AppProjectsIndexController
     * @public
     */
    get statusOptions() {
        return (new format(this)).getList('views.app.project.lists.status');
    }

    /**
     * This function is used to navigate the user to the detail page
     * for the project
     *
     * @method openDetail
     * @param {Prometheus.Model.Project} project the project model to which we have to navigate to
     * @public
     */
    @action openDetail(project) {
        Logger.debug("Prometheus.Controllers.Projects.Index::openDetail");
        this.router.transitionTo('app.project.index', { shortcode: project.shortCode });
        Logger.debug("-Prometheus.Controllers.Projects.Index::openDetail");
    }

    /**
     * Updates selected projects with values from the mass update model.
     *
     * @method massUpdateProject
     * @for AppProjectsIndexController
     * @public
     * @action
     */
    @action
    async massUpdateProject() {
        Logger.debug('AppProjectsIndexController::massUpdateProject');
        let selectedIds = this.getSelectedIds();
        let messenger = this.toasts.show({ kind: 'info', text: this.intl.t('views.app.module.list.massUpdate.updating', {moduleName: 'projects'}), duration: 0 });

        try {
            for (let id of selectedIds) {
                let project = this.store.peekRecord('project', id);
                if (this.massUpdateModel.get('status')) {
                    project.set('status', this.massUpdateModel.get('status'));
                }
                await project.save();
            }
            messenger.update({ kind: 'success', text: this.intl.t('views.app.module.list.massUpdate.updated', {moduleName: 'Projects', count: selectedIds.length}) });
        } catch (error) {
            messenger.update({ kind: 'error', text: this.intl.t('views.app.module.list.massUpdate.error', {moduleName: 'projects'}) });
        }
        this.removeMassUpdateDialog();
        Logger.debug('-AppProjectsIndexController::massUpdateProject');
    }

    /**
     * This function is used to help navigate to the create project page
     *
     * @method createProject
     * @public
     */
    @action createProject() {
        Logger.debug("Prometheus.Controllers.Projects.Index::createProject()");
        this.router.transitionTo('app.projects.create');
        Logger.debug("-Prometheus.Controllers.Projects.Index::createProject()");
    }

    /**
     * This function is used to copy a public saved search
     *
     * @method copySearch
     * @public
     */
    @action copySearch(search) {
        Logger.debug('Prometheus.Controllers.Projects.Index->copySearch');
        let _self = this;

        let _savedSearch = _self.get('newSavedsearch');
        _savedSearch.set('relatedTo', 'project');
        _savedSearch.set('searchquery', search.get('searchquery'));
        _savedSearch.set('name', search.get('name'));
        _savedSearch.set('public', 0);

        _savedSearch.save().then(function (data) {
            _self.savedsearches = [..._self.savedsearches, data];
            let newSavedSearch = _self.get('store').createRecord('savedsearch');
            _self.set('newSavedsearch', newSavedSearch);

            _self.toasts.show({ kind: 'success', text: _self.intl.t("views.app.project.list.savedsearch.copied", { name: data.get('name') }) });

        });

        Logger.debug('-Prometheus.Controllers.Projects.Index->copySearch');
    }

    /**
     * This function is used to delete a saved search
     *
     * @method deleteSearch
     * @public
     */
    @action deleteSearch(search) {
        Logger.debug('Prometheus.Controllers.Projects.Index->deleteSearch');
        let _self = this;
        let toBeDeleted = _self.get('savedsearches').find((item) => item.id === search.get('id'));

        let deleting = _self.toasts.show({
            kind: 'info',
            text: _self.intl.t("views.app.project.list.savedsearch.delete", { name: search.get('name') }),
            actionLabel: _self.intl.t("views.app.project.list.savedsearch.confirmdelete"),
            onAction: function () {
                // destroy the record, then confirm in the same toast
                toBeDeleted.destroyRecord().then(function () {
                            // remove from the view by updating the model
                            _self.savedsearches = _self.savedsearches.filter((item) => item !== toBeDeleted);

                    deleting.update({
                        kind: 'success',
                        text: _self.intl.t("views.app.project.list.savedsearch.deleted", { name: search.get('name') })
                    });
                });
            }
        });

        Logger.debug('-Prometheus.Controllers.Projects.Index->deleteSearch');
    }
}
