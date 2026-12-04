/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { HocuspocusProvider, HocuspocusProviderWebsocket } from '@hocuspocus/provider';
import * as Y from 'yjs';
import { SCHEMA_VERSION } from 'deltos';
import config from 'prometheus/config/environment';
import {
    CollabRequestError,
    decisionReasonMessage,
    normalizeDecisionReason,
    normalizeVersionName,
    parseCollabMessage,
    restoreMessage,
    versionNameMessage,
} from 'prometheus/utils/docs/collab-messages';

/**
 * Close codes after which the connection stays closed (hermes/collab README,
 * "Close codes"): 4401 doc deleted or access lost, 4409 schema too new,
 * 1009 update too large.
 *
 * @property TERMINAL_CLOSE_CODES
 * @type Array
 * @private
 */
const TERMINAL_CLOSE_CODES = [4401, 4409, 1009];

/**
 * Opens the Hocuspocus websocket and provider for one doc. The service's
 * only seam to `@hocuspocus/provider`; tests replace it.
 *
 * @method createHocuspocusConnection
 * @param {Object} options
 * @param {String} options.url The collab server URL
 * @param {String} options.name The document name (`doc:<docId>`)
 * @param {Function} options.token Returns the current access token
 * @param {Y.Doc} options.document
 * @param {Function} options.onSocketClose Called with the close event before
 *   the provider's own close handling
 * @param {Function} options.onStateless Called with the raw payload
 * @param {Function} options.onStatus Called with `connecting`, `connected` or `disconnected`
 * @param {Function} options.onSynced Called with the provider's sync state
 * @param {Function} options.onUnsyncedChanges Called with the count of changes the server has not taken
 * @param {Function} options.onAuthenticationFailed
 * @return {{provider: Object, socket: Object}}
 * @private
 */
function createHocuspocusConnection(options) {
    let socket = new HocuspocusProviderWebsocket({
        url: options.url,
        quiet: true,
        onClose: ({ event }) => options.onSocketClose(event),
    });
    let provider = new HocuspocusProvider({
        websocketProvider: socket,
        name: options.name,
        token: options.token,
        document: options.document,
        quiet: true,
        onStateless: ({ payload }) => options.onStateless(payload),
        onStatus: ({ status }) => options.onStatus(status),
        onSynced: ({ state }) => options.onSynced(state),
        onUnsyncedChanges: ({ number }) => options.onUnsyncedChanges(number),
        onAuthenticationFailed: () => options.onAuthenticationFailed(),
    });
    return { provider, socket };
}

/**
 * This service holds the client connection to the docs collab server
 * (hermes/collab) for one open doc: it opens a Hocuspocus provider on the
 * doc's Y.Doc, exposes that Y.Doc, its sync state and the server's schema
 * version for the editor (Docs::Editor), passes the server's messages on to
 * subscribers, tracks the connection's status and read-only state, and sends
 * the `version.name` and `restore` requests. It has no UI.
 *
 * Contract: hermes/collab/README.md ("Client messages", close codes) and
 * hermes/collab/docs/agent-intents-contract.md §3.1 to §3.2. Never log the
 * token or message payloads.
 *
 * @class DocCollabService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 * @public
 */
export default class DocCollabService extends Service {
    /**
     * The session service, for the user's Gaia access token.
     *
     * @property session
     * @type Ember.Service
     * @for DocCollabService
     * @public
     */
    @service session;

    /**
     * `connecting`, `connected`, `closed` or `unavailable` (no collab URL).
     *
     * @property status
     * @type String
     * @for DocCollabService
     * @public
     */
    @tracked status = this.available ? 'closed' : 'unavailable';

    /**
     * Whether the server treats this connection as read-only (from `access`
     * messages).
     *
     * @property readOnly
     * @type Boolean
     * @for DocCollabService
     * @public
     */
    @tracked readOnly = false;

    /**
     * The id of the open doc, or null.
     *
     * @property docId
     * @type String|null
     * @for DocCollabService
     * @public
     */
    @tracked docId = null;

    /**
     * The Y.Doc of the open connection, which the provider syncs with the
     * server; null when no connection is open.
     *
     * @property ydoc
     * @type Y.Doc|null
     * @for DocCollabService
     * @public
     */
    @tracked ydoc = null;

