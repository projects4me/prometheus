/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/* global Logger */
import Service, { service } from '@ember/service';

/**
 * The called trigger of a workflow's active version: its declared inputs and outputs
 *
 * @method calledOf
 * @param {Workflow} workflow
 * @param {Array} versions the Workflowversion records of the candidates
 * @return {Object} { id, name, inputs, outputs }, nothing when the active version has no called trigger
 * @private
 */
function calledOf(workflow, versions) {
    let own = versions.filter(version => String(version.workflowId) === String(workflow.id));
    let active = own.find(version => Number(version.number) === Number(workflow.version))
        ?? own.sort((a, b) => Number(b.number) - Number(a.number))[0];
    let trigger = (active?.graph?.nodes ?? []).find(node => node.category === 'trigger' && node.kind === 'called');
    if (!trigger) {
        return null;
    }
    let outputs = trigger.config?.outputs;
    return {
        id: String(workflow.id),
        name: workflow.name,
        inputs: Array.isArray(trigger.config?.inputs) ? trigger.config.inputs.map(String) : [],
        outputs: outputs && typeof outputs === 'object' ? Object.keys(outputs) : []
    };
}

/**
 * Loads what the workflow editor's step forms pick from: Gaia's trigger catalog (the payload paths filters and
 * expressions use), the agents a run agent step can run and the workflows a sub-process can call. The trigger catalog only changes with a Gaia release, so
 * it is loaded once per session; the agents are read again each time an editor opens.
 *
 * @class WorkflowCatalogService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class WorkflowCatalogService extends Service {
    /**
     * @property store
     * @type Service
     * @private
     */
    @service store;

    /**
     * The pending or settled load of the trigger catalog, shared by every caller
     *
     * @property _events
     * @type Promise
     * @private
     */
    _events = null;

    /**
     * The trigger events and the agents. A list the user may not read loads as empty, so the editor still opens.
     *
     * @method load
     * @param {String} workflowId the workflow being edited, left out of the workflows a step can call
     * @return {Promise} resolves to { events, agents, callables, priorities }
     * @public
     */
    load(workflowId) {
        if (!this._events) {
            this._events = this._loadEvents().then((events) => {
                if (!events) {
                    this._events = null;
                }
                return events ?? [];
            });
        }
        return Promise.all([this._events, this._loadAgents(), this._loadCallables(workflowId), this._loadPriorities()]).then(([events, agents, callables, priorities]) => ({
            events,
            agents,
            callables,
            priorities
        }));
    }

    /**
     * Gaia's issue priorities, which a Create issue step picks from
     *
     * @method _loadPriorities
     * @return {Promise} resolves to [{ id, label }] in Gaia's order; empty when they could not be read
     * @private
     */
    async _loadPriorities() {
        let priorities = await this._readList(() => this.store.findAll('issuepriority', { reload: true }));
        return priorities
            .sort((a, b) => Number(a.sortOrder) - Number(b.sortOrder))
            .map(priority => ({ id: String(priority.id), label: priority.label }));
    }

    /**
     * The active workflows other than the edited one whose latest version starts with a called trigger.
     *
     * @method _loadCallables
     * @param {String} workflowId
     * @return {Promise} resolves to [{ id, name, inputs, outputs }]
     * @private
     */
    async _loadCallables(workflowId) {
        try {
            let workflows = (await this.store.query('workflow', { query: '(Workflow.status : Active)', sort: 'Workflow.name', order: 'ASC', limit: -1 }))
                .slice()
                .filter(workflow => String(workflow.id) !== String(workflowId));
            let ids = workflows.map(workflow => String(workflow.id)).filter(id => /^\d+$/.test(id));
            if (!ids.length) {
                return [];
            }
            let versions = (await this.store.query('workflowversion', {
                query: `(Workflowversion.workflowId CONTAINS ${ids.map(id => `'${id}'`).join(',')})`,
                limit: -1
            })).slice();
            return workflows.map(workflow => calledOf(workflow, versions)).filter(Boolean);
        } catch (error) {
            Logger.debug('WorkflowCatalogService: the callable workflows could not be read', error);
            return [];
        }
    }

    /**
     * The connections of the workspace and the connectors they use, for the inbound webhook trigger of an
     * integration flow. A list the user may not read loads as empty.
     *
     * @method loadIntegrations
     * @param {String} workspaceId
     * @return {Promise} resolves to { connections, connectors, issuetypes, projects }, the projects as [{ id, name, issuetypes: [{ id, name }], issuestatuses: [{ id, name }], members: [userId], milestones: [{ id, name }] }]
     * @public
     */
    async loadIntegrations(workspaceId) {
        if (!/^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(String(workspaceId ?? ''))) {
            return { connections: [], connectors: [], issuetypes: [], projects: [] };
        }
        let [connections, connectors, { issuetypes, projects }] = await Promise.all([
            this._readList(() => this.store.query('integrationconnection', {
                query: `(Integrationconnection.workspaceId : ${workspaceId})`,
                sort: 'Integrationconnection.name',
                order: 'ASC',
                limit: -1
            })),
            this._readList(() => this.store.findAll('integrationconnector')),
            this._loadIssuetypes(workspaceId)
        ]);
        return { connections, connectors, issuetypes, projects };
    }

    /**
     * The issue types a value map can pick from (the system types and the types of the workspace's projects, each
     * once) and the workspace's projects with the types each supports
     *
     * @method _loadIssuetypes
     * @param {String} workspaceId
     * @return {Promise} resolves to { issuetypes, projects }
     * @private
     */
    async _loadIssuetypes(workspaceId) {
        let [system, globalStatuses, projects] = await Promise.all([
            this._readList(() => this.store.query('issuetype', { query: '(Issuetype.system : 1)', sort: 'Issuetype.name', order: 'ASC', limit: -1 })),
            this._readList(() => this.store.query('issuestatus', { query: '(Issuestatus.system : 1)', sort: 'Issuestatus.sortOrder', order: 'ASC', limit: -1 })),
            this._readList(() => this.store.query('project', { query: `(Project.workspaceId : ${workspaceId})`, rels: 'issuetypes,issuestatuses,members,milestones', limit: -1 }))
        ]);
        let types = new Map(system.map(type => [String(type.id), type]));
        let lists = await Promise.all(projects.map(project => this._readList(async () => (await project.issuetypes) ?? [])));
        lists.flat().forEach(type => types.set(String(type.id), type));
        let statuses = await Promise.all(projects.map(project => this._readList(async () => (await project.issuestatuses) ?? [])));
        let members = await Promise.all(projects.map(project => this._readList(async () => (await project.members) ?? [])));
        let milestones = await Promise.all(projects.map(project => this._readList(async () => (await project.milestones) ?? [])));
        return {
            issuetypes: [...types.values()],
            projects: projects.map((project, index) => ({
                id: String(project.id),
                name: project.name,
                issuetypes: lists[index].map(type => ({ id: String(type.id), name: type.name })),
                issuestatuses: [...new Map([...globalStatuses, ...statuses[index]].map(status => [String(status.id), { id: String(status.id), name: status.name }])).values()],
                members: members[index].map(member => String(member.id)),
                milestones: milestones[index].map(milestone => ({ id: String(milestone.id), name: milestone.name }))
            }))
        };
    }

    /**
     * @method _readList
     * @param {Function} read
     * @return {Promise} resolves to the records, or an empty list when they could not be read
     * @private
     */
    async _readList(read) {
        try {
            return (await read()).slice();
        } catch (error) {
            Logger.debug('WorkflowCatalogService: the integrations could not be read', error);
            return [];
        }
    }

    /**
     * @method _loadEvents
     * @return {Promise} resolves to the Workflowevent records, or null when they could not be read
     * @private
     */
    async _loadEvents() {
        try {
            let events = await this.store.findAll('workflowevent');
            return events.slice();
        } catch (error) {
            Logger.debug('WorkflowCatalogService: the trigger catalog could not be read', error);
            return null;
        }
    }

    /**
     * @method _loadAgents
     * @return {Promise} resolves to the Agent records
     * @private
     */
    async _loadAgents() {
        try {
            let agents = await this.store.query('agent', {
                sort: 'Agent.name',
                order: 'ASC',
                rels: 'user',
                limit: -1
            });
            return agents.slice();
        } catch (error) {
            Logger.debug('WorkflowCatalogService: the agents could not be read', error);
            return [];
        }
    }
}
