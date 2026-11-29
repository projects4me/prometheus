# New project

> **Proposed (Phase 4), not yet in force.** Canvas artboard `ProjectCreate`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.projects.create` (`/app/project/create`) and `app.projects.edit` (`/app/project/edit/:shortcode`): from `app/router.js` |
| Today | `app/templates/app/projects/create.hbs`, shared by edit (`routes/app/projects/edit.js` sets `templateName = 'app/projects/create'`); loading `create-loading.hbs` / `edit-loading.hbs` |
| Page pattern | form |
| Change | restyle · layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/project-create-desktop.png) | ![Phone](img/project-create-phone.png) |

## Purpose
Create a project, or edit one: name, dates, status, manager, description, vision, scope and issue types.

## Regions
1. **Page head**: "New project" (edit: "Edit \<name\>"). On phones there is a back button to `app.projects`.
2. **Error summary** ([Callout](../../components/callout-and-alert.md), danger): "N fields need attention before
   you can save." It shows only after a failed save; each field name links to its field.
3. **Main column** (two-thirds): the **Project** box ([Box](../../components/box.md), primary) with a two-column
   form:
   - Name ([Text field](../../components/text-field.md) → `FormFields::FieldText`, required, full width). It has
     a character counter when the validation rule has a max length.
   - Start date and End date ([Date, checkbox, switch, upload, search](../../components/date-checkbox-switch-upload-search.md)
     → `FormFields::FieldDate`).
   - Status ([Select and relate fields](../../components/select-and-relate-fields.md) → `FormFields::FieldRelate`,
     with today's status info icon).
   - Description ([Rich text editor](../../components/rich-text-editor.md) → `AppUi::Editor`, full width).
   - Vision and Scope, full width ([Text area](../../components/text-area.md) → `FormFields::FieldTextArea`,
     as today; see Change).
4. **Side column** (one-third):
   - **Project manager** (warning): `FormFields::FieldRelate` of users, showing a
     [User chip](../../components/avatar-and-user-chip.md), clearable.
   - **Issue types** (info): one `FormFields::FieldCheckbox` per issue type (with today's info icon), or
     `FormFields::FieldRelateMulti` when there are more than 8 types.
5. **Actions**, below the columns and left-aligned: Cancel (to `app.projects`, or the project overview on edit)
   and the primary "Create project" / "Save changes".

## Data
- Create: `store.createRecord('project')` in `routes/app/projects/create.js`. Edit: the project by short code in
  `routes/app/projects/edit.js`. Both are as today.
- Options: users for the manager and the issue types (`issuetype`), loaded by the routes as today. Statuses come
  from `views.app.project.lists.status.*`.
- Save: `model.save()` through today's `validateField` / `validate` rules (`data-field` names `project.*` stay).
  Issue types are saved as today's `issuetypes` relation.

## Interactions
- Fields validate on blur and again on save (today's rules). The end date must be after the start date (today's
  `endDateInfo` rule).
- Save:
  - The button shows busy and the form is read-only while saving.
  - On success, go to the project overview (`app.project` with the new short code) and show a success
    [Toast](../../components/toast.md).
  - On a server error, show a danger toast and keep the form as typed.
- Cancel with unsaved changes asks to discard (today's `services/navigation-guard.js`).
- Enter in a text field does not submit, because the editor needs Enter.

## States
- **Create**: empty fields, today's defaults (status, current user as manager when allowed).
- **Edit**: loaded values. While loading, `AppUi::Skeleton::Form`.
- **Validation error**: field messages under each field plus the summary callout.
- **Saving**: busy primary button.
- **Load error (edit)**: "Couldn't load the project" with Retry in place of the form.

## Phone and tablet
- **≤ 1180px**: the side column drops under the main column.
- **≤ 860px**: the form is one column. Actions become a fixed bottom bar, with both buttons sharing the width.
  Fields and buttons are 44px tall.

## Edge cases
- **Long names**: the field scrolls its text; elsewhere the name wraps.
- **Many issue types**: switch to `FieldRelateMulti` above 8.
- **No users to pick** (no `user.read`): the manager field is read-only, showing the current value.
- **Edit without `project.update`**: access denied, as today's ACL.
- **Dates**: an end date with no start date is allowed. An end date before the start date blocks save.

## Change from today
- The form moves from the single `col-md-8` box plus side boxes to the same two-column grid with titled boxes.
  The field order changes to Name, Dates, Status, Description, Vision, Scope.
- Issue types change from a multi-select to checkboxes when there are 8 or fewer.
- The canvas draws Vision and Scope as rich-text editors. Today they are plain text areas, stored as plain text.
  Keep `FieldTextArea` unless Gaia confirms these fields can store HTML (see New).
- **Gap**: the canvas has no **Description** field (`project.description`, an `AppUi::Editor` today). It stays,
  in the main box above Vision.

## New (needs its own issue)
- **Rich text for Vision and Scope**: optional. It is a content-format change (Gaia stores and renders HTML for
  these fields). Not done in the restyle.
