# Docs collab connection — Prometheus

Naming and restoring doc versions go through the docs collab server
(`hermes/collab`), which holds the live doc. `services/doc-collab.js` is the
client connection to it. For now it carries **stateless messages only**: it
opens a Hocuspocus provider on a Y.Doc that nothing edits. There is no editor,
no presence/awareness, no token refresh over the connection and no agent
intents yet.

Contract: sibling repo `hermes/collab/README.md` ("Client messages", close
codes) and `hermes/collab/docs/agent-intents-contract.md` §3.1 to §3.2.

## Pieces

| Piece | Job |
|---|---|
| `app/services/doc-collab.js` | One connection for one open doc: status, read-only state, subscriptions, `version.name` and `restore` requests, close codes. |
| `app/utils/docs/collab-messages.js` | Parses server messages (JSON strings; unknown types and malformed payloads are dropped) and builds client messages. Knows nothing of the connection. |
| `tests/helpers/fake-doc-collab.js` | Fake service for tests (see Testing). |

Dependencies: `@hocuspocus/provider` 2.15.3 and `yjs` 13.6.33, pinned to the
collab server's versions.

## Config

`ENV.collab.url` from `COLLAB_URL` (`COLLAB_URL_DEV` in development,
`COLLAB_URL_PRODUCTION` in production). Empty means not configured: the
service's `available` is false, its `status` is `unavailable` and `open()`
returns false. The test environment always leaves it empty.

## API

| Member | Meaning |
|---|---|
| `available` | A collab URL is configured. |
| `status` | `connecting`, `connected`, `closed` or `unavailable`. A disconnect the provider retries reads as `connecting`. |
| `readOnly` | From the latest `access` message (`readOnly: true` means the server drops this client's updates). Reset on `open()`. |
| `open(docId)` | Opens `doc:<docId>` with the user's current Gaia access token (read from `services/session.js` each time the provider connects). Closes any open doc first. |
| `close()` | Destroys the provider, websocket and Y.Doc; pending requests fail with `closed`. Also runs when the service is destroyed. |
| `on(type, handler)` | Subscribes to one server message type; returns a disposer. A throwing handler does not stop the others. |
| `nameVersion(name)` | Sends `{"type":"version.name","name":…}` (trimmed, 1 to 200 characters). Resolves with the version id on `version.named`; rejects with a `CollabRequestError` whose `code` is the `version.failed` code, `invalid` (checked before sending), `timeout`, `unavailable` or `closed`. |
| `restore(versionId)` | Sends `{"type":"restore","versionId","ref"}` with a per-service counter ref (`restore-<n>`; `crypto.randomUUID` is missing outside secure contexts) and resolves on the `restore.result` with that ref: `{ ok: true, versionId }` (the restore version, or null) or `{ ok: false, code }` (the server's code, `invalid` for an empty id, `timeout`, `unavailable` or `closed`). Replies with another ref are ignored. It never rejects. |

Both requests time out after 15 s with code `timeout`. `version.name` replies
carry no ref; the server answers a doc's requests in order, so they are matched
oldest first, and a request that timed out keeps its place until its late reply
arrives or the connection drops. Any disconnect fails pending requests with
`closed`, since their replies are lost with the socket. Requests are sent only
while `status` is `connected` (the provider drops stateless messages while it
connects); otherwise, or when the send throws, they fail with `unavailable`
and send nothing. Events from a connection that `open()` has since replaced
are ignored.

## Close codes

| Code | Client |
|---|---|
| `4409 schema too new` | The provider would reconnect by itself, so the websocket's `onClose` option (which runs before the provider's own close handling) calls `disconnect()` on it. `status` → `closed`. |
| `4401 doc deleted` / `access lost` | No reconnect; `disconnect()` as well, to be sure. `status` → `closed`. Reopen with `open()` (a fresh token) if the user should still have access. |
| `1009 update too large` | No reconnect. `status` → `closed`. |
| anything else (e.g. `4429`) | The provider reconnects; `status` → `connecting`. |

A refused token (`onAuthenticationFailed`) also stops the connection.

## Logging

Never log the token or document content: no message payloads in logs. The
service logs only the message type when a subscriber throws.

## Testing

The provider factory is one injectable function, `providerFactory(options)`,
returning `{ provider, socket }`; the real one wraps `HocuspocusProviderWebsocket`
and `HocuspocusProvider`. `tests/helpers/fake-doc-collab.js` ships
`FakeDocCollabService`, the real service with a fake factory and a fixed URL,
so parsing, request matching and close codes run as in the app:

- QUnit: `setupFakeDocCollab(hooks)` registers it as `service:doc-collab`.
- Yadda: annotate the feature `@setupDocCollabFake`.
- Helpers: `deliver(message)`, `answerVersionName({ versionId } | { code })`,
  `answerRestore({ versionId } | { code })` (echoes the latest restore's ref),
  `simulateStatus(status)`, `simulateClose(code, reason)`, and `sent` (the
  client's messages on the current connection).

Unit tests: `tests/unit/utils/docs/collab-messages-test.js`,
`tests/unit/services/doc-collab-test.js`.
