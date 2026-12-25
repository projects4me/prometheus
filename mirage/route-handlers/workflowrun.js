import getRequestData from '../helpers/parse-request';
import { Response } from 'miragejs';
import applyQuery from '../helpers/apply-query';
import sortByFields from '../helpers/model/sort-by-fields';

/**
 * Walks the saved graph of a workflow from its trigger, taking the first connection of each step, as the
 * simulated path Gaia answers a test run with
 *
 * @param {Object} schema
 * @param {String} workflowId
 * @return {Array} the steps in the order taken
 */
function simulate(schema, workflowId) {
	let nodes = schema.workflownodes.where({ workflowId: String(workflowId) }).models;
	let edges = schema.workflowedges.where({ workflowId: String(workflowId) }).models;
	let steps = [];
	let node = nodes.find(candidate => candidate.category === 'trigger');
	while (node && steps.length < nodes.length) {
		let edge = edges.find(candidate => String(candidate.fromNodeId) === String(node.id));
		steps.push({
			sequence: steps.length + 1,
			nodeId: String(node.id),
			category: node.category,
			kind: node.kind,
			status: node.category === 'trigger' ? 'completed' : 'simulated',
			port: edge ? edge.fromPort : null,
			inputs: { kind: node.kind },
			outputs: {},
			error: null
		});
		node = edge && nodes.find(candidate => String(candidate.id) === String(edge.toNodeId));
	}
	return steps;
}

export function register(server) {
	server.get('/workflowrun', (schema, request) => {
		// Gaia does not keep simulated runs; the mock saves them only to answer with an id
		let runs = applyQuery(schema.workflowruns.where(run => !run.test), request);
		let { sort, order, page, limit } = request.queryParams;
		if (sort) {
			runs = sortByFields(sort, order, runs);
		}
		// Like Gaia: no total, only meta.links.next while more rows follow the page
		limit = Number(limit);
		if (limit > 0) {
			let number = Math.max(1, Number(page) || 1);
			let total = runs.length;
			runs = runs.slice((number - 1) * limit, number * limit);
			runs.meta = { links: total > number * limit ? { next: { href: `/workflowrun?page=${number + 1}` } } : {} };
		}
		return runs;
	});

	server.get('/workflowrun/:id', (schema, request) => {
		return schema.workflowruns.find(request.params.id);
	});

	server.patch('/workflowrun/:id', (schema, request) => {
		let run = schema.workflowruns.find(request.params.id);
		let attributes = getRequestData(request).attributes;
		// Gaia refuses to cancel a run that ended in the meantime
		if (attributes.status === 'cancelled' && !['queued', 'running', 'waiting'].includes(run.status)) {
			return new Response(409, {}, { errors: [{ status: '409', detail: 'The run has already ended.' }] });
		}
		run.update(attributes);
		// Gaia's engine picks a retried run up at once: the failed step runs again
		if (run.status === 'running') {
			let failed = schema.workflowrunsteps.where({ runId: String(run.id), status: 'failed' }).models.pop();
			if (failed) {
				failed.update({ attempts: (failed.attempts || 1) + 1, status: 'completed', error: null, errorClass: null });
			}
			run.update({ status: 'completed' });
		}
		return run;
	});

	server.post('/workflowrun', (schema, request) => {
		let attributes = getRequestData(request).attributes;
		if (attributes.replayOfRunId) {
			// A replay starts a stored run with the input of the first; Gaia refuses a disabled workflow with a reason
			let original = schema.workflowruns.find(attributes.replayOfRunId);
			if (!original) {
				return new Response(404, {}, { status: 'ERROR', messages: ['The run to replay was not found.'] });
			}
			let workflow = schema.workflows.find(original.workflowId);
			if (workflow && workflow.status === 'Disabled') {
				return new Response(422, {}, { status: 'ERROR', messages: ['The workflow is disabled. Enable it before replaying this run.'] });
			}
			return schema.workflowruns.create({
				workflowId: original.workflowId,
				workflowVersion: workflow?.version ?? original.workflowVersion,
				entityType: original.entityType,
				entityId: original.entityId,
				eventName: original.eventName,
				inputs: original.inputs,
				replayOfRunId: String(original.id),
				status: 'running',
				startedAt: new Date().toISOString().replace('T', ' ').slice(0, 19)
			});
		}
		let steps = simulate(schema, attributes.workflowId);
		return schema.workflowruns.new({
			workflowId: attributes.workflowId,
			entityType: attributes.entityType ?? 'Issue',
			entityId: attributes.entityId,
			test: true,
			status: 'completed',
			inputs: { id: attributes.entityId },
			steps
		}).save();
	});

	server.get('/workflowrunstep', (schema, request) => {
		return applyQuery(schema.workflowrunsteps.all(), request);
	});
}
