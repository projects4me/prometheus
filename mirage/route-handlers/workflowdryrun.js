import { Response } from 'miragejs';
import getRequestData from '../helpers/parse-request';

/**
 * Walks the saved graph of a workflow from its trigger, taking the first connection of each step (the outcome
 * picked for a waiting step when there is one), as the dry run Gaia's job stores. A trigger needs a sample.
 *
 * @param {Object} schema
 * @param {Object} attributes the dry run's attributes
 * @return {Object} the result: path, steps and validationErrors
 */
function dryRun(schema, attributes) {
	let nodes = schema.workflownodes.where({ workflowId: String(attributes.workflowId) }).models;
	let edges = schema.workflowedges.where({ workflowId: String(attributes.workflowId) }).models;
	let outcomes = attributes.outcomes ?? {};
	let steps = [];
	let egress = [];
	let node = nodes.find(candidate => candidate.category === 'trigger');
	while (node && steps.length < nodes.length) {
		let outgoing = edges.filter(candidate => String(candidate.fromNodeId) === String(node.id));
		let picked = outcomes[String(node.id)];
		let edge = outgoing.find(candidate => candidate.fromPort === picked) ?? outgoing[0];
		let isAction = node.category === 'action';
		let isConnector = node.kind === 'connector';
		let cost = null;
		if (isConnector) {
			cost = { durationMs: 12, dbWrites: 0, externalCalls: 1, payloadBytes: 64 };
			egress.push({ stepId: String(node.id), connectionId: '1', connector: 'slack', operation: 'post_message', fields: [{ path: 'body.text', value: 'Issue 5 is done' }] });
		}
		steps.push({
			sequence: steps.length + 1,
			nodeId: String(node.id),
			tokenId: 'token-1',
			category: node.category,
			kind: node.kind,
			status: 'completed',
			port: edge ? edge.fromPort : null,
			inputs: { sample: attributes.sample },
			outputs: {},
			cost,
			effect: isConnector ? { type: 'preview', connectionId: '1', connector: 'slack', operation: 'post_message', request: { method: 'POST', url: 'https://slack.com/api/chat.postMessage', headers: { Authorization: '***' }, body: { text: 'Issue 5 is done' } } } : isAction ? { type: 'preview', change: { model: 'Issue', id: '5', changes: { status: { from: 'new', to: 'done' } } } } : null,
			error: null,
			durationMs: 3
		});
		node = edge && nodes.find(candidate => String(candidate.id) === String(edge.toNodeId));
	}
	let cost = { durationMs: steps.length * 3, dbWrites: 0, externalCalls: egress.length, payloadBytes: egress.length * 64 };
	return { path: steps.map(step => step.nodeId), steps, validationErrors: [], egress, cost };
}

export function register(server) {
	let polls = {};

	server.post('/workflowdryrun', (schema, request) => {
		let attributes = getRequestData(request).attributes;
		let run = schema.workflowdryruns.create({ ...attributes, status: 'queued', result: null, error: null });
		polls[run.id] = 0;
		return run;
	});

	// Gaia's job takes a poll or two: the first read answers running, the next one done
	server.get('/workflowdryrun/:id', (schema, request) => {
		let run = schema.workflowdryruns.find(request.params.id);
		if (!run) {
			return new Response(404, {}, { errors: [{ status: '404', detail: 'Not found' }] });
		}
		polls[run.id] = (polls[run.id] ?? 0) + 1;
		if (polls[run.id] >= 2 && run.status !== 'done') {
			run.update({ status: 'done', result: JSON.stringify(dryRun(schema, run.attrs)) });
		} else if (run.status === 'queued') {
			run.update({ status: 'running' });
		}
		return run;
	});
}
