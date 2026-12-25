import { Response } from 'miragejs';
import getRequestData from '../helpers/parse-request';
import applyQuery from '../helpers/apply-query';
import { draftSnapshot } from 'prometheus/utils/workflow/snapshot';
import { estimateFor } from './capacityestimate';

/**
 * Mirrors Gaia: a version is only created (POST), numbered after the latest, from the workflow's saved graph.
 * It is refused with a 422 when the graph has not changed since the latest version.
 */
export function register(server) {
	server.get('/workflowversion', (schema, request) => {
		return applyQuery(schema.workflowversions.all(), request);
	});

	server.get('/workflowversion/:id', (schema, request) => {
		return schema.workflowversions.find(request.params.id);
	});

	server.post('/workflowversion', (schema, request) => {
		let { workflowId, confirmLoad } = getRequestData(request).attributes;
		let versions = schema.workflowversions.where({ workflowId: String(workflowId) }).models;
		let latest = versions.reduce((top, version) => (!top || version.number > top.number ? version : top), null);
		let nodes = schema.workflownodes.where({ workflowId: String(workflowId) }).models;
		let edges = schema.workflowedges.where({ workflowId: String(workflowId) }).models;
		let graph = draftSnapshot(nodes, edges);

		if (latest && JSON.stringify(latest.graph) === JSON.stringify(graph)) {
			return new Response(422, {}, { status: 'ERROR', messages: [`No changes since version ${latest.number}`] });
		}

		let capacity = estimateFor(server.capacityVerdict);
		if (capacity.verdict === 'exceeds') {
			return new Response(422, {}, { error: 'capacityExceeded', error_description: 'This workflow would take the system above its capacity ceiling, so it is not published.', meta: { capacity } });
		}
		if (capacity.verdict === 'near' && confirmLoad !== true) {
			return new Response(409, {}, { error: 'capacityNearLimit', error_description: 'This workflow would bring the system near its capacity limit. Publish again with confirmLoad: true to go ahead.', meta: { capacity } });
		}

		let number = (latest?.number ?? 0) + 1;
		let workflow = schema.workflows.find(workflowId);
		workflow.update({ status: 'Active', version: number });
		return server.create('workflowversion', { workflowId: String(workflowId), number, graph });
	});
}
