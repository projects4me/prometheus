/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { postToast } from 'prometheus/utils/ui/post-toast';
import { scopeOf } from 'prometheus/utils/workflow/list-summary';
import { rowsOf } from 'prometheus/utils/workflow/agent-references';

/**
 * The Workflows box of an agent's detail page: the workflows that reference the agent, as the trigger, where
 * the agent is referenced, the scope and the status of each, with a link to the workflows list.
 *
 * @class AgentWorkflowsComponent
 * @namespace Prometheus.Components.Agent
 * @extends Glimmer.Component
 */
export default class AgentWorkflowsComponent extends Component {
	/**
	 * @property store
	 * @type Ember.Service
	 */
	@service store;

	/**
	 * @property intl
	 * @type Ember.Service
	 */
	@service intl;

	/**
	 * The rows of the box.
	 *
	 * @property rows
	 * @type Array
	 */
	@tracked rows = [];

	/**
	 * Whether the references were loaded.
	 *
	 * @property loaded
	 * @type Boolean
	 */
	@tracked loaded = false;

	/**
	 * Loads the references of the agent, then their workflows, the nodes of those and the projects named by
	 * their scope.
	 *
	 * @method load
	 */
	@action async load() {
		try {
			let references = (await this.store.query('workflowreference', {
				query: `((Workflowreference.entityType : Agent) AND (Workflowreference.entityId : ${this.args.agent.id}))`,
				limit: 100
			})).slice();
			// Ids go into a quoted CONTAINS list, so only plain numeric ids are allowed through.
			let numeric = (ids) => [...new Set(ids.map(String))].filter((id) => /^\d+$/.test(id));
			let workflowIds = numeric(references.map((reference) => reference.workflowId));
			let workflows = [];
			let nodes = [];
			let projects = [];

			if (workflowIds.length) {
				let ids = workflowIds.map((id) => `'${id}'`).join(',');
				let [workflowRecords, nodeRecords] = await Promise.all([
					this.store.query('workflow', { query: `(Workflow.id CONTAINS ${ids})`, limit: 100 }),
					this.store.query('workflownode', { query: `(Workflownode.workflowId CONTAINS ${ids})`, limit: 200 })
				]);
				workflows = workflowRecords.slice();
				nodes = nodeRecords.slice();

				let projectIds = numeric(workflows.flatMap((workflow) => scopeOf(workflow.scope)));
				if (projectIds.length) {
					try {
						projects = (await this.store.query('project', {
							query: `(Project.id CONTAINS ${projectIds.map((id) => `'${id}'`).join(',')})`,
							limit: 100
						})).slice();
					} catch {
						// project names are decoration: the table still renders without them
						projects = [];
					}
				}
			}
			if (this.isDestroying || this.isDestroyed) {
				return;
			}
			this.rows = rowsOf(workflows, references, nodes, projects);
			this.loaded = true;
		} catch {
			if (!this.isDestroying && !this.isDestroyed) {
				postToast(this.intl, 'views.app.agent.workflows.loadFailed', 'error');
			}
		}
	}
}
