/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller, { inject as controller } from '@ember/controller';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { cached, tracked } from '@glimmer/tracking';
import { bounds } from 'prometheus/utils/workflow/node-geometry';
import RunSession from 'prometheus/utils/workflow/run-session';
import DryRunSession from 'prometheus/utils/workflow/dry-run-session';
import { customFieldRequests, webhookFields } from 'prometheus/utils/workflow/webhook-fields';
import { defaultsFor, fillEmpty, mappingSource } from 'prometheus/utils/workflow/default-mapping';
import { triggerFields, variableNames, withVariables } from 'prometheus/utils/workflow/node-config';
import { allowsFanOut } from 'prometheus/utils/workflow/node-catalog';
import { draftSnapshot, normaliseSnapshot } from 'prometheus/utils/workflow/snapshot';
import WorkflowGraph from 'prometheus/utils/workflow/graph';
import UrlState from 'prometheus/utils/state/url-state';

/**
 * The editor's URL param: the number of the published version shown read-only, empty for the draft
 */
export const WORKFLOW_PARAMS = Object.freeze({
    version: { default: '', type: 'string' }
});

/**
 * The gap between a node added from the palette and the nodes above it
 *
 * @property ADD_GAP
 * @type Number
 * @private
 */
const ADD_GAP = 40;

/**
 * The workflow editor: the header fields, the graph edits the canvas and palette ask for, the selected node
 * and saving. The model is { workflow, graph, projects }.
 *
 * @class AppWorkflowPageController
 * @namespace Prometheus.Controllers
 * @extends Ember.Controller
 */
export default class AppWorkflowPageController extends Controller {
    /**
     * The toasts service, where the page's messages are posted.
     *
     * @property toasts
     * @type {Prometheus.Services.ToastsService}
     * @public
     */
    @service toasts;

    /**
     * @property intl
     * @type Ember.Service
     * @public
     */
    @service intl;

    /**
     * @property breadcrumb
     * @type Ember.Service
     * @public
     */
    @service breadcrumb;

    /**
     * @property router
     * @type Ember.Service
     * @public
     */
    @service router;

    /**
     * @property workflowGraph
     * @type Ember.Service
     * @public
     */
    @service workflowGraph;

    /**
     * @property workflowRuns
     * @type Ember.Service
     * @public
     */
    @service workflowRuns;

    /**
     * @property confirmPrompt
     * @type Ember.Service
     * @private
     */
    @service confirmPrompt;

    /**
     * The app controller, for the users the actor pickers list
     *
     * @property appController
     * @type Controller
     * @private
     */
    @controller('app') appController;

    /**
     * The runs panels and the run drawn on the flow
     *
     * @property runSession
     * @type RunSession
     * @public
     */
    runSession = new RunSession({
        service: this.workflowRuns,
        onFailure: (kind, error) => this._postRunFailure(kind, error)
    });

    /**
     * The dry run of the dry-run panel and the result drawn on the flow
     *
     * @property dryRun
     * @type DryRunSession
     * @public
     */
    dryRun = new DryRunSession({
        store: this.store,
        onFailure: error => this._post(this._errorMessage(error, this.intl.t('views.app.workflow.dryRun.failed')), 'error')
    });

    /**
     * The node shown in the properties box
     *
     * @property selectedNode
     * @type GraphNode
     * @public
     */
    @tracked selectedNode = null;

    /**
     * @property isSaving
     * @type Boolean
     * @public
     */
    @tracked isSaving = false;

    /**
     * @property store
     * @type Ember.Service
     * @public
     */
    @service store;

    /**
     * Publishes a workflow and reads its versions
     *
     * @property workflowVersions
     * @type Ember.Service
     * @public
     */
    @service workflowVersions;

    /**
     * @property workflowCatalog
     * @type Ember.Service
     * @public
     */
    @service workflowCatalog;

    /**
     * The custom fields of the webhook triggers' connections
     *
     * @property integrationFieldList
     * @type Service
     * @public
     */
    @service integrationFieldList;

    /**
     * @property queryParams
     * @type Array
     * @public
     */
    queryParams = Object.keys(WORKFLOW_PARAMS);

    /**
     * The version in the URL, empty for the draft
     *
     * @property version
     * @type String
     * @public
     */
    version = '';

