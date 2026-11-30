# Edit issue

> **Phase 4 spec, in force.** Canvas artboard `IssueEdit`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.issue.edit` (`/app/project/:shortcode/issue/edit/:issue_number`), from `app/router.js` |
| Today | `app/templates/app/project/issue/create.hbs` (the edit route sets `templateName = 'app/project/issue/create'`; the controller `app/controllers/app/project/issue/edit.js` sets `layoutName = 'edit'`) |
| Page pattern | form |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/issue-edit-desktop.png) | ![Phone](img/issue-edit-phone.png) |

## Purpose
Change any field of an existing issue, including type and parent, which the quick view does not edit.

## Regions
The same form as [New issue](issue-create.md), with these differences:

1. **Page head.** Back link to the issue's page; title "Edit #<number>". Breadcrumb: Issues / #N / Edit. The canvas
   shows a "How validation works" button linking to the form-states artboard: that is a canvas aid, not product UI.
2. **Error summary**, as on New issue.
3. **Issue box:** every field is filled from the issue. Status shows the current status label. Milestone shows the
   current milestone (clearable).
4. **People box:** Assigned to and Owned by filled.
5. **Parent box:** the current parent ("#4700 Editor consolidation" style), clearable; today's
   `setParentIssueAsSelected` pre-selects it.
6. **Actions:** Cancel (back to the issue page) and Save changes (primary). No "Create and add another".

Components are the same as on [New issue](issue-create.md): `FormFields::FieldText`, `FormFields::FieldRelate`,
`FormFields::FieldRelateMulti`, `FormFields::FieldDate`, `AppUi::Editor`, `AppUi::Box`, `AppUi::Button`.

## Data
- The route loads the issue by number with belongsTo rels only (`issuetype, issuemilestone, assignedTo, ownedBy,
  parentissue`) and its tags; no hasMany through `rels`.
- Save: `issue.save()` through `save('issueCreate')` as today; tags diffed and saved after the issue.
- Live updates: none on this page today. See Edge cases for conflicts.

## Interactions
- Validation as in [form states](issue-form-states.md).
- **Save changes:** saves, toast "Issue #N saved." with View, then back to the issue page.
- **Cancel:** back to the issue page; asks to discard if anything changed (the controller's dirty check for the
  `edit` layout).
- Changing the type or status keeps every other value.

## States
- **Loaded:** form filled.
- **Loading:** the Issue box shows `AppUi::Skeleton::Form` (six rows) at its final size; side boxes wait.
- **Saving:** Save changes shows a spinner and "Saving…"; every control is disabled.
- **Errors:** field and server errors as in [form states](issue-form-states.md); the canvas Error variant shows the
  summary "2 fields need attention before you can save.", "Enter a subject." under Subject and "This milestone ended
  on 30 Nov." under Milestone.
- **Not found / deleted:** "This issue doesn't exist or was deleted." with a link to the issue list.
- **No permission** (`issue.update` denied): the form is not shown; link back to the issue page.

## Phone and tablet
- As [New issue](issue-create.md): one column under 860px; one-column grid, 44px inputs and a fixed bottom bar with
  Save changes under 600px.

## Edge cases
- **Long subject / milestone / many tags:** as on New issue; the canvas Long variant shows six tags wrapping onto two
  lines and a long milestone name cut off with "…".
- **The issue changed elsewhere while editing:** the server rejects or accepts by its own rule; if it rejects, the
  summary says what changed and nothing typed is lost (form states step 5).
- **Closed milestone:** an issue whose milestone has since closed keeps showing it; saving with it shows the
  server's message under Milestone.

## Change from today
- Today the box title reads "Edit #N – subject" (`views.app.issue.edit.page`); it moves to the page title "Edit #N".
- Layout, field order and button changes as on [New issue](issue-create.md); the button reads Save changes.
- **Built (aprom-5155):** page title "Edit #N" in `AppUi::PageHead`; the button reads Save changes; the layout is shared with New issue.
- Nothing is removed.

## New (needs its own issue)
- Error summary and fixed bottom bar on phones, shared with New issue.
