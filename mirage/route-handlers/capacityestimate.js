import getRequestData from '../helpers/parse-request';

/**
 * The estimate Gaia would give for a verdict: the figures of the §6.2 example, with the verdict the scenario set
 * (`server.capacityVerdict`, fits by default).
 *
 * @param {String} verdict fits, near, exceeds, unknown or any other text
 * @return {Object}
 */
export function estimateFor(verdict = 'fits') {
	let percent = { fits: 20, near: 75, exceeds: 95 }[verdict] ?? 20;
	return {
		expectedRunsPerDay: 1200,
		peak: { hour: 14, runs: 180 },
		lanes: { internal: { secondsAtPeak: 40, percentOfCapacity: percent }, integration: { secondsAtPeak: 12, percentOfCapacity: 10 } },
		quotas: [{ connector: 'slack', connectionId: '1', callsAtPeak: 60, limit: 3000, percent: 2 }],
		dbWritesPerDay: 9000,
		dbWritePercent: 4,
		verdict,
		advice: verdict === 'exceeds' ? ['Lower the trigger rate or raise the workers of the internal lane.'] : [],
		notes: verdict === 'unknown' ? ['The capacity estimate failed.'] : []
	};
}

export function register(server) {
	server.post('/capacityestimate', (schema, request) => {
		let { workflowId } = getRequestData(request).attributes;
		return server.create('capacityestimate', { workflowId: String(workflowId), verdict: estimateFor(server.capacityVerdict) });
	});
}
