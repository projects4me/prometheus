# Project settings

> **Phase 4 spec, in force.** Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.settings` (`/app/project/:shortcode/settings`, shell), `app.project.settings.index` (redirects to `.ai`), `app.project.settings.ai` (`/app/project/:shortcode/settings/ai`) |
| Built in | `app/templates/app/project/settings.hbs`, `app/templates/app/project/settings/ai.hbs` |
| Page pattern | settings (`page narrow`, 1040px: settings sub-navigation beside one form card per section) |
| Change | new screen (built from existing documented components) |

## Purpose
Configure per-project settings inside the selected project. The first section is **AI**, which creates or updates the
project's single Gaia `Projectai` row: turning AI (Clio) on or off, choosing the acting agent from the project's
workspace, and setting optional hourly rate and monthly budget limits.

## New components
**None.** Built exclusively from documented Phase 4 components:
- [Page head](../../components/page-head.md) (`AppUi::PageHead`)
- [Settings sub-navigation](../../components/settings-nav.md) (`.settings-frame`, `.settings-nav`)
- [Box](../../components/box.md) (`AppUi::Box`)
- [Date, checkbox, switch, upload, search](../../components/date-checkbox-switch-upload-search.md) (`FormFields::FieldSwitch`)
- [Select and relate fields](../../components/select-and-relate-fields.md) (`FormFields::FieldRelate`, `@relateType="relate-user"`)
- [Text field](../../components/text-field.md) (`FormFields::FieldText`)
- [Button](../../components/button.md) (`AppUi::Button`)
- [Callout and alert](../../components/callout-and-alert.md) (`AppUi::Callout`)
- [Empty, error and loading](../../components/empty-error-and-loading.md) (`AppUi::ErrorState`, `.skeleton-line` rows matching the form shape)
- [Toast](../../components/toast.md) (`AppUi::Toast` via `toasts` service)

## Regions
1. **Navigation entry**: a **Settings** item (`cogs` icon) in the sidebar's Project group (`Navigation.items`),
   gated by `projectai.read`, linking to `app.project.settings`. Breadcrumb: `Settings / AI`.
2. **Settings shell** (`app.project.settings`):
   - `AppUi::PageHead` with title "Project settings" and meta showing the project name and short code.
   - `.settings-frame` with `.settings-nav` (section group **Project**, item **AI** with `bolt` icon linking to
     `app.project.settings.ai`). At ≤860px `.settings-nav` becomes the scrolling horizontal tab strip above the
     content, matching `app.settings`.
3. **AI section** (`app.project.settings.ai`), inside `AppUi::Box @variant="primary"` titled "AI":
   - **Form error callout** (`AppUi::Callout @variant="danger"`): shown only when Gaia returns an unmapped refusal
     (e.g. 409 conflict, 403 forbidden, or an error not tied to a specific field).
   - **No-workspace callout** (`AppUi::Callout @variant="info"`): shown when the project has no workspace, explaining
     that acting agents come from the project's workspace.
   - **AI enabled** (`FormFields::FieldSwitch` with `@label` and `@info`, `data-field="projectai.enabled"`): turns
     Clio / AI assistance on or off for this project.
   - **Acting agent** (`FormFields::FieldRelate` with `@relateType="relate-user"`, `@searchEnabled={{true}}`,
     `@allowClear={{true}}`, `@showFieldInfo={{true}}`, `@info`, `@required={{enabled}}`,
     `data-field="projectai.agentId"`): picks from the project's workspace agents.
   - **Limits** (two logical pairs, two columns on desktop, one column at ≤600px; empty means no limit):
     - Pair 1 (Rate limits):
       - **User requests per hour** (`FormFields::FieldText`, `data-field="projectai.userRequestsPerHour"`, whole number ≥ 0).
       - **Project requests per hour** (`FormFields::FieldText`, `data-field="projectai.projectRequestsPerHour"`, whole number ≥ 0).
     - Pair 2 (Monthly budget limits, UTC):
       - **User monthly budget (USD)** (`FormFields::FieldText`, `data-field="projectai.userBudgetUsd"`, number ≥ 0).
       - **Project monthly budget (USD)** (`FormFields::FieldText`, `data-field="projectai.projectBudgetUsd"`, number ≥ 0).
   - **Footer actions**: **Cancel** (`@variant="default"`, resets unsaved changes) and **Save** (`@variant="primary"`,
     busy while saving; hidden or disabled when the user lacks write permission).

## Data
- Parent route `app.project` already loads the project (including `workspaceId`, `name`, `shortCode`).
- `app.project.settings.ai` loads:
  1. The project's `Projectai` row: `GET /api/v1/projectai?query=((Projectai.projectId : <id>))&rels=agent&limit=1`.
     Zero rows means AI is not configured yet (defaults: `enabled: false`, `agentId: null`, all four limits empty).
  2. The workspace's agents (when `project.workspaceId` is set):
     `GET /api/v1/agent?query=((Agent.workspaceId : <workspaceId>))&rels=user,sponsor&sort=Agent.name&order=asc&limit=200`.
     A user without `agent.read` gets an empty list gracefully without failing the page.
- Saving:
  - When no `Projectai` row exists: `POST /api/v1/projectai` (`projectai.create`).
  - When a `Projectai` row exists: `PATCH /api/v1/projectai/:id` (`projectai.update`), sending only changed attributes.
  - Turning AI off (`enabled: false`) sends only the changed attributes so it succeeds even when the previously saved
    acting agent has since gone stale (inactive, non-delegable, deleted, or moved to another workspace).

## Interactions
- **Field validation**:
  - Blank limit fields are valid (`null` = no limit).
  - Rate limits validate on blur (and on input once invalid) as non-negative whole numbers; budget limits validate as
    non-negative numbers.
  - Turning AI on requires an acting agent on submit; turning AI off never requires changing or clearing a stale
    acting agent.
  - On submit with invalid fields, nothing is sent, inline field messages show in each field's reserved message line,
    and focus moves to the first invalid field.
- **Server refusals**:
  - Gaia 422 refusals for the agent (not live, not delegable, not in the project's workspace, required when enabled)
    map to the Acting agent field's message line.
  - Gaia 422 refusals naming any limit field map to that limit field's message line.
  - Any other error (403, 409, 500, unmapped 422) shows in the danger callout above the form and in an error toast.
  - Failed saves roll back record attributes (or unload an unsaved new record) while keeping the user's draft intact.
- **Dirty guard**: `isDirty` tracks unsaved draft changes and blocks navigation through `navigationGuard`.
- **Cancel**: restores the draft from the last loaded/saved `Projectai` row and clears errors.
- **ACL**:
  - Routes `app.project.settings`, `app.project.settings.index`, `app.project.settings.ai` map to `projectai.read`
    (`projectai.get`) in `services/acl.js`.
  - Editing requires `projectai.create` when no row exists yet, or `projectai.update` when a row exists. Users with
    read-only access see the current values disabled/read-only without Save/Cancel actions.
  - Field-level ACL checks `projectai.<field>` for `create`/`update` when editing.

## States
- **Loaded (configured)**: shows saved switch, acting agent (including a stale saved agent not in the current workspace
  list), and saved limits (empty where `null`).
- **Loaded (not yet configured)**: switch off, no acting agent selected, empty limits; saving creates the row.
- **Loading**: `.skeleton-line` rows inside the AI box matching the form shape (`aria-busy="true"`).
- **Load error**: `AppUi::ErrorState` with a **Retry** action inside the AI box.
- **Read-only**: controls disabled/read-only, no Save/Cancel buttons.
- **Saving**: Save button busy/disabled, duplicate submits dropped.

## Phone and tablet
- **≤860px**: `.settings-frame` stacks to one column and `.settings-nav` becomes a horizontal scrolling tab strip;
  tap targets reach 44px.
- **≤600px**: limit field pairs stack to one column; footer buttons span cleanly without horizontal overflow.

## Edge cases
- **Stale acting agent**: a saved `agentId` whose agent is no longer in the workspace's active agent list stays
  selected in the picker (labelled from the included `agent` relationship or a fallback label) so turning AI off does
  not wipe or block the save.
- **Zero limits**: `0` is a valid limit (refuses all requests in Gaia D-011) and renders as `"0"`, distinct from
  empty (`null`, no limit).
- **Project without a workspace**: shows the info callout; saving with AI off still works; attempting to turn AI on
  is refused cleanly.
- **Long agent names or error messages**: wrap anywhere without widening the card.
- **Switching projects**: changing project via the project switcher reloads the new project's `Projectai` row and
  workspace agents, discarding any stale in-flight request.

## Change from today
- **New screen** (aprom-5763): replaces manual `POST /api/v1/projectai` API calls with a Project Settings > AI page.
