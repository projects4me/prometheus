# Roles

> **Phase 4 spec, in force.** Canvas artboard `Roles`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.role` (`/app/role`) and `app.role.page` (`/app/role/:role_id`), from `app/router.js`. The Settings nav links Roles to `app.role` (`settingsItems.access.Roles` in `utils/metadata/metadata.js`). |
| Today | `app/templates/app/role.hbs` (role browser: `QuickList` + `EzSearchCompact`, New role modal), `app/templates/app/role/index.hbs`, `app/templates/app/role/page.hbs` (record box, members box, permissions box), `Role::Permissions`, `Role::PermissionOptions`, helper `get-permission-options` |
| Page pattern | detail with a role picker (inside the Settings shell on the canvas) |
| Change | layout change, plus a permission-model change that needs a decision (see *Permission grid*) |

| Desktop | Phone |
|---|---|
| ![Desktop](img/roles-desktop.png) | ![Phone](img/roles-phone.png) |

## Purpose
Admins pick a role, set what it may read, create, edit and delete per module and per field, and manage who has the role.

## Regions
1. **Settings shell**: title and sub-navigation with Roles active (see [Users](users.md)). Breadcrumb Settings / Roles.
2. **Role picker row**: a Role select ([Select and relate fields](../../components/select-and-relate-fields.md) → `FormFields::FieldRelate`, searchable, 340px) whose options read "name · N members"; on the right **New role** (primary, [Button](../../components/button.md)).
3. **Role heading row**: role name as `h2`, **Rename** (sm) and **Delete role** (danger, sm).
4. **Permissions box** ([Box](../../components/box.md) → `AppUi::Box`, primary, no padding):
   - header tools: segmented control Modules · Fields ([Button group and segmented control](../../components/button-group-and-segmented-control.md) → `.seg`);
   - tabs tools (`AppUi::Tabs` `:tools`, needs `role.update`): **Allow all** (icon check-circle) and **Deny all** (icon ban), sm buttons that act on the open tab only. Actions: Allow all sets every non-System action to its widest option (Allow, or All for scoped resources), Deny all sets None. Fields: Read & write / None. Allow all skips the System scope section; Deny all includes it (Gaia's lockout guard reports refusals on save). Only values that change turn dirty, so the unsaved count stays true and Discard undoes a bulk set;
   - body: [Data table](../../components/data-table.md) → `AppUi::DataTable` with `stack=false` (it never collapses to cards), columns Module, Read, Create, Edit, Delete; each cell is a select (`FormFields::FieldRelate`, `relate-simple`, min 110px); field rows are indented under their module ("Issue › estimate (field)") with "—" where an action doesn't apply;
   - footer: a legend of the levels, **Discard** and **Save permissions** (primary).
5. **Members box** (warning variant, no padding): title, count, [Dotted add button](../../components/dotted-add-button.md) "Add members"; rows of `AppUi::UserChip` ([Avatar and user chip](../../components/avatar-and-user-chip.md)) with a remove (×) button.
6. **Overlays**: *New role* ([Modal](../../components/modal.md), sm: Name required, Description `FormFields::FieldTextArea`, "Copy permissions from" `FieldRelate` clearable) and *Delete the role?* ([Confirm dialog](../../components/confirm-dialog.md): "N members lose these permissions. Move them to another role first.").

## Permission grid: what the canvas changes (decision needed)
Today's control is **not** an on/off switch. Since aprom-4433 every permission is a `FormFields::FieldRelate` select (`Role::PermissionOptions`), and the choices come from Gaia's `aclSettings`:

| | Today | Canvas |
|---|---|---|
| Module actions | One select per action: Get, Create, Update, Delete (`MODULE_ACTIONS` in `components/role/permissions.js`) | Same four, renamed Read, Create, Edit, Delete |
| Values, most resources | Allow / None (`apiOptions`: `1` / `0`) | All / Project / Own / None |
| Values, scoped resources (e.g. `project.get`, listed in `aclSettings.scopedResources`) | All / Members / None (`scopedApiOptions`: `1` / `2` / `0`) | All / Project / Own / None |
| Field permissions | Separate Fields tab; one select per field: None / Read only / Write + Read (`none` / `read` / `write`; Gaia expands to get/create/update) | Fields rows in the same grid, with Read / Create / Edit selects and the same four levels |
| Grouping | Rows grouped in sections by scope: System, User, Project (`PERMISSION_SCOPES`), with a hint on System | One flat list of modules |
| Saving | Save button; per-row spinner / check / cross while each permission saves, one request each | Discard + Save permissions in the footer; no per-row status |

**Built (aprom-5590):** the footer shows an unsaved-changes count on the left ("64 unsaved changes"), **Discard** (rolls the changed permissions back) and **Save permissions**; both buttons are disabled with no changes. Save sends the changed permissions through the bulk service (`bulk.save`: POST for a permission without a stored row, PATCH otherwise; one-by-one when `bulk.create` is missing) and the button reads "Saving 50 of 120" while it runs. There is no per-row status and nothing scrolls or switches tab. A refused permission keeps its value and shows Gaia's message in its control's message line (`@message` + `@validated` on `FormFields::FieldRelate`); one toast reports success or "N of M changes not saved", and the footer shows the same count in danger colour.

So the canvas changes three things:
1. **Two new levels.** "Own" (only records the user created or is assigned) and a per-action "Project" level do not exist in Gaia's ACL today. Today the only scoped value is "Members", and only on the resources Gaia lists as scoped. This is a Gaia contract change (`aclSettings`, permission values, enforcement in every module), not a UI restyle.
2. **Fields merged into the module grid**, with Create/Edit split. Today a field has one three-way mode; the canvas implies separate read/create/edit levels per field.
3. **Scope sections dropped.**

**Recommended for Phase 4 (restyle only):** keep today's values. Render the grid as the canvas lays it out (module rows, one select per action, Read/Create/Edit/Delete headings), but fill each select from `get-permission-options` as today (Allow/None, or All/Members/None for scoped resources). Keep Modules · Fields as a segmented switch between today's two lists (the Fields view keeps None / Read only / Write + Read). Keep the System / User / Project section headings as group rows in the table. Keep the per-row save status icons next to the row. The four-level model goes to its own Gaia + Prometheus issues if the team wants it. The reviewer decides.

## Data
- Role list: `store.query('role', …)` through `controller.roleList` (`routes/app/role.js`), today paged, sorted and searchable.
- Selected role: `store.findRecord('role', id)`, `store.query('permission', { roleId })`, `store.query('userrole', { query: '(Userrole.roleId : <id>)', rels: 'user', limit: -1 })` (`routes/app/role/page.js`). The members box should page (it shows a preview today plus a "View all members" modal); use a limit and load more rather than `limit: -1` for large roles.
- Saving permissions: `savePermissions` in `controllers/app/role.js`, as today.
- No live updates.

## Interactions
- Choosing a role in the picker transitions to `app.role.page` with its id (the URL keeps the role, so it can be shared and reloaded).
- New role: modal; Create transitions to the new role. "Copy permissions from" is new (see below).
- Rename: inline edit of the name (`AppUi::InlineEditable`, as today's record box), saved on Enter.
- Delete role: confirm dialog; on success go to `app.role`. Today Gaia's error comes back if members remain; show it in the dialog.
- Changing a select marks the grid dirty; Discard reloads the role's permissions; Save permissions saves the changed ones. Leaving the page with unsaved changes asks first.
- Add members: modal with `FormFields::FieldRelateMulti` (`relate-user`), as today. Remove (×): removes the `userrole` at once.
- ACLs stay: `role.create`, `role.update`, `role.delete`, `userrole.create`, `userrole.delete`.

## States
- No role selected (`app.role`): picker plus an empty state "Pick a role to see its permissions." (today: `role/index.hbs` "no match" box).
- Loading: `AppUi::Skeleton::RoleDetail` (exists) under the picker.
- Empty permissions: `AppUi::EmptyState` "No permissions to set." (today's `noActions` / `noFields` texts).
- Error: per box, empty state with Retry.
- Saving: Save permissions busy; failed rows show the cross icon and a toast.

## Phone and tablet
- ≤1180px the grid takes the full width; ≤860px the sub-nav becomes tabs.
- ≤600px: the permissions table keeps its columns and scrolls sideways inside the box (`stack=false`); the Module column stays fixed on the left. The canvas phone shows module names breaking mid-word ("Issue s"): set the Module column to a min width (about 110px) and wrap only on spaces. Footer buttons wrap under the legend. Picker, New role, Rename and Delete go full width.

## Edge cases
- Long role names or descriptions in the picker and heading wrap; the picker option truncates with the full text in a tooltip.
- Many modules (20+): the table header stays sticky inside the box.
- A role with thousands of members: count with separators, members box pages.
- System roles that Gaia won't let you delete: Delete role disabled with a tooltip.

## Change from today
- **Gap:** the role browser (`QuickList` with search, saved searches, sort, group, paging, and per-role access-coverage %, description, member avatars and modified date) is replaced by a single select. Decide: keep the browser as a left `QuickList` column (or a [Split view](../../components/split-view.md)) inside the settings content, or accept the select and move search into it.
- **Gap:** the record box (initials, description inline edit, created/modified audit line, access granted/denied %, member count, "allowed of total actions") is not on the canvas. Keep the description editor at least.
- **Gap:** the "View all members" modal with member search is not on the canvas. Keep it as the members box footer link.
- Delete moves from the record box header to the heading row; New role moves from the browser header to the picker row.
- Permission controls: see *Permission grid* above.

## New (needs its own issue)
- "Copy permissions from" when creating a role: not in the app today (the modal has Name and Description only).
- "Own" and per-action "Project" permission levels, and field-level Read/Create/Edit split: Gaia ACL contract change, not in the app today.
- Discard (reload the saved permissions) and an unsaved-changes guard.

## Built in aprom-5165 (split view, restyle only)
- `app/templates/app/role.hbs` is a page head over `AppUi::SplitView`: the list pane holds the `QuickList` role browser (search, saved searches, sort, group, coverage %, paging) with **New role** in the pane tools; the detail pane holds the outlet. `role/index.hbs` is an `AppUi::EmptyState`.
- `role/page.hbs` has three `AppUi::Box` sections (record, members, permissions) on tokens. Members are `AppUi::UserChip` rows with a ghost remove button; "View all members" is a ghost button in the box. The controller no longer uses jQuery.
- Kept as gaps: the role browser, the record box (description, audit line, coverage facts), the Fields tab and the scope sections. Today's permission values are unchanged.
- Not built (own issues): the role picker select, Copy permissions from, Discard, the four-level model.
- Last uses removed by this change (legacy classes): `.col-md-3`, `.col-md-9`, `.content-header`, `.content`, `.row`, `.col-sm-4`, `.box`, `.box-primary`, `.box-warning`, `.box-info`, `.box-header`, `.box-body`, `.box-footer`, `.box-tools`, `.btn-box-tool`, `.users-list`, `.member-item`, `.label`, `.label-danger`, `.form-group`, `.input-group`, `.input-group-addon`, `.form-control`, `.text-muted`, `.text-center`, `.pull-right`, `.uppercase`, `.clearfix`. Other screens may still use some of them; whether the compat table can drop them is for aprom-5173.

