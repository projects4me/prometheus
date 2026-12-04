/**
 * Fake docs collab connection for Prometheus tests. Registers a
 * `service:doc-collab` that keeps the real service's message handling
 * (parsing, subscriptions, request matching, close codes) but whose provider
 * factory never opens a websocket. Used by QUnit and by Yadda features
 * annotated @setupDocCollabFake.
 */

import * as Y from 'yjs';
import { SCHEMA_VERSION } from 'deltos';
import DocCollabService from 'prometheus/services/doc-collab';
import { docYDocUpdate } from 'prometheus/tests/helpers/doc-ydoc';

/**
 * Stands in for the Hocuspocus provider and its websocket.
 *
 * @class FakeCollabConnection
 */
export class FakeCollabConnection {
  constructor(options) {
    this.options = options;
    this.sent = [];
    this.disconnected = false;
    this.destroyed = false;
    let connection = this;
    this.provider = {
      sendStateless(payload) {
        connection.sent.push(JSON.parse(payload));
      },
      destroy() {
        connection.destroyed = true;
      },
    };
    this.socket = {
      disconnect() {
        connection.disconnected = true;
      },
      destroy() {
        connection.destroyed = true;
      },
    };
  }
}

/**
 * The fake service. `connections` lists every connection opened, the last
 * one being the current one.
 *
 * @class FakeDocCollabService
 * @extends DocCollabService
 */
export class FakeDocCollabService extends DocCollabService {
  connections = [];

  providerFactory = (options) => {
    let connection = new FakeCollabConnection(options);
    this.connections.push(connection);
    return connection;
  };

  /**
   * Whether a collab server is configured; a test sets it false for the
   * page without collab.
   *
   * @property configured
   * @type Boolean
   */
  configured = true;

  get url() {
    return this.configured ? 'ws://collab.test' : '';
  }

  /**
   * The current fake connection, or null.
   *
   * @property current
   * @type FakeCollabConnection|null
   */
  get current() {
    return this.connection ? this.connections[this.connections.length - 1] : null;
  }

  /**
   * Messages the client sent on the current connection, parsed.
   *
   * @property sent
   * @type Array
   */
  get sent() {
    return this.current ? this.current.sent : [];
  }

  /**
   * Reports the provider status (`connecting`, `connected`, `disconnected`).
   *
   * @method simulateStatus
   * @param {String} status
   * @returns {void}
   */
  simulateStatus(status) {
    this.current?.options.onStatus(status);
  }

  /**
   * Reports how many changes the server has not taken yet.
   *
   * @method simulateUnsynced
   * @param {Number} number
   * @returns {void}
   */
  simulateUnsynced(number) {
    this.current?.options.onUnsyncedChanges(number);
  }

  /**
   * Closes the socket with a code, as the server would.
   *
   * @method simulateClose
   * @param {Number} code
   * @param {String} [reason]
   * @returns {void}
   */
  simulateClose(code, reason = '') {
    let current = this.current;
    if (!current) {
      return;
    }
    current.options.onSocketClose({ code, reason });
    current.options.onStatus('disconnected');
  }

  /**
   * Syncs the doc as the server would on connect: sends its `schema`
   * message, merges a Y.Doc built from the HTML into the service's Y.Doc
   * and reports the provider synced.
   *
   * @method simulateSync
   * @param {String} html Deltos HTML of the doc's content
   * @param {Object} [options]
   * @param {Number} [options.schemaVersion] The server's schema version, default Deltos `SCHEMA_VERSION`
   * @returns {void}
   */
  simulateSync(html, { schemaVersion = SCHEMA_VERSION } = {}) {
    let current = this.current;
    if (!current) {
      return;
    }
    this.deliver({ type: 'schema', version: schemaVersion });
    Y.applyUpdate(current.options.document, docYDocUpdate(html, { schemaVersion }), 'server');
    current.options.onSynced(true);
  }

  /**
   * Delivers a server message (an object, or a raw string sent as is).
   *
   * @method deliver
   * @param {Object|String} message
   * @returns {void}
   */
  deliver(message) {
    this.current?.options.onStateless(
      typeof message === 'string' ? message : JSON.stringify(message)
    );
  }

  /**
   * Answers the pending `version.name` request: `{ versionId }` succeeds,
   * `{ code }` fails.
   *
   * @method answerVersionName
   * @param {Object} reply
   * @returns {void}
   */
  answerVersionName(reply) {
    if (reply.code) {
      this.deliver({ type: 'version.failed', code: reply.code });
    } else {
      this.deliver({ type: 'version.named', versionId: reply.versionId });
    }
  }

  /**
   * Answers the latest `restore` request (echoing its ref): `{ versionId }`
   * succeeds, `{ code }` fails.
   *
   * @method answerRestore
   * @param {Object} reply
   * @returns {void}
   */
  answerRestore(reply) {
    let request = [...this.sent].reverse().find((message) => message.type === 'restore');
    let ref = request ? request.ref : null;
    if (reply.code) {
      this.deliver({ type: 'restore.result', ref, ok: false, code: reply.code });
    } else {
      this.deliver({ type: 'restore.result', ref, ok: true, versionId: reply.versionId ?? null });
    }
  }
}

/**
 * Registers FakeDocCollabService as `service:doc-collab` for each test.
 *
 * @method setupFakeDocCollab
 * @param {Object} hooks QUnit hooks
 * @returns {void}
 */
export function setupFakeDocCollab(hooks) {
  hooks.beforeEach(function () {
    this.owner.unregister('service:doc-collab');
    this.owner.register('service:doc-collab', FakeDocCollabService);
  });
}