    /**
     * Whether the provider has synced the Y.Doc with the server since the
     * connection opened. It stays true through reconnects: the Y.Doc keeps
     * the content and the provider merges it again when it reconnects.
     *
     * @property synced
     * @type Boolean
     * @for DocCollabService
     * @public
     */
    @tracked synced = false;

    /**
     * How many changes the provider has sent that the server has not taken yet.
     *
     * @property unsyncedChanges
     * @type Number
     * @for DocCollabService
     * @public
     */
    @tracked unsyncedChanges = 0;

    /**
     * Why the server last changed the access of this connection (`locked`, `unlocked`, `deleted` or `access`),
     * or null.
     *
     * @property accessReason
     * @type String|null
     * @for DocCollabService
     * @public
     */
    @tracked accessReason = null;

    /**
     * When the server's saving to Gaia began to fail (its `unsaved` message), until its `saved` message.
     *
     * @property unsavedSince
     * @type String|null
     * @for DocCollabService
     * @public
     */
    @tracked unsavedSince = null;

    /**
     * The editor schema version the server holds the doc in (its `schema`
     * message), or null until it arrives.
     *
     * @property schemaVersion
     * @type Number|null
     * @for DocCollabService
     * @public
     */
    @tracked schemaVersion = null;

    /**
     * Whether the server holds the doc in the schema version of this editor
     * (Deltos `SCHEMA_VERSION`); false until the `schema` message arrives.
     *
     * @property schemaCompatible
     * @type Boolean
     * @for DocCollabService
     * @public
     */
    get schemaCompatible() {
        return this.schemaVersion === SCHEMA_VERSION;
    }

    /**
     * Opens the provider; see createHocuspocusConnection. Tests replace it.
     *
     * @property providerFactory
     * @type Function
     * @for DocCollabService
     * @private
     */
    providerFactory = createHocuspocusConnection;

    /**
     * How long a `version.name` or `restore` request waits for its reply.
     *
     * @property requestTimeoutMs
     * @type Number
     * @for DocCollabService
     * @private
     */
    requestTimeoutMs = 15000;

    /**
     * The open `{ provider, socket, document }`, or null.
     *
     * @property connection
     * @type Object|null
     * @for DocCollabService
     * @private
     */
    connection = null;

    /**
     * Subscribers by message type.
     *
     * @property handlers
     * @type Map
     * @for DocCollabService
     * @private
     */
    handlers = new Map();

    /**
     * `version.name` requests waiting for a reply, oldest first. The server
     * answers them in order and without a ref, so a request that timed out
     * keeps its place (as `settled`) until its late reply or a disconnect.
     *
     * @property nameRequests
     * @type Array
     * @for DocCollabService
     * @private
     */
    nameRequests = [];

    /**
     * `restore` requests waiting for a reply, by ref.
     *
     * @property restoreRequests
     * @type Map
     * @for DocCollabService
     * @private
     */
    restoreRequests = new Map();

    /**
     * Whether the connection was closed for good (terminal close code or
     * refused token); the provider does not reconnect.
     *
     * @property stopped
     * @type Boolean
     * @for DocCollabService
     * @private
     */
    stopped = false;

    /**
     * Counter behind restore refs (unique per service, so per connection);
     * `crypto.randomUUID` is missing outside secure contexts.
     *
     * @property lastRef
     * @type Number
     * @for DocCollabService
     * @private
     */
    lastRef = 0;

    /**
     * The collab server URL from config; empty when not configured.
     *
     * @property url
     * @type String
     * @for DocCollabService
     * @public
     */
    get url() {
        return config.collab?.url || '';
    }

    /**
     * Whether a collab server is configured.
     *
     * @property available
     * @type Boolean
     * @for DocCollabService
     * @public
     */
    get available() {
        return Boolean(this.url);
    }

