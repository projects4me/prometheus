# Integrations (workspace tab)

> **Phase 4 spec, proposed.** No canvas artboard yet. Design rules: [design system](../../design-system.md). Source: the A Prometheus doc *Process Platform — Integrations admin UI* (§1–§3, §9), Gaia decisions PP-008, PP-017, PP-018 and Integrations D-001 to D-009.

This spec covers the **Integrations** tab of the [workspace page](workspace.md): the [connections table](#connections-table) and the [New connection](#new-connection) flow (connector catalog, then the connection form, then the webhook URL shown once). One connection's own page (overview, test, health, webhook, limits, deliveries, inbox) is [Integration connection](integration-connection.md).

| | |
|---|---|
| Route | **NEW route** `app.workspace.settings.integrations` (`/app/workspace/:shortcode/settings/integrations`), after `agents` in `app/router.js`; in `services/acl.js` `routeMaps` on `workspace.update` (see *Who sees it*). The create flow is a modal on this route, not a route of its own. |
| Today | none. The workspace tabs are in `Workspace::Head` over `app/templates/app/workspace/settings.hbs` |
| Page pattern | detail with tabs ([Workspace](workspace.md)); the tab body is a **list** in one box |
| Change | new screen (from existing parts and three **NEW** components) |

## Purpose
Let a workspace admin see every external system the workspace is connected to and whether each connection is healthy, and connect a new one from the connectors Gaia ships.

## Who sees it
- Integrations belong to the workspace and its admin owns them (PP-017). Gaia allows writing a connection only with `workspace.update` on top of the `integrationconnection` action (Integrations D-003, 403 otherwise).
- The tab shows for users with `workspace.update` and `integrationconnection.read`. Others don't see the tab; the route answers with the app's 403 page.
- **New connection** needs `integrationconnection.create` as well.
- Project members and project admins see no connection health here (open question in the source doc; out of this slice).

## Connections table

### Regions
1. **Workspace tabs** (`AppUi::Tabs`, [Tabs and breadcrumb](../../components/tabs-and-breadcrumb.md)): a new tab **Integrations** after **Agents** (and before **Stuck runs** when that tab exists), icon `plug`.
2. **Connections box** ([Box](../../components/box.md) primary, no padding, title "Connections", count of connections in the header; header action **New connection**, `AppUi::Button` primary, icon `plus`):
   - body: `AppUi::DataTable` ([Data table](../../components/data-table.md)), one row per connection:

     | Column | Content | Gaia field | Width / priority |
     |---|---|---|---|
     | **Name** | link to the [connection page](integration-connection.md); wraps anywhere | `name` | main column |
     | **Connector** | connector name and version, muted "v1" (`GitHub v1`); the connector's icon when the catalog gives one | `connectorKey`, `connectorVersion` (name from the [catalog](#connector-catalog)) | |
     | **Status** | **connection health badge** (**NEW**, see [New components](#new-components-for-approval)) | `status` (`active`, `needs_attention`, `paused`, `disabled`), `disabledReason` | |
     | **Circuit** | `AppUi::Tag`: "Closed" (default) or "Open" (danger) with "retry <relative time>" muted; the exact time in a tooltip | `circuitState` (`closed`, `open`), `circuitRetryAt` | `lo` |
     | **Failure streak** | number, right-aligned; `0` muted; danger text from the first failure | `failureStreak` | `lo` |
     | **Modified** | relative date, exact date and `modifiedUserName` in a tooltip; default sort, newest first | `dateModified`, `modifiedUserName` | |

     No row menu: actions on a connection (pause, test, rotate, delete) are on its page.
   - footer: `AppUi::Pager` ([List toolbar and pager](../../components/list-toolbar-and-pager.md)), 20 per page, only when there is more than one page.
3. **New connection modal** (see [New connection](#new-connection)).

### Data
- `store.query('integrationconnection', { query: '(Integrationconnection.workspaceId : <workspace id>)', sort: 'Integrationconnection.dateModified', order: 'DESC', limit: 20, page })`. No `rels`: the table needs only the connection's own fields.
- Gaia masks every response (ConnectionDocumentMasker): `credentials` comes as `{ <secret name>: { isSet: true|false } }` and `hookSecret` is never sent. The table reads neither.
- Connector names come from the [connector catalog](#connector-catalog), loaded once per visit; until it loads, or for a connector it doesn't list, the Connector column shows the raw `connectorKey`.
- `?page=` in the URL.
- No live updates in this slice: the box reloads when the tab opens and after a create. Health pushes (`integration.connection.health` through Hermes) are in New.

### States
- Loaded: as above.
- Loading: the box with 3 table skeleton rows ([Empty, error and loading](../../components/empty-error-and-loading.md)).
- Empty: `AppUi::EmptyState` inside the box: icon `plug`, "No integrations yet. Connect GitHub, Jira or email so workflows can work with them.", primary **New connection** (only with create permission).
- Error: `AppUi::EmptyState` error variant inside the box, "Couldn't load the connections.", **Try again** reloads the query.
- No permission: tab hidden, route 403 (see *Who sees it*).

### Phone and tablet
- **1440px**: the tab bar, then the Connections box at full content width with all six columns.
- **820px** (≤860px): Circuit and Failure streak (`lo`) hide; the badge keeps the circuit visible because an open circuit shows on it (see the badge's states). Tabs scroll sideways, as on the workspace page.
- **390px** (≤600px): rows become stacked cards ([Tables on phones](../../patterns/tables-on-phones.md)): Name as the card title, Status badge top-right, then "Connector · Modified" on one muted line. **New connection** moves out of the box header to a full-width button above the box (44px tap).

### Edge cases
- Long names wrap anywhere; connector names never wrap.
- A connection whose connector version is no longer in the catalog: Connector shows `<key> v<version>` with a warning `AppUi::Tag` "Unknown connector".
- Many connections: the pager; the count in the header uses separators.

## New connection

Two steps plus a done screen: pick a connector, fill its form; the done screen shows the webhook URL once and appears only for connectors with inbound triggers.

### Regions
1. **Modal** ([Modal](../../components/modal.md), `AppUi::Modal @size="lg"`), title "New connection", step line "1 of 2 · Choose a connector" / "2 of 2 · <connector name>"; the done step has no step line.
2. **Step 1 — connector catalog**: a grid of **connector cards** (**NEW**), three per row at 1440px. Each card: connector icon, name ("GitHub"), version muted, a short line of what it can do (its operations and triggers as `AppUi::Tag`s, at most four then "+N"), and the auth types it supports ("GitHub App installation"). The whole card is one button; selecting it goes to step 2. A card for a connector that needs a newer Gaia, or is disabled by the installation, is not listed.
   - Footer: **Cancel** (secondary).
3. **Step 2 — connection form**: one form card ([Forms and validation](../../patterns/forms-and-validation.md)), fields in this order:
   - **Name** * — `FormFields::FieldText`, unique in the workspace (Gaia 422 "name taken" shows under the field). Prefilled "<connector name>".
   - **Auth type** — `FormFields::FieldRelate` over the connector's `authTypes`; hidden when the connector has one.
   - **Connector fields** — one field per `configFields` entry of the connector description, in the connector's order, each with its `label`, `*` when `required`:
     - `type: string` → `FormFields::FieldText`;
     - `type: text` → `FormFields::FieldTextArea` (e.g. a PEM private key, monospaced);
     - `type: int` → `FormFields::FieldText @type="number"`;
     - `type: bool` → `FormFields::FieldSwitch`;
     - `secret: true` → `FormFields::FieldText @type="password"` (or the text area, masked, for `text`) with an info icon "Stored encrypted. It is never shown again." See [Secret fields](#secret-fields).
     Non-secret values go to `config`, secret ones to `credentials` (Integrations D-002).
   - **Required scopes**: a static `.callout` info ([Callout](../../components/callout-and-alert.md)) listing the connector's `requiredScopes` as tags, "Grant these on the remote side before you test."
   - Footer: **Back** (secondary, back to step 1, keeps nothing), **Cancel**, **Create connection** (primary).
4. **Step 3 — done** (only for connectors with inbound triggers; others close the modal and open the [connection page](integration-connection.md)):
   - a success `.callout`: "Connection created."
   - **Webhook URL** box (warning): the full URL in a read-only monospaced `FormFields::FieldText` with a copy button (`AppUi::Button` ghost icon-only `files-o`, as the icon set has no `copy`; success toast), and a warning callout "Copy it now. It is shown only once; you can rotate it later on the connection page."
   - the remote-side setup steps for this connector (numbered list), as on the connection page's Webhook box.
   - Footer: **Open connection** (primary) → the connection page; **Close**.

### Data
- **Connector catalog**: the connector descriptions Gaia's `ConnectorRegistry` holds (`app/metadata/integrations.php`; `Connector::describe()`, `operations()`, `triggers()`): `key`, `name`, `version`, `authTypes`, `configFields` (`name`, `label`, `type`, `required`, `secret`), `requiredScopes`, operation and trigger names. **Gaia has no read API for it today** (see New); the modal is built against the proposed `store.findAll('connector')`.
- Create: `store.createRecord('integrationconnection', { workspaceId, connectorKey, connectorVersion, name, config, credentials }).save()`. Gaia sets `status` (`active`), `ownerId` (the caller), `serviceUserId` and creates the service user in the same transaction (Integrations D-004).
- The create response carries the webhook secret once (Integrations D-007): `hookSecret` (plain, this response only) and `hookUrl`, a **relative** path `/api/v1/integrationhook?connection=<id>&secret=<secret>`. The UI shows `ENV.api.host` + `hookUrl` and never stores it: it lives only in the modal's state and is gone when the modal closes. The record in the store keeps no `hookUrl`/`hookSecret` after the modal closes (unload the attributes).
- 422 errors map to their field (`source.pointer` / field name: `name`, `config.<field>`, `credentials.<field>`); others show as a danger callout at the top of the form.

### Secret fields
- Write-only: the form never fills a secret from the server. On create they are empty inputs.
- Once saved, Gaia returns `credentials.<name>.isSet`. Wherever the connection is edited ([connection page](integration-connection.md#edit)), a set secret shows as an empty password input with the placeholder "Set — leave empty to keep" and a default `AppUi::Tag` "Set" beside the label; an unset one shows "Not set".
- Saving an empty secret keeps the stored one (ConnectionCredentials); there is no "clear secret" in this slice.
- Secrets are never logged, put in the URL, or kept in the store after save.

### States
- Step 1 loading: card skeletons (3); error: `AppUi::EmptyState` error "Couldn't load the connectors." with **Try again**; empty: "No connectors are available on this installation."
- Step 2 saving: **Create connection** shows its spinner and the form is read-only; Cancel stays.
- Step 2 errors: per field under the field (FormFields validation messages); a 403 shows the danger callout "Only a workspace admin can add connections."
- Closing the modal in step 2 with typed values asks the app's unsaved-changes confirm. Closing in step 3 asks "You won't see this webhook URL again. Close anyway?" (`AppUi::Modal @tone="warning"` confirm) unless the copy button was used.

### Phone and tablet
- **1440px**: modal `lg`, three connector cards per row; the form in one column at the modal's width.
- **820px** (≤860px): the modal opens full screen with its actions fixed at the bottom (design-system §7); two cards per row.
- **390px** (≤600px): one card per row (icon and name on one line, tags below); fields full width; the webhook URL wraps anywhere inside its field and the copy button sits on its own row, full width.

### Edge cases
- A connector with no config fields: step 2 shows Name (and Auth type) only.
- A connector with no inbound triggers: no step 3, no webhook text anywhere.
- Very long PEM keys: the text area grows to 8 rows, then scrolls inside itself.
- Double submit: the button is disabled while saving; Gaia's unique name check catches a second tab.

## New components for approval
Design-system §13 R1 and §17: each is new and needs the reviewer's approval before its issue is built.

| # | What | Kind | Used by |
|---|---|---|---|
| 1 | **Connector card** (`Integration::ConnectorCard`): icon, name, version, capability tags, auth types; the whole card is a button with a focus ring, selected state with the accent border | **NEW** component (no card-as-choice component exists) | New connection step 1 |
| 2 | **Connection health badge** (`Integration::HealthBadge`): an `AppUi::Tag` whose variant and label come from `status` — Active (success), Needs attention (warning), Paused (default), Disabled (danger) — with a small "circuit open" dot (danger) when `circuitState` is `open`; tooltip "Disabled by the system after repeated failures" when `disabledReason` is `circuit` | **NEW** component (a mapping over the documented `AppUi::Tag`) | connections table, connection page head and Health box |
| 3 | **Delivery log table** | **NEW**, specified on the [connection page](integration-connection.md#deliveries) | connection page |
| 4 | Copy button for a value (ghost icon-only + toast) | the same composition as #1 in [Workflow run](workflow-run.md#new-components-for-approval), not a second component. `app/utils/icon-set.js` has no `copy` icon, only `files-o`, so both specs should use `files-o` (Workflow run names `copy`; fix it with that spec) | webhook URL |
| 5 | A multi-step modal (step line in the title, Back in the footer) | new use of the documented `AppUi::Modal` | New connection |

## Change from today
- New tab and screen; nothing is removed. `workspace.md` lists the tab.

## New (needs its own issue)
- The tab, its route and the connections table: aprom-5894.
- The New connection modal (catalog, form, webhook URL once): no issue yet.
- **Gaia: a read API for the connector catalog** (proposed `GET /api/v1/connector`, standard read over `ConnectorRegistry`: key, name, version, auth types, config fields with `type`/`required`/`secret`, required scopes, operation and trigger names, and the webhook setup steps) — no A Gaia issue yet. Until it exists, the create flow cannot be built; the table falls back to `connectorKey`.
- Live health on the table from `integration.connection.health` (Hermes): Gaia doesn't publish it yet.
- Connector icons: not in the connector description today.
