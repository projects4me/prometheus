# Create user

> **Phase 4 spec, in force.** Canvas artboard `UserCreate`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.user.create` (`/app/user/create`), from `app/router.js` |
| Today | `app/templates/app/user/create.hbs` (+ `User::Edit::ProfilePicture`, `User::Create::Timezones`, `AppUi::Language`) |
| Page pattern | form (inside the Settings shell on the canvas) |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/user-create-desktop.png) | ![Phone](img/user-create-phone.png) |

## Purpose
An admin creates an account, gives it a first project and role, and the person gets an email to set a password.

## Regions
1. **Settings shell**: title, sub-navigation with Users active (see [Users](users.md)). Breadcrumb Settings / Users / New.
2. **Error callout** (only after a failed save): [Callout and alert](../../components/callout-and-alert.md) → `.callout` danger, "N fields need attention before you can save."
3. **User box** ([Box](../../components/box.md) → `AppUi::Box`, primary), main column: Name (required, [Text field](../../components/text-field.md) → `FormFields::FieldText`), Email (required, `FieldText @mask="email"`), Date of birth ([Date, checkbox, switch, upload, search](../../components/date-checkbox-switch-upload-search.md) → `FormFields::FieldDayMonth` – it is day and month only, `DD-MM`, as today), Language ([Select and relate fields](../../components/select-and-relate-fields.md) → `FormFields::FieldRelate`, via `AppUi::Language`), Timezone (`FieldRelate` with search, full width, via `User::Create::Timezones`).
4. **Access box** (warning variant), side column 300px: Project (`FieldRelate`, search), Role (`FieldRelate`), info callout "They'll get an email to set a password." (replaces today's help-block hint).
5. **Actions** below the boxes: Cancel ([Button](../../components/button.md)), **Create user** (primary, shows busy while saving).

## Data
- `this.model` is a new `user` record, as today; `projectsList` and `rolesList` come from the existing route.
- Save runs the controller's `save "userCreate"`: the user, then a `membership` (project) and a `userrole` (role) if chosen, as today.
- Validation uses the existing `validateField "userCreate"` rules.

## Interactions
- Create user: validates; on errors shows region 2 and the field messages, focus moves to the first bad field. On success: toast and go to `app.user.page` for the new user (today's behaviour).
- Cancel: back to the users list, discarding the new record.
- Field ACLs stay: `user.email.create`, `user.dateOfBirth.create`, `membership.create` (Project), `userrole.create` (Role). A hidden field leaves no gap in the grid.

## States
- Loaded: empty form, Name focused.
- Saving: Create user busy and disabled (`@disableOnSuccess`).
- Error: callout + per-field messages ("Enter a name.", "This email already has an account." from Gaia).
- No projects or roles to pick: the field shows its placeholder and stays optional.

## Phone and tablet
- ≤1180px the two columns stay; ≤860px the Access box drops under the User box and the sub-nav becomes tabs.
- ≤600px: one column; Cancel and Create user sit in a fixed bottom action bar, full width, 44px high.

## Edge cases
- Long names and emails wrap inside the field; the input scrolls horizontally, never the page.
- Duplicate email: Gaia's error maps to the Email field, not a generic toast.
- Language is read-only today (`AppUi::Language` is rendered disabled); keep it disabled until more languages exist.

## Change from today
- Today the page has its own content header and no settings navigation. Canvas renders it inside the Settings shell (sub-nav, Users active). The route stays `app.user.create`; it is not moved under `app.settings`, so the shell must be rendered by the template or a shared layout component (decide in the issue).
- Today: User info box with the picture and Name/Email/DOB, Access box under it, then separate Language and Timezone boxes in the side column. Canvas: Language and Timezone move into the User box; Access moves to the side column.
- The email-password help text becomes an info callout in the Access box.
- **Gap:** the canvas drops the profile picture upload (`User::Edit::ProfilePicture`) from the create form. Keep it in the User box header row, or decide explicitly to set the picture only on the profile page.
- "Save" is renamed "Create user".

## Built (aprom-5163)
- `create.hbs` uses `AppUi::PageHead` (with a back link to the users list), `AppUi::Box` primary (User: picture, Name, Email, Date of birth, Language, Timezone) and warning (Access: Project, Role, info callout), and `AppUi::Button` actions. The profile picture upload stays in the User box.
- Decision: the page is not rendered inside the Settings shell; the route stays `app.user.create`. Rendering the shell needs a shared settings-frame component (see Users, *New*).
- Not built: the error callout ("N fields need attention") and the fixed phone action bar's safe-area handling; the per-field messages still show.
- Classes whose last use this removed: `email-password-hint`, `user-cv-basic-info`.

## New (needs its own issue)
None.