    /**
     * Opens the connection for a doc, closing any open one first.
     *
     * @method open
     * @param {String} docId A Gaia Doc id
     * @return {Boolean} False when no collab server is configured or the
     *   doc id is empty
     * @public
     */
    open(docId) {
        this.close();
        if (!this.available) {
            this.status = 'unavailable';
            return false;
        }
        if (typeof docId !== 'string' || docId === '') {
            return false;
        }
        // Assigned before the factory runs, so a status the provider emits
        // while it is being built is not dropped. Every callback checks that
        // its connection is still the current one: late events from a
        // replaced connection must not touch the new one.
        let connection = { provider: null, socket: null, document: new Y.Doc() };
        let ifCurrent = (callback) => (value) => {
            if (this.connection === connection) {
                callback(value);
            }
        };
        this.connection = connection;
        this.docId = docId;
        this.ydoc = connection.document;
        this.synced = false;
        this.schemaVersion = null;
        this.stopped = false;
        this.readOnly = false;
        this.accessReason = null;
        this.unsavedSince = null;
        this.unsyncedChanges = 0;
        this.status = 'connecting';
        let { provider, socket } = this.providerFactory({
            url: this.url,
            name: `doc:${docId}`,
            token: () => this.session.data?.authenticated?.access_token || '',
            document: connection.document,
            onSocketClose: ifCurrent((event) => this.handleSocketClose(event)),
            onStateless: ifCurrent((payload) => this.handleStateless(payload)),
            onStatus: ifCurrent((status) => this.handleStatus(status)),
            onSynced: ifCurrent((state) => this.handleSynced(state)),
            onUnsyncedChanges: ifCurrent((number) => this.handleUnsyncedChanges(number)),
            onAuthenticationFailed: ifCurrent(() => this.stop()),
        });
        connection.provider = provider;
        connection.socket = socket;
        if (this.stopped) {
            // stopped while the factory ran, before the socket was known
            socket.disconnect();
        }
        return true;
    }

    /**
     * Closes the connection, if any, and rejects its pending requests.
     *
     * @method close
     * @return {void}
     * @public
     */
    close() {
        let connection = this.connection;
        this.connection = null;
        this.docId = null;
        this.ydoc = null;
        this.synced = false;
        this.schemaVersion = null;
        this.readOnly = false;
        this.accessReason = null;
        this.unsavedSince = null;
        this.unsyncedChanges = 0;
        this.status = this.available ? 'closed' : 'unavailable';
        this.failPendingRequests('closed');
        if (connection) {
            for (let part of [connection.provider, connection.socket, connection.document]) {
                try {
                    part?.destroy();
                } catch {
                    console.error('Doc collab connection failed to close');
                }
            }
        }
    }

    /**
     * Subscribes to one message type.
     *
     * @method on
     * @param {String} type A server message type (see SERVER_MESSAGE_TYPES)
     * @param {Function} handler Called with the parsed message
     * @return {Function} Disposer that removes the subscription
     * @public
     */
    on(type, handler) {
        if (!this.handlers.has(type)) {
            this.handlers.set(type, new Set());
        }
        this.handlers.get(type).add(handler);
        return () => this.handlers.get(type)?.delete(handler);
    }

    /**
     * Takes a named version of the open doc.
     *
     * @method nameVersion
     * @param {String} name Trimmed; 1 to 200 characters
     * @return {Promise<String>} The version id; rejects with a
     *   CollabRequestError (the server's `version.failed` code, `invalid`,
     *   `timeout`, `unavailable` or `closed`)
     * @public
     */
    nameVersion(name) {
        let normalized = normalizeVersionName(name);
        if (normalized === null) {
            return Promise.reject(new CollabRequestError('invalid'));
        }
        if (!this.isConnected) {
            return Promise.reject(new CollabRequestError('unavailable'));
        }
        return new Promise((resolve, reject) => {
            let request = { resolve, reject, settled: false, timer: null };
            request.timer = setTimeout(() => {
                request.settled = true;
                reject(new CollabRequestError('timeout'));
            }, this.requestTimeoutMs);
            this.nameRequests.push(request);
            if (!this.send(versionNameMessage(normalized))) {
                clearTimeout(request.timer);
                this.nameRequests = this.nameRequests.filter((pending) => pending !== request);
                request.settled = true;
                reject(new CollabRequestError('unavailable'));
            }
        });
    }

