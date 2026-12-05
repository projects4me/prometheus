# Mnemosyne gateway

`app/services/mnemosyne.js` is the only place that knows Mnemosyne's HTTP API. The workspace Environment tab
uses it to show each repository's credential and index status and to let workspace admins set or remove the
credential. The browser calls Mnemosyne directly with the user's Gaia access token, so the secret never passes
through Gaia.

## Configuration

`ENV.mnemosyne.url` from `MNEMOSYNE_URL` (`MNEMOSYNE_URL_DEV` in development, `MNEMOSYNE_URL_PRODUCTION` in
production): Mnemosyne's HTTP origin. Empty means not configured: `available` is false and every call fails with
`unavailable` without sending anything. The test environment uses the fake host `http://mnemosyne.test`, which
Mirage answers.

## API

| Member | Request | Result |
|---|---|---|
| `available` | | A Mnemosyne URL is configured. |
| `repositoryStatus(workspaceId)` | `GET /repositories/status?workspaceId=` | `Map<repositoryId, {credential: {set, updatedAt}, index: {indexedAt, indexedCommit, lastBuild: {at, status}\|null}}>`, dates as `Date` or null. |
| `setCredential(repositoryId, secret)` | `PUT /repositories/{id}/credential` body `{secret}` | `{updatedAt}` as a `Date`. A secret outside 1 to 4096 characters fails with `invalid` before sending. |
| `removeCredential(repositoryId)` | `DELETE /repositories/{id}/credential` | Nothing (204). |

Each call awaits `session.ensureFreshToken()`, sends `Authorization: Bearer <token>` and, on a 401, forces a
refresh and retries once. Failures reject with a `MnemosyneError` (`app/utils/mnemosyne-error.js`) whose `code` is:

| Code | When |
|---|---|
| `unauthorized` | 401 after the retry, or the token refresh failed |
| `forbidden` | 403 (not a workspace admin) |
| `not_found` | 404 |
| `invalid` | 400, 422, or a secret refused before sending |
| `unavailable` | no URL, network error, 5xx, any other status, or an unreadable body |

The secret and the token are never logged, kept on the service or put into an error (its message is only the code).

## Contract (proposed to A Mnemosyne)

- Status: `{repositories: [{repositoryId, credential: {set, updatedAt}, index: {indexedAt, indexedCommit,
  lastBuild: {at, status: 'succeeded'|'failed'}|null}}]}`.
- `PUT` body `{secret}` (1 to 4096 characters) answers 200 `{updatedAt}`; `DELETE` answers 204.
- 403 `{code: 'forbidden'}` for anyone who isn't a workspace admin.

If Mnemosyne adapts the contract, only the service and the Mirage handlers change.

## Mirage

`mirage/route-handlers/mnemosyne.js` answers the three endpoints on `ENV.mnemosyne.url`, from the Mirage-only
`mnemosyne-repository` model keyed by repository id (`mirage/models/`, `mirage/factories/`).

- `seedMnemosyneStatus(server, workspaceId, [a, b, c])` seeds the three states: credential set with a succeeded
  build, no credential and not indexed, credential set with a failed last build. The default scenario seeds them
  for workspace `1`, repositories `1`, `2` and `3`.
- `failMnemosyne(server, 403 | 503 | null)` makes every endpoint answer 403 `{code: 'forbidden'}` or 503
  `{code: 'unavailable'}` until cleared.