    /**
     * @property urlState
     * @type UrlState
     * @public
     */
    urlState = new UrlState(this, { schema: WORKFLOW_PARAMS, routeName: 'app.workflow.page' });

    /**
     * Every version of the workflow, newest first
     *
     * @property versions
     * @type Array
     * @public
     */
    @tracked versions = [];

    /**
     * Whether the version list failed to load
     *
     * @property versionsFailed
     * @type Boolean
     * @public
     */
    @tracked versionsFailed = false;

    /**
     * The version open read-only, null while the draft is edited
     *
     * @property viewedVersion
     * @type Workflowversion
     * @public
     */
    get viewedVersion() {
        let number = this.urlState.values.version;
        if (!number) {
            return null;
        }
        return this.versions.find(version => String(version.number) === String(number)) ?? null;
    }

    /**
     * Whether the URL names a version the list has not resolved yet
     *
     * @property isVersionPending
     * @type Boolean
     * @public
     */
    get isVersionPending() {
        return Boolean(this.urlState.values.version) && !this.viewedVersion && !this.versionsLoaded && !this.versionsFailed;
    }

    /**
     * The graph the canvas draws: the open version's snapshot, or the draft
     *
     * @property shownGraph
     * @type WorkflowGraph
     * @public
     */
    @cached get shownGraph() {
        let version = this.viewedVersion;
        if (!version) {
            return this.model?.graph;
        }
        return WorkflowGraph.fromSnapshot(version.graph);
    }

    /**
     * The versions as switcher items: publisher and age muted, the active one marked
     *
     * @property versionItems
     * @type Array
     * @public
     */
    get versionItems() {
        let workflow = this.model?.workflow;
        let activeNumber = workflow?.status === 'Active' ? Number(workflow.version) : null;
        return this.versions.map(version => ({
            number: version.number,
            publisher: this._userName(version.publishedBy),
            publishedAt: version.publishedAt,
            active: Number(version.number) === activeNumber
        }));
    }

    /**
     * Who published the open version
     *
     * @property viewedPublisher
     * @type String
     * @public
     */
    get viewedPublisher() {
        return this._userName(this.viewedVersion?.publishedBy);
    }

    /**
     * The action of the read-only banner
     *
     * @property backToDraftActions
     * @type Array
     * @public
     */
    get backToDraftActions() {
        return [{ label: this.intl.t('views.app.workflow.editor.backToDraft'), onAction: () => this.openVersion(null) }];
    }

    /**
     * Opens a version read-only, or the draft when no number is given
     *
     * @method openVersion
     * @param {Number} number
     * @public
     */
    @action openVersion(number) {
        this.selectedNode = null;
        this.urlState.set({ version: number ? String(number) : '' });
    }

    /**
     * Whether the compare-versions dialog is open
     *
     * @property showCompare
     * @type Boolean
     * @public
     */
    @tracked showCompare = false;

    /**
     * @method openCompare
     * @public
     */
    @action openCompare() {
        this.showCompare = true;
    }

    /**
     * @method closeCompare
     * @public
     */
    @action closeCompare() {
        this.showCompare = false;
    }

    /**
     * @method _userName
     * @param {String} id
     * @return {String}
     * @private
     */
    _userName(id) {
        let user = (this.users ?? []).find(entry => String(entry.value ?? entry.id) === String(id));
        return user?.label ?? user?.name ?? '';
    }

    /**
     * Whether a publish is in flight; a second click meanwhile is dropped
     *
     * @property isPublishing
     * @type Boolean
     * @public
     */
    @tracked isPublishing = false;

    /**
     * The latest published version of the workflow, null when it has none or the versions could not be loaded
     *
     * @property latestVersion
     * @type Workflowversion
     * @public
     */
    @tracked latestVersion = null;

    /**
     * Whether the versions were loaded; the unpublished-changes marker is hidden while they are not
     *
     * @property versionsLoaded
     * @type Boolean
     * @public
     */
    @tracked versionsLoaded = false;

    /**
     * The saved draft in the shape of a version's graph, to compare with the latest version
     *
     * @property savedSnapshot
     * @type Object
     * @public
     */
    @tracked savedSnapshot = null;

    /**
     * The messages of the last refused publish, shown above the editor
     *
     * @property publishErrors
     * @type Array
     * @public
     */
    @tracked publishErrors = [];

