# Settings

> **Phase 4 spec, in force.** Canvas artboard `Settings`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.settings` shell (`/app/settings`) with `app.settings.issue-types`, `app.settings.issue-statuses`, `app.settings.email`, `app.settings.services`, from `app/router.js` |
| Today | `app/templates/app/settings.hbs` (shell + nav from `settingsItems` metadata, `routes/app/settings.js`), `app/templates/app/settings/issue-types.hbs`, `issue-statuses.hbs`, `email.hbs`, `services.hbs` |
| Page pattern | list (four sub-pages inside the Settings shell) |
| Change | restyle |

| Desktop | Phone |
|---|---|
| ![Desktop](img/settings-desktop.png) | ![Phone](img/settings-phone.png) |

## Purpose
Admins maintain the system lists (issue types and statuses), the outgoing email server, and the service clients, device requests and enrollment tokens that machines use to sign in.

## Regions
1. **Settings shell**: title "Settings", sub-navigation (Access: Users, Roles · Projects: Issue types, Issue statuses · System: Email, Services), built from `settingsItems` and filtered by each item's `aclContext`, as today. Breadcrumb Settings / <page>.
2. **Page tabs**: the canvas also shows a [Tabs](../../components/tabs-and-breadcrumb.md) strip (Issue types · Issue statuses · Email · Services) above the content. It duplicates the sub-navigation. **Decision:** keep one navigation. Recommended: the sub-nav on desktop and the tab strip only at ≤860px (as the canvas shell already does), and drop the extra in-page tab card. Each entry is a route, not an in-page tab.
3. **Issue types** (`app.settings.issue-types`), [Box](../../components/box.md) primary, no padding: header button **Add type**; [Data table](../../components/data-table.md) → `AppUi::DataTable` with Label, Value (code), Description, Used by (`projectCount`), and a row "more" [Dropdown](../../components/dropdown.md) (Edit, Delete). Keep today's info callout (`views.app.settings.issueTypes.info`) at the top of the box ([Callout](../../components/callout-and-alert.md)).
4. **Issue statuses** (`app.settings.issue-statuses`), box primary: header button **Add status**; table with Status (`AppUi::StatusLabel` in the status colour), Done?, Issues (`issueCount`), Order. Row actions Edit and Delete (Delete disabled with a tooltip while issues use the status, as today).
5. **Email** (`app.settings.email`), box info: form of [Text fields](../../components/text-field.md) Host, Port, Username, Password (type password), From email, From name and Encryption (`FormFields::FieldRelate`, no search); footer **Send test email** (left) and **Save** (right). Keep **Cancel** and the "password saved" note (`passwordIsSet`).
6. **Services** (`app.settings.services`), three boxes:
   - **Service clients** (warning): table Name, Kind, Last used, plus Status and an Enable/Disable action (see gaps);
   - **Pending device requests**: one row per request with the user code (code), name/kind and time left, **Deny** and **Approve** (primary); empty state "No pending requests.";
   - **Tokens**: rows with name, kind, state (Active / Used / Expired) and **Revoke** (danger); header **New token**.
7. **Overlays**: *Add issue type* / edit ([Modal](../../components/modal.md) sm), *Add issue status* / edit (sm), *Send test email*, *Approve/Deny request* confirm, *Token created* (shows the token once, Copy), *Enable/Disable client* confirm.

## Data
- Issue types: `issuetype` records with `translations` and `projectCount`, as the existing controller loads them.
- Issue statuses: `issuestatus` with `done`, `color`, `textColor`, `sortOrder`, `issueCount`.
- Email: the `setting` record(s) the existing route loads into `this.draft`.
- Services: `serviceclient`, `serviceenrollment` (pending, with `userCode` and expiry), `serviceenrollmenttoken`.
- No live updates today. Pending device requests age by the minute; keep today's computed "minutes left".

## Interactions
- Add/edit type: modal with one Label field per locale (required for the default locale), Value (editable only while new, lower case, no spaces; read-only afterwards with an info icon), Description. Save closes and refreshes the row.
- Add/edit status: modal with Labels per locale, Value, Colour (`type=color`), Text colour, live preview label, "Counts as done" checkbox (today a checkbox; the canvas shows a switch, use `FormFields::FieldSwitch`).
- Reorder statuses: today drag rows (`sortable-rows` modifier, handle). The canvas shows Move up / Move down buttons. Keep drag and add the buttons as the keyboard and touch path; both call `moveStatus`.
- Done? column on the list: the canvas shows an inline switch. Today it is read-only (Yes/No) and set in the modal. Keep it read-only in the list unless the reviewer wants inline toggling (it saves the status at once).
- Email Save validates host, port, from email (existing `emailForm` rules). Send test email opens the recipient modal and shows the result callout.
- Approve/Deny: confirm modal showing the user code large, then saves the decision.
- New token: today an inline form (Name, Kind, Create) above the tokens table; the canvas shows a header button. Use a small modal with the same two fields. The created token shows once in a modal with Copy and a warning.
- ACLs as today: `setting.read`/`setting.update`, `serviceclient.read`/`update`, `serviceenrollment.read`/`update`, `serviceenrollmenttoken.read`/`create`/`delete`.

## States
- Loading: the shell shows `app/templates/app/settings-loading.hbs` today; Phase 4 uses table skeleton rows inside each box.
- Empty: each list keeps its empty text (`…empty` keys) through `AppUi::EmptyState` small.
- Error: per box, empty state with Retry.
- No access to a sub-page: its nav item is hidden (metadata filter); a direct URL goes to `app.access-denied` (route guard in `routes/app/settings.js`).

## Phone and tablet
- ≤860px: sub-nav becomes the tab strip; boxes full width.
- ≤600px: tables stack into cards; Value, Description and Used by hide on types; Order buttons stay visible with 44px targets. Email form is one column; Save and Send test go full width in the footer.

## Edge cases
- Long labels, descriptions and URLs wrap anywhere inside the cell.
- System types/statuses (`system` flag): Value is read-only; Delete stays disabled.
- Password field never shows the stored value; blank means "keep".
- Expired device requests show an "Expired" label and no buttons, as today.

## Change from today
- Tables move into the new `AppUi::DataTable` look; per-row pencil/trash icon buttons move into a row menu.
- **Gap:** the issue types info callout and the statuses info note in the header are not on the canvas. Keep them.
- **Gap:** the statuses Value column (the status `name` in code style) and colour editing (picker, text colour, preview) are not on the canvas list or modal. Keep them; the canvas modal has only Name and "Counts as done".
- **Gap:** the types and statuses modals today have one label field per locale; the canvas shows one Label. Keep the per-locale fields.
- **Gap:** the service clients Status column and Enable/Disable buttons are not on the canvas. Keep them.
- **Gap:** pending requests' Kind column and time left, and tokens' Kind and state labels, are not on the canvas. Keep them.
- **Gap:** email Cancel is not on the canvas. Keep it next to Save.
- The canvas "Issue types" table has a Status column ("Active"): the `issuetype` model has no status. Leave it out (see New).

## New (needs its own issue)
- **New service client** modal (Name, Kind, secret shown once): not in the app today. Service clients are created through device enrollment (pending requests + tokens).
- A Created column for service clients: the `serviceclient` model has no created date in Prometheus today.
- An active/inactive status for issue types.
- Move up / Move down buttons for status order (keyboard path for drag).

## Built (aprom-5162)
- The shell is `AppUi::PageHead` plus the one sub-navigation ([settings-nav](../../components/settings-nav.md)); the in-page tab card is dropped. `app.settings` is in `NARROW_ROUTES`.
- Issue types, statuses and service clients use `AppUi::DataTable` inside `AppUi::Box`; Edit and Delete are in the row menu (types, statuses), Enable/Disable are row buttons (clients). Pending requests and tokens are row lists, not tables.
- Email is a `Box` (info) with Send test email, Cancel and Save in the footer.
- Modals keep their per-locale fields, colour editing and Counts-as-done checkbox (`FieldSwitch` and the inline switch are not built).
- Not built, as the spec leaves them to later issues: Move up / Move down buttons, the New token modal (the inline form stays), a Retry state per box.
- Classes whose last template use this removed: `callout-success`, `text-green`, `lead`. `compat-classes.mjs` and `legacy/` are untouched.

## Limits: Server capacity (aprom-5864)
- A `Settings::CapacityBaseline` box (`AppUi::Box` info) sits above the limit boxes on the Limits page. It shows the latest finished calibration: when it was measured, the database writes per hour, and per lane the workers, job overhead (median / 95th percentile) and worker-seconds per hour. With no calibration it shows an `AppUi::EmptyState`.
- **Run calibration** creates a `capacitycalibration` and polls it (2 s, gives up after 2 min or 3 failed reads) until it is done, skipped (callout: the core is under pressure) or failed. A skipped or failed newest calibration keeps the last finished baseline above its callout.
- The whole box is hidden without `capacitycalibration.read`; the button needs `capacitycalibration.create`.
