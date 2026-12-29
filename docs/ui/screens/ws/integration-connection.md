# Integration connection

> **Phase 4 spec, proposed.** No canvas artboard yet. Design rules: [design system](../../design-system.md). Source: the A Prometheus doc *Process Platform — Integrations admin UI* (§3, §8, §9), Gaia decisions PP-008, PP-017, PP-018 and Integrations D-002 to D-009, Limits D-002.

One connection of a workspace: its [Overview](#overview) (details and edit, status actions, test, health, service user, webhook, limits), its [Deliveries](#deliveries) (calls Gaia made through it) and its [Inbox](#inbox) (webhooks it received). The list of connections and the create flow are on the workspace's [Integrations tab](integrations.md).

| | |
|---|---|
| Route | **NEW route** `app.workspace.connection` (`/app/workspace/:shortcode/connection/:connection_id`) in `app/router.js` under `workspace`; in `services/acl.js` `routeMaps` on `integrationconnection.read`. The tab is `?tab=overview|deliveries|inbox` (`UrlState`), default `overview`. |
| Today | none |
| Page pattern | **detail** with tabs: page head, `AppUi::Tabs` in a card, then per tab a main column and a 340px side column (Overview) or one list box (Deliveries, Inbox) |
| Change | new screen (from existing parts and the **NEW** components listed in [Integrations](integrations.md#new-components-for-approval)) |

## Purpose
Look after one connection: see whether it works and why not, test it, pause or disable it, set up and rotate its webhook, tune its limits, and read what it sent and received.

## Who sees it
- Workspace admins (`workspace.update`) with `integrationconnection.read`, as on the [Integrations tab](integrations.md#who-sees-it). Others: the app's 403 page.
- Every write (edit, status, rotate, limits, delete) needs `integrationconnection.update` (`.delete` for Delete); Gaia checks `workspace.update` too (Integrations D-003) and answers 403.
- **Test connection** needs `integrationconnectiontest.create`.
- Deliveries and Inbox need `integrationdelivery.read` / `integrationinbox.read`; without one, its tab is hidden.

## Page frame

### Regions
1. **Page head** (`AppUi::PageHead`, [Page head](../../components/page-head.md)): the connection `name` as `h1`, the **connection health badge** (**NEW**) beside it, a muted meta line "<connector name> v<version> · in <workspace name> · created by <createdUserName> <relative date>". Back link to the workspace's Integrations tab. Breadcrumb Workspaces / <workspace> / Integrations / <name>. Right side: **New flow** (default, icon `plus`; opens `app.workflow.create` with `kind=integration_flow`, `workspace` and `connection` (the name), so the editor starts as an integration flow, with an `inbound_webhook` trigger for this connection when its connector declares triggers; shown with `workflow.create` and `workspace.update`; disabled connections still offer it), **Test connection** (secondary, icon `play`) and a "more" `AppUi::Dropdown` ([Dropdown](../../components/dropdown.md)) with the status actions (see [Status actions](#status-actions)) and **Delete connection** (danger, last).
2. **Tabs** (`AppUi::Tabs`, [Tabs and breadcrumb](../../components/tabs-and-breadcrumb.md)) in a card: **Overview** · **Deliveries** · **Inbox**. The Deliveries tab carries a count badge of failed deliveries in the last 24 h when not zero (the tab badge is #5 of [Workflow run](workflow-run.md#new-components-for-approval)).

### Data
- `store.findRecord('integrationconnection', id, { adapterOptions: { rels: 'serviceUser,owner' } })` (hasOne only), from `routes/app/workspace/connection.js`. The workspace comes from the parent `workspace` route by short code; a connection of another workspace is a 404.
- Fields read: `name`, `connectorKey`, `connectorVersion`, `status`, `disabledReason`, `disabledAt`, `failureStreak`, `circuitState`, `circuitOpenedAt`, `circuitRetryAt`, `circuitOpenings`, `config`, `credentials` (masked: `{ name: { isSet } }`), `limits`, `serviceUserId`, `ownerId`, `createdUserName`, `modifiedUserName`, `dateCreated`, `dateModified`, and resource `meta.effectiveLimits` (Limits D-002).
- The connector description (labels, field types, required scopes, triggers, webhook setup steps) from the connector catalog, as in [Integrations](integrations.md#data-1).

## Overview

### Regions
**Main column**

1. **Details** ([Box](../../components/box.md) primary, title "Details", header action **Edit**, icon `pencil`): key–value list (`.app-ui-key-value-list`, [Key–value list](../../components/key-value-list-timeline-accordion-milestone.md)): Name, Connector ("GitHub v1"), Owner (`AppUi::UserChip`), then one row per connector config field with its label: plain values as text (wrap anywhere), secrets as an `AppUi::Tag` "Set" (default) or "Not set" (warning) and never a value. Last row: Modified (relative, `modifiedUserName`).
   - <a id="edit"></a>**Edit** turns the box into the connection form of the [create flow](integrations.md#new-connection) step 2, in place: Name and the connector's fields, secrets write-only with "Set — leave empty to keep" (see [Secret fields](integrations.md#secret-fields)). Connector and version can't change (Gaia 422). Footer **Cancel** / **Save**. The rest of the page stays visible.
2. **Test connection** (box info, title "Test"), always present:
   - idle: the last test's result if there is one ("Passed <relative time> by <createdUserName>" with a success tag, or "Failed <relative time>" with a danger tag and its `message`), else "Not tested yet."; **Test connection** button (same action as the head button).
   - running: the button shows its spinner and reads "Testing…"; the box shows an `AppUi::Loader` line "Asking <connector name>…". After 5 s it reads "Still working. You can leave this page; the result shows here when it arrives." and the button stays disabled.
   - result: **Passed** → success `.callout` "Connected. <message>". **Failed** → danger callout with `message`; when `missingScopes` is not empty, a list "Missing permissions on <connector name>:" with each scope as a warning `AppUi::Tag`, and the hint "Grant them on the remote side, then test again."
   - a disabled connection the circuit disabled (`disabledReason` = `circuit`) shows a warning callout at the top of this box: "The system disabled this connection after repeated failures. A passing test lets you activate it again."
3. **Webhook** (box warning, title "Webhook"; only for connectors with inbound triggers):
   - the receiving URL is **not** shown after create: Gaia keeps only a hash (Integrations D-007). The box says "Webhook URL set <relative date of the last rotation>" (from `dateCreated` until Gaia records a rotation date; see New) and lists the event types the connector accepts as tags.
   - **Setup steps**: the connector's numbered remote-side steps (for GitHub: create the webhook on the App, paste the URL, content type JSON, pick the events).
   - **Rotate secret** (secondary, icon `refresh`): a confirm dialog ([Confirm dialog](../../components/confirm-dialog.md), `AppUi::Modal @tone="warning"`): "Rotate the webhook secret? The current URL stops working at once; deliveries are refused until you paste the new URL on <connector name>." Confirm **Rotate**. On success the box shows the new URL **once** exactly as in the create flow's [done step](integrations.md#new-connection): full URL (`ENV.api.host` + the relative `hookUrl`), copy button, "shown only once" warning, kept only in component state.
4. **Limits** (box info, title "Limits"): the connection-layer overrides, built from the Limits page rows of aprom-5825 (`app/templates/app/settings/limits.hbs`: `FormFields::FieldText` per key with info-icon tooltip, then a `<dl>` of Effective, Default, Maximum). Here the rows are the keys in `meta.effectiveLimits` (the keys a connection may override); each input holds the connection's override from `limits` (empty = inherit), and the facts show **Effective** (`meta.effectiveLimits[key]`) and the layer it comes from when known. Footer **Cancel** / **Save**; Gaia answers 422 above the maximum, shown under the field. The row markup is extracted from `limits.hbs` as-is into a shared component (an extraction, noted under [New components](#new-components-for-approval)).

**Side column (340px)**

5. **Health** (box, `@variant` from the status: `success` active, `warning` needs attention, `default` paused, `danger` disabled; title "Health"): key–value list:
   - **Status**: the health badge, and for `disabled` the reason ("by the system after repeated failures" when `disabledReason` is `circuit`, else "by <modifiedUserName>") and `disabledAt`.
   - **Circuit**: "Closed" (default tag) or "Open" (danger tag) with "since <circuitOpenedAt>" and "retries <relative circuitRetryAt>" (exact time in a tooltip).
   - **Failure streak**: `failureStreak` (danger text when > 0).
   - **Openings**: `circuitOpenings` ("times the circuit opened since the last reset").
   - **Last test**: as in the Test box, one line.
6. **Service user** (box default, title "Service user"): `AppUi::UserChip` of `serviceUser` (link to `app.user.page` for users who may read users), the line "Changes this connection makes in Gaia are attributed to this user." Its roles are not loaded in this slice (see New).

### Status actions
The head menu offers, by current `status`:

| Status | Actions |
|---|---|
| `active` | **Pause**, **Disable** |
| `needs_attention` | **Activate** (after fixing credentials), **Pause**, **Disable** |
| `paused` | **Activate**, **Disable** |
| `disabled` | **Activate** |

- Each is a PATCH of `status` (`active`, `paused`, `disabled`). Pause and Activate act at once with a toast ("Paused. No calls go out until you activate it."). **Disable** asks a confirm (`AppUi::Modal @tone="danger"`): "Disable <name>? Workflows that use it fail their connector steps until it is activated again."
- **Activate** on a connection the circuit disabled is refused by Gaia (422, `REENABLE_NEEDS_TEST`) unless a test passed since `disabledAt`. As a hint only (Gaia's 422 is the authority), the UI shows the action disabled with the tooltip "Run a passing test first" until the latest test passed after `disabledAt`; if Gaia still refuses, its message shows in a danger toast. Gaia resets the streak and circuit on that activation.
- **Delete connection**: type-the-name confirm (design-system §8): "Workflows that use it stop working, and its service user is deactivated." Gaia deactivates the service user in the same transaction. On success, back to the Integrations tab with a toast.

### Data
- Last test: `store.query('integrationconnectiontest', { query: '(Integrationconnectiontest.connectionId : <id>)', sort: 'Integrationconnectiontest.dateCreated', order: 'DESC', limit: 1 })`. Fields: `status` (`queued`, `passed`, `failed`), `message`, `missingScopes`, `finishedAt`, `createdUserName`, `dateCreated`.
- Test: `store.createRecord('integrationconnectiontest', { connectionId }).save()` queues an `integration.test` job (Integrations D-005) and returns the record `queued`. The UI polls `findRecord` every 2 s until `status` is not `queued` or the user leaves (stop polling on destroy). The source doc's `job.completed` Hermes push replaces the polling when Gaia publishes it (see New).
- Edit: PATCH `name`, `config`, `credentials` (only the secrets the user typed). Status: PATCH `status`. Limits: PATCH `limits` (JSON object of key → value; empty input removes the key). Rotate: PATCH with `hookSecret: null`; the response's `hookUrl` / `hookSecret` show once.
- After each save, reload the record so the masked fields, health and `meta.effectiveLimits` are Gaia's.
- No live health updates in this slice (`integration.connection.health` is in New).

### States
- Loading: page head skeleton; per-box skeletons.
- Not found (or another workspace's connection): 404; load failure: 500.
- Read-only viewer (no `integrationconnection.update`): no Edit, no status menu items, no Rotate, Limits inputs read-only.
- Test failed to start (403 / 5xx): danger callout in the Test box with **Try again**.

## Deliveries

One row per connector call (`integrationdelivery`, read-only, Integrations D-006): the **delivery log table** (**NEW**).

### Regions
1. **Deliveries box** (box primary, no padding, title "Deliveries"):
   - top: `AppUi::ListToolbar` ([List toolbar and pager](../../components/list-toolbar-and-pager.md)) with `AppUi::Segmented` status filter **All** · **Failed** · **OK** (the segmented-as-filter use is #4 of [Workflow run](workflow-run.md#new-components-for-approval)).
   - body: `AppUi::DataTable`:

     | Column | Content | Gaia field | Priority |
     |---|---|---|---|
     | **Operation** | operation name, monospaced (`issue.create`) | `operation` | main column |
     | **Outcome** | `AppUi::Tag`: "OK" (success) when `outcome` is `ok`, else the error class (danger; `rate_limited` / `timeout` warning); `businessOutcome` (e.g. `already_exists`) as a default tag after it | `outcome`, `businessOutcome`, `errorClass` | |
     | **Attempt** | "2" of the job's attempts | `attempt` | `lo` |
     | **HTTP** | status code, danger text for ≥ 400 | `httpStatus` | |
     | **Excerpt** | first line of `responseExcerpt` or `error`, muted, wraps anywhere, two lines then clipped with the full text in the expanded row | `responseExcerpt`, `error` | `lo` |
     | **Remote request id** | monospaced, wraps anywhere | `remoteRequestId` | `lo` |
     | **Duration** | `durationMs` as "340 ms" / "2.1 s", right-aligned | `durationMs` | `lo` |
     | **Created** | relative, exact time in a tooltip; default sort newest first | `createdAt` | |
     | **Run** | link "Run <ref>" to the [run page](workflow-run.md#run-page) (`app.workflow.run`) when the delivery's job belongs to a run; else empty | `jobId` → `job.runId` → `workflowrun.workflowId` | |

   - a row expands (`AppUi::Accordion`) to show the full `error`, `responseExcerpt` (monospaced block) and the job id.
   - footer: `AppUi::Pager`, 25 per page.

### Data
- `store.query('integrationdelivery', { query: '(Integrationdelivery.connectionId : <id>)' [+ ' AND (Integrationdelivery.outcome : ok)' for OK, ' AND (Integrationdelivery.outcome !: ok)' for Failed], sort: 'Integrationdelivery.createdAt', order: 'DESC', limit: 25, page })`.
- Run links: the route (or a `ListLoader`) loads them and passes them to `Integration::DeliveryLog` as data; the component never calls the API. One `anyOf('Job', 'id', jobIds)` query for the page's job ids (fields `runId`), then one `anyOf('Workflowrun', 'id', runIds)` for `workflowId`. Job reads are system-admin only today (see New); without them the Run column hides.
- `?tab=deliveries&outcome=all|failed|ok&page=` in the URL.

### States
- Loading: table skeleton rows. Empty: `AppUi::EmptyState` small "No calls yet. Calls this connection makes show here." (Failed view: "No failed calls."). Error: empty state with **Try again**.

## Inbox

Inbound webhook deliveries (`integrationinbox`), only for connectors with inbound triggers; the tab is hidden otherwise.

### Regions
1. **Inbox box** (box info, no padding, title "Inbox"): `AppUi::DataTable` (a plain documented table, not the delivery log table):

   | Column | Content | Gaia field | Priority |
   |---|---|---|---|
   | **Event type** | monospaced (`issues.opened`) | `eventType` | main column |
   | **Delivery id** | the remote system's delivery id, monospaced, wraps anywhere | `deliveryId` | `lo` |
   | **Status** | `AppUi::Tag`: Received (info), Processed (success), Ignored (default) | `status` (`received`, `processed`, `ignored`) | |
   | **Received** | relative, exact time in a tooltip; default sort newest first | `receivedAt` | |

   Footer: `AppUi::Pager`, 25 per page. The payload is not shown in this slice (it may hold personal data; see New).

### Data
- `store.query('integrationinbox', { query: '(Integrationinbox.connectionId : <id>)', sort: 'Integrationinbox.receivedAt', order: 'DESC', limit: 25, page })`. `?tab=inbox&page=` in the URL.

### States
- Loading: skeleton rows. Empty: "No webhooks received yet. Check the setup steps on the Overview tab." Error: empty state with **Try again**.

## Phone and tablet
- **1440px**: Overview in two columns (main: Details, Test, Webhook, Limits; side 340px: Health, Service user). Deliveries and Inbox: one full-width box with every column.
- **820px** (≤1180px and ≤860px): Overview is one column in this order: Health, Test, Details, Webhook, Limits, Service user (health first: it answers "does it work"). Deliveries hides the `lo` columns (Attempt, Excerpt, Remote request id, Duration); Inbox hides Delivery id. Tabs scroll sideways. Confirm dialogs open full screen with actions fixed at the bottom.
- **390px** (≤600px): page head stacks; **Test connection** goes full width under the title, the "more" menu stays top-right (44px). Delivery rows become cards ([Tables on phones](../../patterns/tables-on-phones.md)): Operation as the title, Outcome tag top-right, then "HTTP · Created · Run" on one muted line; the row expands as on desktop. Inbox rows: Event type, Status tag top-right, Received below. Limits rows stack input above facts. The rotated webhook URL wraps anywhere; its copy button is full width.

## Edge cases
- Long names, config values, excerpts, request ids and URLs wrap anywhere; operation names and event types too (monospaced, break anywhere).
- A circuit open with `circuitRetryAt` in the past: "retrying now".
- A test still `queued` when the page opens (started elsewhere): the Test box shows the running state and polls.
- A connector version no longer in the catalog: Details shows raw config keys as labels; secrets still show Set / Not set; the create form isn't offered.
- Many deliveries: paged; the failed-in-24h count on the tab caps at "99+".

## New components for approval
The components this page uses that need approval are listed once in [Integrations](integrations.md#new-components-for-approval): the **connector card** (not on this page), the **connection health badge** (head, Health box) and the **delivery log table** (Deliveries). The ones specified here (numbered locally) are:

| # | What | Kind | Used by |
|---|---|---|---|
| 1 | **Delivery log table** (`Integration::DeliveryLog`): `AppUi::DataTable` with the columns above, outcome tags mapped from `outcome` / `businessOutcome`, expandable rows, the status filter and the run link; reusable by the step detail's Deliveries table of [Workflow run](workflow-run.md#step-detail) | **NEW** component | Deliveries tab |
| 2 | Test box states (idle, running, still working, passed, failed with missing scopes) | new composition of documented `AppUi::Box`, `AppUi::Loader`, `.callout`, `AppUi::Tag` | Overview |

Not for approval: the Limits box reuses the limit override row of the Limits page (`limits.hbs`, aprom-5825), extracted as-is into a component so both screens share it (no new design).

## Change from today
- New screen; nothing is removed.

## New (needs its own issue)
- The connection page with Overview (details, edit, status actions, health, service user): no issue yet.
- Test connection with polling and missing scopes: no issue yet.
- Webhook box with Rotate secret: no issue yet. Gaia: the date of the last rotation is not stored (today `dateModified` changes on every edit).
- Limits override box (and extracting the Limits row): no issue yet.
- Deliveries tab with the delivery log table: no issue yet. Gaia: job reads for workspace admins (today system administrators only), for the Run link — shared with aprom-5874.
- Inbox tab: no issue yet. Gaia: the run an inbox row started (the source doc's "the run they started") is not on `integrationinbox`; showing the payload safely (masking) is undecided.
- Live updates: `integration.connection.health` and `job.completed` through Hermes (Gaia `EventNames.php`, Hermes `names.js`); Gaia doesn't publish them yet, so this slice polls the test and reloads on save.
- The service user's roles and permissions in the Service user box: not loaded in this slice.
- Gaia: a read API for the connector catalog, as in [Integrations](integrations.md#new-needs-its-own-issue).