    /**
     * Whether the saved draft differs from the latest version; false for a workflow with no version
     *
     * @property hasUnpublishedChanges
     * @type Boolean
     * @public
     */
    get hasUnpublishedChanges() {
        if (!this.latestVersion || !this.versionsLoaded || !this.savedSnapshot) {
            return false;
        }
        return JSON.stringify(this.savedSnapshot) !== JSON.stringify(normaliseSnapshot(this.latestVersion.graph));
    }

    /**
     * Whether Publish can be used: the workflow has no version yet, or the draft differs from the latest one
     *
     * @property canPublish
     * @type Boolean
     * @public
     */
    get canPublish() {
        let workflow = this.model?.workflow;
        if (!workflow || workflow.isNew) {
            return false;
        }
        if (!this.latestVersion) {
            return true;
        }
        return this.hasUnpublishedChanges || this.model.graph.hasUnsavedChanges;
    }

    /**
     * The tooltip of a disabled Publish
     *
     * @property publishTitle
     * @type String
     * @public
     */
    get publishTitle() {
        if (this.model?.workflow?.isNew) {
            return this.intl.t('views.app.workflow.editor.saveFirst');
        }
        if (!this.canPublish && this.latestVersion) {
            return this.intl.t('views.app.workflow.editor.noChanges', { version: this.latestVersion.number });
        }
        return null;
    }

    /**
     * The milestones a test run of a milestone trigger can pick, as picker options
     *
     * @property milestoneOptions
     * @type Array
     * @public
     */
    @tracked milestoneOptions = [];

    /**
     * The module of the record the test run runs against: the module of the workflow's trigger, when it is a
     * Milestone; Gaia assumes Issue otherwise
     *
     * @property dryRunEntityType
     * @type String
     * @public
     */
    get dryRunEntityType() {
        let kinds = (this.model?.graph?.nodes ?? []).filter(node => node.category === 'trigger').map(node => node.kind);
        let events = this.model?.catalog?.events ?? [];
        let isMilestone = kinds.includes('milestone.completed')
            || events.some(event => kinds.includes(event.name ?? event.id) && event.module === 'Milestone');
        return isMilestone ? 'Milestone' : 'Issue';
    }

    /**
     * The payload paths the workflow's triggers offer to filters, field pickers and expressions
     *
     * @property payloadFields
     * @type Array
     * @public
     */
    get payloadFields() {
        let nodes = this.model?.graph?.nodes ?? [];
        let catalog = this.model?.catalog ?? {};
        let fields = [...triggerFields(nodes, catalog.events ?? []), ...webhookFields(nodes, catalog.connections ?? [], catalog.connectors ?? [], this.integrationFieldList.fieldsByKey)];
        return withVariables(fields, variableNames(nodes));
    }

    /**
     * The state of the custom field list of the selected webhook trigger (`loading`, `slow`, `ready`, `failed` and its
     * message), or null when its connector lists none
     *
     * @property customFieldsState
     * @type Object|null
     * @public
     */
    get customFieldsState() {
        let catalog = this.model?.catalog ?? {};
        let [request] = customFieldRequests(this.selectedNode ? [this.selectedNode] : [], catalog.connections ?? [], catalog.connectors ?? []);
        return request ? (this.integrationFieldList.states[request.key] ?? null) : null;
    }

    /**
     * Where the step defaults come from: the default mappings of the workflow's webhook trigger and its record type
     *
     * @property mappingSource
     * @type Object
     * @public
     */
    get mappingSource() {
        let catalog = this.model?.catalog ?? {};
        return mappingSource(this.model?.graph?.nodes ?? [], catalog.connections ?? [], catalog.connectors ?? [], this.dryRunEntityType);
    }

    /**
     * The users the actor pickers list
     *
     * @property users
     * @type Array
     * @public
     */
    get users() {
        return this.appController.usersList;
    }

    /**
     * @property projectOptions
     * @type Array
     * @public
     */
    get projectOptions() {
        return (this.model?.projects ?? []).map(project => ({ value: String(project.id), label: project.name }));
    }

    /**
     * The project options the workflow is scoped to; none means every project
     *
     * @property selectedScope
     * @type Array
     * @public
     */
    get selectedScope() {
        let ids = this._scopeIds();
        return this.projectOptions.filter(option => ids.includes(option.value));
    }