    /**
     * Restores the open doc to one of its versions.
     *
     * @method restore
     * @param {String} versionId
     * @return {Promise<Object>} Resolves with `{ ok: true, versionId }` (the
     *   restore version's id, or null) or `{ ok: false, code }` (the server's
     *   code, `invalid`, `timeout`, `unavailable` or `closed`)
     * @public
     */
    restore(versionId) {
        if (typeof versionId !== 'string' || versionId === '') {
            return Promise.resolve({ ok: false, code: 'invalid' });
        }
        if (!this.isConnected) {
            return Promise.resolve({ ok: false, code: 'unavailable' });
        }
        this.lastRef += 1;
        let ref = `restore-${this.lastRef}`;
        return new Promise((resolve) => {
            let timer = setTimeout(() => {
                this.restoreRequests.delete(ref);
                resolve({ ok: false, code: 'timeout' });
            }, this.requestTimeoutMs);
            this.restoreRequests.set(ref, { resolve, timer });
            if (!this.send(restoreMessage(versionId, ref))) {
                clearTimeout(timer);
                this.restoreRequests.delete(ref);
                resolve({ ok: false, code: 'unavailable' });
            }
        });
    }

    /**
     * Sends the reason a person gave for rejecting a suggestion. Fire and
     * forget: the decision itself is detected by the server from the doc, so
     * an empty reason or a connection that is not up sends nothing and
     * raises nothing. The reason is never logged.
     *
     * @method sendDecisionReason
     * @param {String} suggestionId
     * @param {String} reason Trimmed and cut to 500 characters
     * @return {Boolean} Whether a message was sent
     * @public
     */
    sendDecisionReason(suggestionId, reason) {
        let normalized = normalizeDecisionReason(reason);
        if (normalized === null || typeof suggestionId !== 'string' || suggestionId === '' || !this.isConnected) {
            return false;
        }
        return this.send(decisionReasonMessage(suggestionId, normalized));
    }

    /**
     * Whether requests can be sent: the provider drops stateless messages
     * while it is connecting or reconnecting.
     *
     * @property isConnected
     * @type Boolean
     * @for DocCollabService
     * @private
     */
    get isConnected() {
        return Boolean(this.connection?.provider) && this.status === 'connected';
    }

    /**
     * Sends a stateless message on the open connection.
     *
     * @method send
     * @param {String} message
     * @return {Boolean} False when the provider threw
     * @private
     */
    send(message) {
        try {
            this.connection.provider.sendStateless(message);
            return true;
        } catch {
            // no payload: it may hold the version name
            console.error('Doc collab send failed');
            return false;
        }
    }

    /**
     * Parses a stateless payload, settles the request it answers and passes
     * it on to subscribers. Unknown or malformed payloads are ignored.
     *
     * @method handleStateless
     * @param {*} payload
     * @return {void}
     * @private
     */
    handleStateless(payload) {
        let message = parseCollabMessage(payload);
        if (!message) {
            return;
        }
        if (message.type === 'access') {
            let wasReadOnly = this.readOnly;
            this.readOnly = message.readOnly === true;
            this.accessReason = typeof message.reason === 'string' ? message.reason : null;
            if (wasReadOnly && !this.readOnly) {
                // the server dropped what this client changed while it was read-only: edit on a fresh Y.Doc
                this.reopen();
            }
        } else if (message.type === 'unsaved') {
            this.unsavedSince = this.unsavedSince ?? (typeof message.since === 'string' ? message.since : new Date().toISOString());
        } else if (message.type === 'saved') {
            this.unsavedSince = null;
        } else if (message.type === 'schema') {
            this.schemaVersion = Number.isInteger(message.version) ? message.version : null;
        } else if (message.type === 'version.named' || message.type === 'version.failed') {
            this.settleNameRequest(message);
        } else if (message.type === 'restore.result') {
            this.settleRestoreRequest(message);
        }
        this.emit(message);
    }

    /**
     * Passes a message on to the subscribers of its type.
     *
     * @method emit
     * @param {Object} message
     * @return {void}
     * @private
     */
    emit(message) {
        for (let handler of [...(this.handlers.get(message.type) || [])]) {
            try {
                handler(message);
            } catch {
                // the type only: payloads may hold document content
                console.error('Doc collab handler failed', message.type);
            }
        }
    }

