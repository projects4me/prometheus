/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { waitForPromise } from '@ember/test-waiters';
import config from 'prometheus/config/environment';
import { MnemosyneError, mnemosyneErrorCode } from 'prometheus/utils/mnemosyne-error';

/**
 * The longest repository credential Mnemosyne accepts.
 *
 * @property MAX_SECRET_LENGTH
 * @type {Number}
 * @private
 */
const MAX_SECRET_LENGTH = 4096;

/**
 * Parses an ISO date string; null or an unreadable value gives null.
 *
 * @method parseDate
 * @param {String|null} value the date from the response
 * @return {Date|null}
 * @private
 */
function parseDate(value) {
    if (!value) {
        return null;
    }
    let date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Parses one repository of the status response.
 *
 * @method parseRepositoryStatus
 * @param {Object} repository `{repositoryId, credential, index}` as Mnemosyne sends it
 * @return {Object} `{credential: {set, updatedAt}, index: {indexedAt, indexedCommit, lastBuild: {at, status}|null}}`
 * @private
 */
function parseRepositoryStatus({ credential, index }) {
    let lastBuild = index?.lastBuild;
    return {
        credential: {
            set: credential?.set === true,
            updatedAt: parseDate(credential?.updatedAt)
        },
        index: {
            indexedAt: parseDate(index?.indexedAt),
            indexedCommit: index?.indexedCommit ?? null,
            lastBuild: lastBuild ? { at: parseDate(lastBuild.at), status: lastBuild.status } : null
        }
    };
}

/**
 * The gateway to Mnemosyne's repository API: the browser calls Mnemosyne
 * directly with the user's Gaia access token, so a repository credential
 * never passes through Gaia. This is the only place that knows Mnemosyne's
 * HTTP API; see docs/architecture/mnemosyne/gateway.md.
 *
 * Every call refreshes the token when it is near expiry and retries once on
 * a 401 after a forced refresh. Failures reject with a MnemosyneError. The
 * secret and the token are never logged, kept on the service or put into an
 * error.
 *
 * @class MnemosyneService
 * @extends Service
 * @public
 */
export default class MnemosyneService extends Service {
    /**
     * @property session
     * @type {Object}
     * @private
     */
    @service session;

    /**
     * Mnemosyne's base URL without a trailing slash; empty when not configured.
     *
     * @property url
     * @type {String}
     * @public
     */
    get url() {
        return (config.mnemosyne?.url || '').replace(/\/+$/, '');
    }

    /**
     * Whether a Mnemosyne URL is configured.
     *
     * @property available
     * @type {Boolean}
     * @public
     */
    get available() {
        return Boolean(this.url);
    }

    /**
     * Reads the credential and index status of a workspace's repositories.
     *
     * @method repositoryStatus
     * @param {String} workspaceId the workspace
     * @return {Promise<Map<String, Object>>} repository id → `{credential: {set, updatedAt}, index: {indexedAt,
     *     indexedCommit, lastBuild: {at, status}|null}}`, dates as Date or null
     * @public
     */
    async repositoryStatus(workspaceId) {
        let params = new URLSearchParams({ workspaceId });
        let body = await this.request('GET', `/repositories/status?${params}`);
        let repositories = Array.isArray(body?.repositories) ? body.repositories : [];
        return new Map(repositories.map((repository) => [String(repository.repositoryId), parseRepositoryStatus(repository)]));
    }

    /**
     * Sets (or replaces) a repository's credential.
     *
     * @method setCredential
     * @param {String} repositoryId the repository
     * @param {String} secret the credential, 1 to MAX_SECRET_LENGTH characters; checked before sending
     * @return {Promise<Object>} `{updatedAt}` as a Date
     * @public
     */
    async setCredential(repositoryId, secret) {
        if (typeof secret !== 'string' || secret.length < 1 || secret.length > MAX_SECRET_LENGTH) {
            throw new MnemosyneError('invalid');
        }
        let body = await this.request('PUT', this.credentialPath(repositoryId), { secret });
        return { updatedAt: parseDate(body?.updatedAt) };
    }

    /**
     * Removes a repository's credential.
     *
     * @method removeCredential
     * @param {String} repositoryId the repository
     * @return {Promise<void>}
     * @public
     */
    async removeCredential(repositoryId) {
        await this.request('DELETE', this.credentialPath(repositoryId));
    }

    /**
     * @method credentialPath
     * @param {String} repositoryId the repository
     * @return {String} the credential path of the repository
     * @private
     */
    credentialPath(repositoryId) {
        return `/repositories/${encodeURIComponent(repositoryId)}/credential`;
    }

    /**
     * Sends one request with a fresh token, retrying once after a forced
     * refresh when Mnemosyne answers 401.
     *
     * @method request
     * @param {String} method the HTTP method
     * @param {String} path the path after the base URL, with its query
     * @param {Object} [payload] the JSON body
     * @return {Promise<Object|null>} the parsed JSON body, null for an empty one
     * @private
     */
    async request(method, path, payload) {
        if (!this.available) {
            throw new MnemosyneError('unavailable');
        }
        let response = await this.send(method, path, payload, false);
        if (response.status === 401) {
            response = await this.send(method, path, payload, true);
        }
        if (!response.ok) {
            throw new MnemosyneError(mnemosyneErrorCode(response.status), response.status);
        }
        if (response.status === 204) {
            return null;
        }
        let text;
        try {
            text = await waitForPromise(response.text());
            return text ? JSON.parse(text) : null;
        } catch {
            throw new MnemosyneError('unavailable', response.status);
        }
    }

    /**
     * Refreshes the token (forced on a retry) and sends the request.
     *
     * @method send
     * @param {String} method the HTTP method
     * @param {String} path the path after the base URL
     * @param {Object} [payload] the JSON body
     * @param {Boolean} force whether to force the token refresh
     * @return {Promise<Response>}
     * @private
     */
    async send(method, path, payload, force) {
        try {
            await this.session.ensureFreshToken(force ? { force: true } : {});
        } catch {
            throw new MnemosyneError('unauthorized');
        }
        let headers = {
            Accept: 'application/json',
            Authorization: `Bearer ${this.session.data?.authenticated?.access_token ?? ''}`
        };
        let options = { method, headers };
        if (payload !== undefined) {
            headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(payload);
        }
        try {
            // Native fetch is not waited for by the test helpers; the waiter keeps settled() waiting
            return await waitForPromise(fetch(`${this.url}${path}`, options));
        } catch {
            // a network or CORS failure; the original error is dropped so nothing of the request leaks
            throw new MnemosyneError('unavailable');
        }
    }
}