    /**
     * Gaia keeps an Active workflow's graph read-only until it is saved as Draft or Disabled; its nodes can
     * still be moved. Gaia enforces the lock; this only hides the controls it would refuse.
     *
     * @property isGraphLocked
     * @type Boolean
     * @public
     */
    get isGraphLocked() {
        // Gaia lets the draft be edited while a version is active; only an open version is read-only.
        // A version asked for in the URL stays locked until the list resolves it.
        return Boolean(this.viewedVersion) || this.isVersionPending;
    }

    /**
     * The path of the shown run over the flow, null when no run is shown
     *
     * @property trace
     * @type RunTrace
     * @public
     */
    get trace() {
        return this.dryRun.trace ?? this.runSession.trace;
    }

    /**
     * Opens the list of the workflow's runs
     *
     * @method showRuns
     * @public
     */
    @action showRuns() {
        this.dryRun.clear();
        return this.runSession.showRuns(this.model.workflow.id);
    }

    /**
     * Opens the dry-run panel
     *
     * @method showDryRun
     * @public
     */
    @action showDryRun() {
        this.dryRun.clear();
        this.runSession.open('dryrun');
        return this._loadMilestones();
    }

    /**
     * Closes the open panel and the run drawn on the flow
     *
     * @method closePanel
     * @public
     */
    @action closePanel() {
        this.dryRun.clear();
        this.runSession.close();
    }

    /**
     * Dry-runs the draft or a version for a sample and draws the path it takes
     *
     * @method runDryRun
     * @param {Object} request source, sample, outcomes
     * @public
     */
    @action runDryRun({ source, sample, outcomes }) {
        return this.dryRun.start({ workflowId: this.model.workflow.id, source, sample, outcomes });
    }

    /**
     * @property versionLabel
     * @type Function
     * @public
     */
    versionLabel = number => this.intl.t('views.app.workflow.dryRun.version', { number });

    /**
     * Drops the shown dry run when the panel's form changes
     *
     * @method clearDryRun
     * @public
     */
    @action clearDryRun() {
        this.dryRun.clear();
    }

    /**
     * Loads the workspace's connections and connectors into the catalog the properties box reads, when the
     * workflow is an integration flow. The latest call wins: a slower, older answer is dropped.
     *
     * @method loadIntegrations
     * @public
     */
    @action async loadIntegrations() {
        let model = this.model;
        let workflow = model?.workflow;
        if (!workflow || workflow.kind !== 'integration_flow') {
            return;
        }
        let call = (this._integrationsCall ?? 0) + 1;
        this._integrationsCall = call;
        let loaded;
        try {
            loaded = await this.workflowCatalog.loadIntegrations(workflow.workspaceId);
        } catch (error) {
            console.error('Loading the integrations failed', error);
            return;
        }
        if (this.isDestroying || this.isDestroyed || call !== this._integrationsCall || this.model !== model) {
            return;
        }
        this.model = { ...model, catalog: { ...model.catalog, ...loaded } };
    }

    /**
     * @method changeScope
     * @param {Array} options
     * @public
     */
    @action changeScope(options) {
        this.model.workflow.scope = JSON.stringify(options.map(option => option.value));
    }

    /**
     * Adds a node of a kind at a canvas point, or under the other nodes when no point is given
     *
     * @method addNode
     * @param {String} category
     * @param {String} kind
     * @param {Object} point x and y
     * @public
     */
    @action addNode(category, kind, point = null) {
        this.dryRun.clear();
        if (this.isGraphLocked) {
            return;
        }
        let graph = this.model.graph;
        if (!point) {
            let box = bounds(graph.nodes);
            point = box ? { x: box.minX, y: box.maxY + ADD_GAP } : { x: ADD_GAP, y: ADD_GAP };
        }
        let node = graph.addNode(category, kind, point.x, point.y);
        let catalog = this.model?.catalog ?? {};
        let defaults = defaultsFor(this.mappingSource, kind, node.config, catalog.connections, catalog.connectors);
        let { config, count } = fillEmpty(node.config, defaults);
        if (count) {
            graph.updateNode(node, node.name, config);
        }
        this.selectedNode = node;
    }

