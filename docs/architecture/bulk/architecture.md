# Bulk queries and saves — Prometheus

`services/bulk.js` batches independent `store.query` calls (`query`) and
record saves (`save`) into `POST /api/v1/bulk` requests and still returns
ordinary Ember Data records.

Gaia contract (limits, permissions, what it refuses): sibling repo
`gaia/docs/architecture/bulk/decisions.md`.

## When to use it

Use it when a route or service makes several **independent reads** whose
shape is known up front, for example the Task Board's lanes, Dashboard widgets
or the Gantt's milestones and issues. Each saved round trip matters most on
slow connections.

Don't use it for:

- a single query (plain `store.query` is simpler);
- a query that depends on another one's result (items can't refer to each
  other);
- writes: use `save` (below) for many POST/PATCH saves; DELETE is not
  supported.

## Usage

```js
@service bulk;

let results = await this.bulk.query([
    { id: 'lane-new', modelName: 'issue', query: { query: '...', rels: 'assignedTo', limit: -1 } },
    { id: 'statuses', modelName: 'issuestatus', query: { sort: 'Issuestatus.sortOrder' } }
]);

results['lane-new'].records; // Ember Data records, already in the store
results['lane-new'].meta;    // the response meta, as on a store.query result
results.statuses.error;      // set instead of records when that item failed
```

`query` is the same options object the route would pass to `store.query`.
Ids must be unique within the call.

## How it works

| Step | Behaviour |
|---|---|
| URL | Each item's URL comes from the model's adapter (`buildURL(..., 'query')`, `sortQueryParams`, `ajaxOptions`), so it is exactly what `store.query` would send, made relative (`/api/v1/...`). |
| Transport | The batch goes through the application adapter's `ajax`, so token refresh, the 401 retry and the test waiter apply. |
| Results | Results are plain arrays of records plus the response `meta`, not live record arrays. A 2xx item is normalized by the model's serializer (`normalizeResponse(..., 'query')`) and pushed into the store. A non-2xx item becomes the adapter's error for that status (e.g. `ForbiddenError`) for that id only. |
| Limit | More items than `ENV.APP.bulkMaxRequests` (default 25, Gaia's `BULK_MAX_REQUESTS`) are split into several bulk requests, sent one after another (Gaia runs each batch sequentially under one PHP time limit), and the results merged. |
| Fallback | If a bulk request itself fails (403 because the role lacks `bulk.create`, a network error, a non-200 answer), its items and those of any later batch run as separate `store.query` calls in parallel and return the same shape; no further bulk request is tried in that call. One `console.warn` (with the error) per `query()` call. Errors while building the batch (before the request) propagate instead of falling back. |

The fallback keeps every screen working for roles without `bulk.create`; they
only lose the saved round trips. Each item is authorized by Gaia like a
direct call, so the service never widens what a user can read.

## Saving records

`save(items, { onProgress })` sends many record saves in as few bulk requests
as the limit allows, for screens that save hundreds of records at once (the
role permissions page). Gaia runs the items in order, authorizes each like a
direct call and has **no rollback**: a failed item leaves the others saved.

```js
let results = await this.bulk.save(
    changed.map((permission) => ({ id: permission.id, modelName: 'permission', record: permission, method: 'POST' })),
    { onProgress: (done, total) => (this.saved = done) }
);

results[id].payload; // the 2xx body, already pushed into the store
results[id].record;  // the saved record
results[id].error;   // set instead when that item failed (the adapter's error, e.g. PermissionAdapterError)
```

| Step | Behaviour |
|---|---|
| Method | `method` is `POST` or `PATCH`. It defaults to `POST` for a `record.isNew` record and `PATCH` otherwise; force `POST` for a record that exists only on the client (a permission grant with `shouldCreate`). Any other method throws before anything is sent. |
| Request | The model's adapter builds each item with `saveRequestFor(store, snapshot, method)`, the same method its `createRecord`/`updateRecord` use, so the URL (`urlForCreateRecord`/`urlForUpdateRecord` through `buildURL`, made relative) and body are exactly what `record.save()` sends. A PATCH with no changed attribute is not sent and returns `{ payload: null, record }`, as `save()` sends nothing. |
| Batches | Items are split into batches of `ENV.APP.bulkMaxRequests` (25), sent one after another; `onProgress(done, total)` is called after each batch (60 items: 25/60, 50/60, 60/60). |
| Results | A 2xx item's body is normalized with the model's serializer (`createRecord`/`updateRecord` request type) and pushed into the store, which clears the saved changes. Any other status becomes the model adapter's `handleResponse` error for that id only (the application adapter's when the model adapter has none). The record's own lifecycle is not run: an `isNew` record without an id stays new and the pushed record is a separate one, so `save` suits records that have ids. |
| Fallback | When a bulk request is refused (403 without `bulk.create`, or a 401 the token refresh cannot recover), Gaia ran none of it: that batch and every later one are saved one by one through the model adapter's `ajax`, in order, with the same request, result shape and `onProgress` after each item. Any other failure (5xx, network error, an answer without responses) may come after some items ran, so writes are never re-sent: that batch and every later one get `{ error }` with the bulk call's error and are not sent. One `console.warn` per call. |
| Hermes | Each item is noted as this tab's own write (`noteLocalWrite`), as `createRecord`/`updateRecord` do. |

## Dashboard widgets: registering a first load

The dashboard (`routes/app/index.js`) loads the system issue statuses and the
first page of every widget the user shows in **one** `bulk.query`. A widget
registers its first load by declaring it in its metadata entry,
`views.Dashboard.widgets.<name>` (`utils/metadata/metadata.js`):

```js
recentIssues: {
    model: 'issue',                  // the Ember Data model to query
    options: {                       // the store.query options of the first load
        query: "((Issue.projectId CONTAINS ```MY_PROJECTS```) AND ...)",
        rels: 'project',
        sort: 'Issue.dateModified',
        order: 'DESC',
        limit: 5
    },
    // ...display settings (fields, pageSize, filters, ...)
}
```

| Rule | Behaviour |
|---|---|
| Who is batched | Only the widgets in the user's list (`currentUser.user.dashboard.widgets`, or the defaults) that declare both `model` and `options`; unknown names are dropped before the batch. |
| Options | The placeholders in `options.query` (`ME`, `MY_PROJECTS`, `WEEK_START`, ...) are filled in by `_getWidgetSettings` before the item is built. |
| Item id | The widget's name; the statuses item is `system-issuestatuses`. |
| Result | The widget gets the item's records as `@data` (a plain array). |
| Failed item | The widget gets an empty `@data` and the error goes to `errorManager.handleLoadError`; the other widgets render. |
| No declaration | The widget gets no `@data` and loads itself. |

Only the first load goes through the dashboard. Paging, week switching and
refresh stay in the widget components (`components/widgets/*.js`), which call
the store directly.

## Tests

- Unit: `tests/unit/services/bulk-test.js`.
- Mirage: `mirage/route-handlers/bulk.js` answers each GET, POST or PATCH
  item with the handler Mirage registered for its method and URL (a write's
  body is passed on), so acceptance tests see the same data as separate calls.