    /**
     * Opens the connection of the open doc again, on a fresh Y.Doc.
     *
     * @method reopen
     * @return {void}
     * @private
     */
    reopen() {
        let docId = this.docId;
        if (docId) {
            this.open(docId);
        }
    }

    /**
     * Records the count of changes the server has not taken.
     *
     * @method handleUnsyncedChanges
     * @param {Number} number
     * @return {void}
     * @private
     */
    handleUnsyncedChanges(number) {
        this.unsyncedChanges = Number.isInteger(number) && number > 0 ? number : 0;
    }

    /**
     * Settles the oldest `version.name` request with a reply.
     *
     * @method settleNameRequest
     * @param {Object} message `version.named` or `version.failed`
     * @return {void}
     * @private
     */
    settleNameRequest(message) {
        let request = this.nameRequests.shift();
        if (!request) {
            return;
        }
        clearTimeout(request.timer);
        if (request.settled) {
            return;
        }
        request.settled = true;
        if (message.type === 'version.named') {
            request.resolve(message.versionId);
        } else {
            request.reject(new CollabRequestError(message.code || 'failed'));
        }
    }

    /**
     * Settles the `restore` request whose ref the reply echoes; replies for
     * other refs are ignored.
     *
     * @method settleRestoreRequest
     * @param {Object} message `restore.result`
     * @return {void}
     * @private
     */
    settleRestoreRequest(message) {
        let request = this.restoreRequests.get(message.ref);
        if (!request) {
            return;
        }
        this.restoreRequests.delete(message.ref);
        clearTimeout(request.timer);
        if (message.ok === true) {
            request.resolve({ ok: true, versionId: message.versionId ?? null });
        } else {
            request.resolve({ ok: false, code: message.code || 'failed' });
        }
    }

    /**
     * Runs on the websocket's close, before the provider's own handling. On a
     * terminal code it stops the websocket (the provider reconnects on 4409 by
     * itself).
     *
     * @method handleSocketClose
     * @param {CloseEvent} event
     * @return {void}
     * @private
     */
    handleSocketClose(event) {
        if (TERMINAL_CLOSE_CODES.includes(event?.code)) {
            this.stop();
        }
        if (event?.code === 4401) {
            // doc deleted or access lost: the page shows the doc as deleted, as on the `deleted` message
            this.emit({ type: 'deleted' });
        }
    }

    /**
     * Maps the provider's status. A disconnect the provider will retry reads
     * as `connecting`. Pending requests fail on any disconnect: their replies
     * are lost with the socket.
     *
     * @method handleStatus
     * @param {String} status `connecting`, `connected` or `disconnected`
     * @return {void}
     * @private
     */
    handleStatus(status) {
        if (!this.connection) {
            return;
        }
        if (status === 'connected') {
            this.status = 'connected';
            return;
        }
        if (status === 'disconnected') {
            this.failPendingRequests('closed');
        }
        this.status = this.stopped ? 'closed' : 'connecting';
    }

    /**
     * Records the provider's first sync of the Y.Doc.
     *
     * @method handleSynced
     * @param {Boolean} state
     * @return {void}
     * @private
     */
    handleSynced(state) {
        if (this.connection && state === true) {
            this.synced = true;
        }
    }

    /**
     * Stops the connection for good: no reconnect until the next open().
     *
     * @method stop
     * @return {void}
     * @private
     */
    stop() {
        if (!this.connection) {
            return;
        }
        this.stopped = true;
        this.connection.socket?.disconnect();
        this.failPendingRequests('closed');
        this.status = 'closed';
    }

    /**
     * Fails every pending request with a code.
     *
     * @method failPendingRequests
     * @param {String} code
     * @return {void}
     * @private
     */
    failPendingRequests(code) {
        let nameRequests = this.nameRequests;
        this.nameRequests = [];
        for (let request of nameRequests) {
            clearTimeout(request.timer);
            if (!request.settled) {
                request.settled = true;
                request.reject(new CollabRequestError(code));
            }
        }
        let restoreRequests = this.restoreRequests;
        this.restoreRequests = new Map();
        for (let request of restoreRequests.values()) {
            clearTimeout(request.timer);
            request.resolve({ ok: false, code });
        }
    }

    willDestroy() {
        this.close();
        super.willDestroy(...arguments);
    }
}