    /**
     * Applies the name and settings the step form drafted to the step
     *
     * @method applyNode
     * @param {GraphNode} node
     * @param {String} name
     * @param {Object} config
     * @param {Array} optionalPorts the error and compensate ports the step keeps
     * @param {Array} outcomes the business outcomes of the operation a connector action calls
     * @return {String} the port that still has an edge though its setting is cleared, which refuses the apply
     * @public
     */
    @action applyNode(node, name, config, optionalPorts, outcomes) {
        this.dryRun.clear();
        if (this.isGraphLocked) {
            return undefined;
        }
        let refused = this.model.graph.refusedPort(node, config, optionalPorts);
        if (!refused) {
            this.model.graph.updateNode(node, name, config, optionalPorts, outcomes);
        }
        return refused;
    }

    /**
     * Moves a step on the canvas
     *
     * @method moveNode
     * @param {GraphNode} node
     * @param {Number} x
     * @param {Number} y
     * @public
     */
    @action moveNode(node, x, y) {
        this.model.graph.moveNode(node, x, y);
    }

    /**
     * @method selectNode
     * @param {GraphNode} node
     * @public
     */
    @action selectNode(node) {
        this.selectedNode = node;
    }

    /**
     * @method removeNode
     * @param {GraphNode} node
     * @public
     */
    @action removeNode(node) {
        this.dryRun.clear();
        if (this.isGraphLocked) {
            return;
        }
        this.model.graph.removeNode(node);
        if (this.selectedNode === node) {
            this.selectedNode = null;
        }
    }

    /**
     * @method connect
     * @param {GraphNode} from
     * @param {String} port
     * @param {GraphNode} to
     * @public
     */
    @action connect(from, port, to) {
        this.dryRun.clear();
        if (!this.isGraphLocked) {
            let edge = this.model.graph.connect(from, port, to);
            if (!edge && allowsFanOut(from?.category, from?.kind, port) && to !== from && to?.hasInput) {
                this._post(this.intl.t('views.app.workflow.config.branchExists'), 'info');
            }
        }
    }

    /**
     * @method removeEdge
     * @param {GraphEdge} edge
     * @public
     */
    @action removeEdge(edge) {
        this.dryRun.clear();
        if (!this.isGraphLocked) {
            this.model.graph.removeEdge(edge);
        }
    }

    /**
     * Saves the workflow fields, then the graph; the status is not changed
     *
     * @method save
     * @public
     */
    @action async save() {
        this.dryRun.clear();
        if (this.isSaving || this.isPublishing) {
            return;
        }
        await this._saveDraft(true);
    }

