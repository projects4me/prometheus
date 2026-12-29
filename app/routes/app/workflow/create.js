/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/* global Logger */
import { service } from '@ember/service';
import PageRoute from './page';
import WorkflowGraph from 'prometheus/utils/workflow/graph';
import { findConnector } from 'prometheus/utils/workspace/integrations';

/**
 * The editor of a new workflow, a Draft with an empty graph; it shares the page template
 *
 * @class Create
 * @namespace Prometheus.Routes
 * @module App.Workflow
 * @extends Page
 */
export default class AppWorkflowCreateRoute extends PageRoute {
    /**
     * @property templateName
     * @type String
     * @public
     */
    templateName = 'app/workflow/page';

    /**
     * The workspace of the selected project, where a new workflow starts when no `workspace` query param is given
     *
     * @property trackedProject
     * @type Ember.Service
     * @public
     */
    @service trackedProject;

    /**
     * A new workflow with an empty graph
     *
     * @method model
     * @param {Object} params the `workspace` query param picks the workspace the workflow belongs to
     * @returns {Promise}
     */
    async model(params) {
        Logger.debug('AppWorkflowCreateRoute::model');
        try {
            let [projects, catalog] = await Promise.all([this.loadProjects(), this.workflowCatalog.load()]);
            let workspaceId = params?.workspace || this.trackedProject.getProject()?.workspaceId || null;
            let kind = params?.kind === 'integration_flow' && this.acl.checkAccess('workspace.update') ? 'integration_flow' : null;
            let workflow = this.store.createRecord('workflow', {
                status: 'Draft',
                workspaceId,
                ...(kind ? { kind } : {})
            });
            let graph = new WorkflowGraph();
            if (kind && params?.connection) {
                try {
                    await this.startWithTrigger(graph, workspaceId, params.connection);
                } catch (error) {
                    // The preset is optional: the editor still opens with an empty graph
                    Logger.debug('AppWorkflowCreateRoute::startWithTrigger failed', error);
                }
            }
            return { workflow, graph, projects, catalog };
        } catch (error) {
            this.errorManager.handleError(error, { moduleName: 'workflow' });
        }
    }

    /**
     * Starts the graph with an inbound webhook trigger for a connection of the workspace whose connector declares
     * triggers, leaving the event type for the user to pick. Any other connection leaves the graph empty.
     *
     * @method startWithTrigger
     * @param {WorkflowGraph} graph
     * @param {String} workspaceId
     * @param {String} name the connection's name
     * @returns {Promise}
     * @private
     */
    async startWithTrigger(graph, workspaceId, name) {
        let { connections, connectors } = await this.workflowCatalog.loadIntegrations(workspaceId);
        let connection = connections.find(entry => entry.name === name);
        let connector = connection ? findConnector(connectors, connection) : null;
        if (Array.isArray(connector?.triggers) && connector.triggers.length > 0) {
            let node = graph.addNode('trigger', 'inbound_webhook', 40, 40);
            graph.updateNode(node, '', { connection: connection.name, eventType: '' });
        }
    }

    /**
     * Starts the editor of the new workflow with no node selected
     *
     * @method setupController
     * @param {Controller} controller
     * @param {Object} model
     * @private
     */
    setupController(controller, model) {
        controller.model = model;
        controller.selectedNode = null;
        controller.loadIntegrations();
    }

    /**
     * Drops the workflow when the user leaves without saving it
     *
     * @method resetController
     * @param {Controller} controller
     * @param {Boolean} isExiting
     * @private
     */
    resetController(controller, isExiting) {
        let workflow = controller.model?.workflow;
        if (isExiting) {
            controller.workspace = null;
            controller.kind = null;
            controller.connection = null;
        }
        if (isExiting && workflow?.isNew && !workflow.isSaving) {
            workflow.unloadRecord();
        }
    }
}
