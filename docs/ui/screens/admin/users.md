# Users

> **Phase 4 spec, in force.** Canvas artboard `Users`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.settings.users` (`/app/settings/users`), from `app/router.js`. The standalone `app.user.management` (`/app/user/management`) renders the same template and stays. |
| Today | `app/templates/app/user/management.hbs` (route `routes/app/settings/users.js` extends `routes/app/user/management.js`; controller sets `embedded = true`), row status `UserManagement::AccountStatus`, settings shell `app/templates/app/settings.hbs` |
| Page pattern | list (inside the Settings shell) |
| Change | restyle |

| Desktop | Phone |
|---|---|
| ![Desktop](img/users-desktop.png) | ![Phone](img/users-phone.png) |

## Purpose
Admins find people and agents, switch accounts on or off, delete accounts and start creating a user.

## Regions
1. **Page title** "Settings" and, at ≤860px, the settings tab strip ([Tabs and breadcrumb](../../components/tabs-and-breadcrumb.md) → `AppUi::Tabs`). The breadcrumb in the [Header](../../components/header.md) reads Settings / Users.
2. **Settings sub-navigation** (left column, 220px): groups Access (Users, Roles), Projects (Issue types, Issue statuses), System (Email, Services). Built from the `settingsItems` metadata in `utils/metadata/metadata.js`, filtered by ACL, as today. See the note under *New*: no component doc covers this nav.
3. **Users box** ([Box](../../components/box.md) → `AppUi::Box`, primary variant, no padding):
   - header: title "Users", count, **Create user** primary button ([Button](../../components/button.md)) linking to `app.user.create` (needs `user.create`);
   - top: [List toolbar](../../components/list-toolbar-and-pager.md) → `AppUi::ListToolbar` with a search field ([Date, checkbox, switch, upload, search](../../components/date-checkbox-switch-upload-search.md) → `FormFields::FieldSearch`, "Search by name or email"), a segmented control All · People · Agents ([Button group and segmented control](../../components/button-group-and-segmented-control.md) → `.seg`) and a bulk Delete button (danger, disabled until rows are selected);
   - body: [Data table](../../components/data-table.md) → `AppUi::DataTable`, selectable, columns Name (main, sortable: [Avatar and user chip](../../components/avatar-and-user-chip.md) → `AppUi::UserChip`, plus an "Agent" label from [Status, tags, labels](../../components/status-tags-labels-and-priority.md) when `user.type` is agent), Email, Date joined, Last activity, Active (`FormFields::FieldSwitch`, size sm, or a `StatusLabel` "Invited" when `accountStatus` is `invited`); a row "more" menu ([Dropdown](../../components/dropdown.md) → `AppUi::Dropdown`) holding Delete;
   - footer: `AppUi::Pager`.

## Data
- `store.query('user', { query, sort, order, page, limit: 20 })`, as `routes/app/user/management.js` does today. Keep page size 20 (the canvas pager shows 25; that is sample data).
- Search keeps calling the controller's `searchUserByName`; the search string, sort and page go in the URL through `UrlState`.
- People/Agents filter: adds `User.type` to the query (`human` or `agent`, the values of the `user` model's `type` attribute).
- No live updates today; none added.

## Interactions
- Click a name: `app.user.page` (`/app/user/:user_id`).
- Active switch: calls `changeUserStatus` and saves at once, as `UserManagement::AccountStatus` does. A failed save puts the switch back and shows a [Toast](../../components/toast.md).
- Row menu > Delete, or bulk Delete: [Confirm dialog](../../components/confirm-dialog.md) (`AppUi::Modal @tone=danger`) naming the user(s), then `deleteModel`.
- Header sort on Name (and the other sortable columns, as today: email, account status, last activity, date joined).
- Every control keeps its `@aclContext` (`user.read`, `user.update`, `user.delete`, `user.email.read`).

## States
- Loaded: as above.
- Loading: `AppUi::Skeleton::UserManagement` (exists in `components/app-ui/skeleton/user-management.hbs`), table rows only; the box header stays.
- Empty search: [Empty state](../../components/empty-error-and-loading.md) "No users match." with a **Clear search** button.
- Error: `AppUi::EmptyState` with a Retry button that re-runs the query.
- Email hidden when the viewer lacks `user.email.read`: the cell is blank, not "—".

## Phone and tablet
- ≤860px: the sub-navigation hides and the tab strip (region 1) takes its place; it scrolls sideways.
- ≤600px: the table stacks into cards (name and row menu on line 1, last activity and Active switch on line 2); Email and Date joined hide. The segmented control and Delete wrap under the search field. The checkbox, switch and menu keep 44px tap targets.

## Edge cases
- Long names and emails wrap anywhere inside their cell; they never widen the table.
- 12,000+ users: the count shows with a thousands separator; paging stays server-side.
- The signed-in user's own row: the Active switch and Delete stay disabled (an admin can't lock themselves out). Today this isn't enforced in the UI; Gaia owns the rule, the UI only disables.

## Change from today
- AdminLTE list header (search + create button) and the duplicated top/bottom list controls become one toolbar plus a footer pager.
- The "Account status" text column is folded into the Active column: a switch for active/inactive, a label for invited. The `disabled` status needs a label too ("Disabled"), which the canvas doesn't show.
- **Gap:** today the user's title shows under the name in the Name cell; the canvas drops it. Keep it as the chip's second line.
- **Gap:** today's bulk status switch (`changeMultipleUserStatus`) is missing from the canvas toolbar. Keep it next to bulk Delete.
- Per-row delete button moves into the row menu.

## Built (aprom-5163)
- `management.hbs` now uses `AppUi::PageHead` (standalone route only), `AppUi::Box`, `AppUi::ListToolbar`, `AppUi::DataTable` and `AppUi::Pager`; selection is one shared `Selection` on the controller. Row status: `UserManagement::AccountStatus` for active/inactive, an `AppUi::Tag` for invited/disabled; Delete moved into the row menu.
- Kept gaps: the title under the name (DataTable `subKey`), the bulk status switch next to bulk Delete (shown with a selection), and the signed-in user's row is unchanged.
- Not built (still New): the People/Agents filter, disabling your own row, the settings sub-navigation component.
- Classes whose last use this removed: `user-management-search`, `user-management-create`, `user-profile` (users table cell) and the `.user-management .search` rule.

## New (needs its own issue)
- People / Agents filter (UI only; `user.type` already exists).
- Disabling Active and Delete on your own row.
- A settings sub-navigation component (today it is markup in `app/templates/app/settings.hbs`); no component doc in the library covers it.