    /**
     * Saves the draft, then opens the publish dialog with the projected load
     *
     * @method publish
     * @public
     */
    @action async publish() {
        if (this.isSaving || this.isPublishing || !this.canPublish) {
            return;
        }
        this.isPublishing = true;
        let ready = false;
        try {
            let { workflow, graph } = this.model;
            if (workflow.hasDirtyAttributes || graph.hasUnsavedChanges) {
                let saved = await this._saveDraft(false);
                if (!saved) {
                    return;
                }
            }
            this.publishErrors = [];
            ready = true;
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.isPublishing = false;
                // opened after the flag is cleared, so a quick confirm is not ignored as "already publishing"
                this.showPublishDialog = ready;
            }
        }
    }

    /**
     * Whether the publish dialog is open
     *
     * @property showPublishDialog
     * @type Boolean
     * @public
     */
    @tracked showPublishDialog = false;

    /**
     * Closes the publish dialog
     *
     * @method closePublishDialog
     * @public
     */
    @action closePublishDialog() {
        this.showPublishDialog = false;
    }

    /**
     * Publishes the saved draft as a new version. Resolves to { refusal } with the estimate when Gaia refused
     * the load, so the dialog shows it; to { done: true } otherwise (published, or refused for another reason
     * that is shown on the page).
     *
     * @method publishVersion
     * @param {Boolean} confirmLoad the person accepted a load near the limit
     * @return {Promise}
     * @public
     */
    @action async publishVersion(confirmLoad) {
        if (this.isPublishing) {
            return { done: false };
        }
        this.isPublishing = true;
        try {
            let { workflow } = this.model;
            try {
                let version = await this.workflowVersions.publish(workflow, confirmLoad);
                this.latestVersion = version;
                this.versionsLoaded = true;
                this.versions = [version, ...this.versions.filter(entry => entry.id !== version.id)];
                this.versionsFailed = false;
                try {
                    await workflow.reload();
                } catch {
                    // the version exists; the status refreshes on the next load
                }
                this._post(this.intl.t('views.app.workflow.editor.published', { version: version.number }), 'success');
            } catch (error) {
                let estimate = this.workflowVersions.capacityRefusal(error);
                if (estimate) {
                    return { refusal: estimate };
                }
                await this._publishRefused(error);
            }
            return { done: true };
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.isPublishing = false;
            }
        }
    }

    /**
     * Disables an Active workflow, or activates the latest version of a Disabled one
     *
     * @method changeActivity
     * @param {String} status Active or Disabled
     * @public
     */
    @action async changeActivity(status) {
        let { workflow } = this.model;
        if (this.isSaving || this.isPublishing || workflow.hasDirtyAttributes) {
            return;
        }
        if (status === 'Disabled') {
            let confirmed = await this.confirmPrompt.ask({
                message: 'views.app.workflow.editor.disableConfirm',
                messageParams: { name: workflow.name },
                confirmLabel: 'views.app.workflow.editor.disable',
                closeLabel: 'global.form.cancel'
            });
            if (!confirmed || this.isDestroying || this.isDestroyed || this.isSaving || this.isPublishing) {
                return;
            }
        }
        this.isSaving = true;
        try {
            workflow.status = status;
            await workflow.save();
        } catch (error) {
            workflow.rollbackAttributes();
            this._post(this._errorMessage(error, this.intl.t('views.app.workflow.editor.saveFailed')), 'error');
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.isSaving = false;
            }
        }
    }

    /**
     * Closes the list of steps the last publish was refused for
     *
     * @method dismissPublishErrors
     * @public
     */
    @action dismissPublishErrors() {
        this.publishErrors = [];
    }

    /**
     * Reads the latest version and the saved draft, for the unpublished-changes marker
     *
     * @method loadVersions
     * @public
     */
    async loadVersions() {
        let workflow = this.model?.workflow;
        this.publishErrors = [];
        this.latestVersion = null;
        this.versionsLoaded = false;
        this.refreshSnapshot();
        if (!workflow || workflow.isNew) {
            return;
        }
        if (this._versionsFor !== workflow) {
            this._versionsFor = workflow;
            this.versions = [];
        }
        let token = (this._versionsToken = (this._versionsToken ?? 0) + 1);
        this.versionsFailed = false;
        try {
            let versions = await this.workflowVersions.list(workflow.id);
            if (this._versionsToken === token && this.model?.workflow === workflow && !this.isDestroying && !this.isDestroyed) {
                this.versions = versions;
                this.latestVersion = versions[0] ?? null;
                this.versionsLoaded = true;
                let wanted = this.urlState.values.version;
                if (wanted && !this.viewedVersion) {
                    this._post(this.intl.t('views.app.workflow.editor.versionNotFound', { version: wanted }), 'warn');
                    this.urlState.set({ version: '' });
                }
            }
        } catch {
            if (this._versionsToken === token && this.model?.workflow === workflow && !this.isDestroying && !this.isDestroyed) {
                this.versionsLoaded = false;
                this.versionsFailed = true;
                if (this.urlState.values.version) {
                    this.urlState.set({ version: '' });
                }
            }
        }
    }

    /**
     * Rebuilds the snapshot of the saved draft
     *
     * @method refreshSnapshot
     * @public
     */
    refreshSnapshot() {
        let graph = this.model?.graph;
        this.savedSnapshot = graph
            ? draftSnapshot(graph.nodes.map(node => node.record).filter(Boolean), graph.edges.map(edge => edge.record).filter(Boolean))
            : null;
    }

    /**
     * Saves the workflow and its graph through the workflow-graph service and toasts the outcome
     *
     * @method _saveDraft
     * @param {Boolean} announce toast a successful save
     * @return {Promise} resolves to true when the whole draft was saved
     * @private
     */
    async _saveDraft(announce) {
        let { workflow, graph } = this.model;
        if (!String(workflow.name ?? '').trim()) {
            this._post(this.intl.t('views.app.workflow.editor.nameRequired'), 'error');
            return false;
        }

        this.isSaving = true;
        try {
            let problems = await this.workflowGraph.saveWorkflow(workflow, graph);
            this.refreshSnapshot();
            if (problems) {
                this._post(this.intl.t('views.app.workflow.editor.savedWithProblems', { count: problems }), 'error');
            } else if (announce) {
                this._post(this.intl.t('views.app.workflow.editor.saved'), 'success');
            }
            this.afterSave(workflow, problems);
            return !problems;
        } catch (error) {
            this._post(this._errorMessage(error, this.intl.t('views.app.workflow.editor.saveFailed')), 'error');
            return false;
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.isSaving = false;
            }
        }
    }

    /**
     * Shows Gaia's reason for a refused publish; a version taken by another tab or nothing changed also
     * refreshes the latest version
     *
     * @method _publishRefused
     * @param {Error} error
     * @private
     */
    async _publishRefused(error) {
        let messages = (Array.isArray(error?.errors) ? error.errors : []).map(entry => entry?.detail).filter(Boolean);
        if (!messages.length) {
            messages = [this.intl.t('views.app.workflow.editor.publishFailed')];
        }
        if (messages.length === 1 && /no changes/i.test(messages[0])) {
            this._post(messages[0], 'error');
            await this.loadVersions();
            return;
        }
        this.publishErrors = messages;
    }

    /**
     * Runs after a save; the editor of a new workflow moves to the saved workflow
     *
     * @method afterSave
     * @param {Prometheus.Models.Workflow} workflow
     * @param {Number} problems the steps and connections that could not be saved
     * @protected
     */
    afterSave(workflow) {
        this.breadcrumb.setTitle('app.workflow.page', workflow.name);
    }

    /**
     * Loads the milestones of the workflow's scope for the test run picker, when the trigger is about milestones
     *
     * @method _loadMilestones
     * @private
     */
    async _loadMilestones() {
        if (this.dryRunEntityType !== 'Milestone') {
            return;
        }
        let request = this._milestoneRequest = (this._milestoneRequest ?? 0) + 1;
        this.milestoneOptions = [];
        let ids = this._scopeIds();
        let options = { sort: 'Milestone.name', order: 'ASC', limit: -1 };
        if (ids.length) {
            options.query = `(${ids.map(id => `(Milestone.projectId : ${id})`).join(' OR ')})`;
        }
        try {
            let milestones = await this.store.query('milestone', options);
            if (!this.isDestroying && !this.isDestroyed && request === this._milestoneRequest) {
                this.milestoneOptions = milestones.slice().map(milestone => ({ value: String(milestone.id), label: milestone.name }));
            }
        } catch {
            if (request === this._milestoneRequest) {
                this.milestoneOptions = [];
            }
        }
    }

    /**
     * The ids of the projects the workflow is scoped to; none means every project
     *
     * @property scopeIds
     * @type Array
     * @public
     */
    get scopeIds() {
        return this._scopeIds();
    }

    /**
     * The project ids in the workflow's scope
     *
     * @method _scopeIds
     * @return {Array}
     * @private
     */
    _scopeIds() {
        try {
            let ids = JSON.parse(this.model?.workflow?.scope || '[]');
            return Array.isArray(ids) ? ids.map(String) : [];
        } catch {
            return [];
        }
    }

    /**
     * Toasts a failed runs request
     *
     * @method _postRunFailure
     * @param {String} kind 'load'
     * @param {Error} error
     * @private
     */
    _postRunFailure(kind) {
        if (kind === 'poll') {
            this._post(this.intl.t('views.app.workflow.runs.pollFailed'), 'error');
        } else {
            this._post(this.intl.t('views.app.workflow.runs.loadFailed'), 'error');
        }
    }

    /**
     * The escaped messages of a Gaia error response, or the fallback when it has none
     *
     * @method _errorMessage
     * @param {Error} error
     * @param {String} fallback
     * @return {String}
     * @private
     */
    _errorMessage(error, fallback) {
        let messages = (Array.isArray(error?.errors) ? error.errors : []).map(entry => entry?.detail).filter(Boolean);
        return messages.length ? messages.join('; ') : fallback;
    }

    /**
     * @method _post
     * @param {String} message
     * @param {String} type
     * @private
     */
    _post(message, type) {
        this.toasts.show({ kind: type, text: message });
    }
}
