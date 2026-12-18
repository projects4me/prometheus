/**
 * The Docassist scenario switch and the helper that moves a row through its states, so the UI never
 * waits for Clio. The default scenario accepts every request.
 *
 * Scenarios: accepted (default), user_rate, project_rate, user_budget, project_budget (429 with a
 * saved rejected row), ai_disabled, ai_mode_off (422 with reason prefix, no row), doc_locked (423),
 * ares_unavailable, ares_refused (502).
 */
export const LIMIT_REASONS = ['user_rate', 'project_rate', 'user_budget', 'project_budget'];
export const STATUSES = ['sent', 'running', 'done', 'failed', 'stopped'];
const FINISHED = ['done', 'failed', 'stopped'];

/** Status code of the scenarios that answer a plain error and save no row. */
export const ERROR_STATUS = {
	ai_disabled: 422,
	ai_mode_off: 422,
	doc_locked: 423,
	ares_unavailable: 502,
	ares_refused: 502
};
/** Message bodies for scenarios where Gaia prefixes `messages[0]` with `<code>:`. */
export const ERROR_MESSAGES = {
	ai_disabled: 'ai_disabled: AI is not enabled for the project of the doc.',
	ai_mode_off: 'ai_mode_off: AI is off for this doc.'
};
export const SCENARIOS = ['accepted', ...LIMIT_REASONS, ...Object.keys(ERROR_STATUS)];

/** Mirage date string for the current moment. */
export const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

export function setDocassistScenario(server, scenario = 'accepted', limit = 10) {
	if (!SCENARIOS.includes(scenario)) {
		throw new Error(`Unknown docassist scenario ${scenario}`);
	}
	server.docassistScenario = { scenario, limit };
}

export function getDocassistScenario(server) {
	return server.docassistScenario ?? { scenario: 'accepted', limit: 10 };
}

/**
 * Moves a row to a later status, setting dateFinished for the finished ones.
 *
 * @param {Object} server
 * @param {String} id
 * @param {String} status sent, running, done, failed or stopped
 * @param {String} reason optional, for failed
 */
export function advanceDocassist(server, id, status, reason = null) {
	if (!STATUSES.includes(status)) {
		throw new Error(`Unknown docassist status ${status}`);
	}
	let record = server.schema.docassists.find(id);
	if (!record) {
		throw new Error(`Unknown docassist ${id}`);
	}
	record.update({
		status,
		reason: status === 'failed' ? reason : null,
		dateFinished: FINISHED.includes(status) ? now() : null
	});
	return record;
}
