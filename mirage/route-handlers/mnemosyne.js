/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { Response } from 'miragejs';
import ENV from 'prometheus/config/environment';

/**
 * The longest credential the fake Mnemosyne accepts, as the real one does.
 */
const MAX_SECRET_LENGTH = 4096;

/**
 * The body Mnemosyne answers a failure status with.
 */
const FAILURE_CODES = { 403: 'forbidden', 503: 'unavailable' };

/**
 * Makes every Mnemosyne endpoint answer with a failure until it is cleared:
 * 403 (not a workspace admin) or 503 (Mnemosyne down).
 *
 * @param {Object} server the Mirage server
 * @param {Number|null} status 403, 503, or null to answer normally again
 */
export function failMnemosyne(server, status) {
	server.mnemosyneFailure = status;
}

/**
 * Seeds the three states a repository can show: credential set with a
 * succeeded build, no credential and not indexed, credential set with a failed
 * last build.
 *
 * @param {Object} server the Mirage server
 * @param {String} workspaceId the workspace the repositories belong to
 * @param {String[]} repositoryIds three repository ids, one per state
 * @return {Object[]} the created records
 */
export function seedMnemosyneStatus(server, workspaceId, [succeeded, missing, failed]) {
	return [
		server.create('mnemosyne-repository', 'withCredential', 'indexed', { id: String(succeeded), workspaceId: String(workspaceId) }),
		server.create('mnemosyne-repository', { id: String(missing), workspaceId: String(workspaceId) }),
		server.create('mnemosyne-repository', 'withCredential', 'indexed', 'failedBuild', { id: String(failed), workspaceId: String(workspaceId) })
	];
}

/**
 * One repository as the status endpoint answers it.
 *
 * @param {Object} record the mnemosyne-repository record
 * @return {Object}
 */
function serializeStatus(record) {
	return {
		repositoryId: record.id,
		credential: { set: Boolean(record.credentialSet), updatedAt: record.credentialUpdatedAt ?? null },
		index: {
			indexedAt: record.indexedAt ?? null,
			indexedCommit: record.indexedCommit ?? null,
			lastBuild: record.lastBuildStatus ? { at: record.lastBuildAt, status: record.lastBuildStatus } : null
		}
	};
}

/**
 * Finds a repository's record, creating one with no credential for a repository Mnemosyne has not seen.
 *
 * @param {Object} schema the Mirage schema
 * @param {String} id the repository id
 * @return {Object} the record
 */
function findOrCreate(schema, id) {
	return schema.mnemosyneRepositories.find(id) ?? schema.mnemosyneRepositories.create({ id, credentialSet: false });
}

/**
 * Mnemosyne's repository API on its own host (ENV.mnemosyne.url): the
 * credential and index status of a workspace's repositories, and setting or
 * removing a repository's credential. The real service is called by
 * services/mnemosyne.js; this fake follows the contract proposed to A Mnemosyne.
 *
 * @param {Object} server the Mirage server
 */
export function register(server) {
	let host = (ENV.mnemosyne?.url || '').replace(/\/+$/, '');
	if (!host) {
		return;
	}
	server.mnemosyneFailure = null;

	/**
	 * Wraps a handler so it answers the configured failure instead.
	 *
	 * @param {Function} handler the endpoint handler
	 * @return {Function}
	 */
	let failable = (handler) => (schema, request) => {
		let status = server.mnemosyneFailure;
		if (status) {
			return new Response(status, {}, { code: FAILURE_CODES[status] ?? 'unavailable' });
		}
		return handler(schema, request);
	};

	server.get(`${host}/repositories/status`, failable((schema, request) => {
		let workspaceId = String(request.queryParams.workspaceId ?? '');
		let records = schema.mnemosyneRepositories.where({ workspaceId }).models;
		return { repositories: records.map(serializeStatus) };
	}));

	server.put(`${host}/repositories/:id/credential`, failable((schema, request) => {
		let secret;
		try {
			secret = JSON.parse(request.requestBody || '{}').secret;
		} catch {
			secret = undefined;
		}
		if (typeof secret !== 'string' || secret.length < 1 || secret.length > MAX_SECRET_LENGTH) {
			return new Response(422, {}, { code: 'invalid' });
		}
		let updatedAt = new Date().toISOString();
		findOrCreate(schema, request.params.id).update({ credentialSet: true, credentialUpdatedAt: updatedAt });
		return { updatedAt };
	}));

	server.delete(`${host}/repositories/:id/credential`, failable((schema, request) => {
		findOrCreate(schema, request.params.id).update({ credentialSet: false, credentialUpdatedAt: null });
		return new Response(204);
	}));
}
