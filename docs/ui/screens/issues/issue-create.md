# New issue

> **Phase 4 spec, in force.** Canvas artboard `IssueCreate`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.issue.create` (`/app/project/:shortcode/issue/create`), from `app/router.js` |
| Today | `app/templates/app/project/issue/create.hbs` (shared with edit), controller `app/controllers/app/project/issue/create.js`, route `app/routes/app/project/issue/create.js` |
| Page pattern | form |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/issue-create-desktop.png) | ![Phone](img/issue-create-phone.png) |

Tablet: ![Tablet](img/issue-create-tablet.png)

## Purpose
Create an issue in the current project: subject, type, planning fields, people, parent and description.

## Regions
1. **Page head.** Back link to the issue list; title "New issue". Breadcrumb: Issues / New.
2. **Error summary** (only after a failed save): a danger [Callout](../../components/callout-and-alert.md) above the
   boxes. Specified in [form states](issue-form-states.md).
3. **Issue box** (left, about two thirds; [Box](../../components/box.md) `primary`). A two-column form grid; the
   full-width rows span both columns:
   - Subject (full width, required, `@length="255"` with an `n/255` counter, placeholder "What needs doing?",
     autofocus) → [Text field](../../components/text-field.md) `FormFields::FieldText`.
   - Type (required) and Priority → [Select and relate fields](../../components/select-and-relate-fields.md)
     `FormFields::FieldRelate` (`relate-simple`, `relate-issuepriority`; the priority shows its icon).
   - Status (shows the status label; defaults to the project's first status, "New") and Milestone (clearable,
     placeholder "No milestone", searchable when over 10).
   - Start date and End date → [Date](../../components/date-checkbox-switch-upload-search.md)
     `FormFields::FieldDate` (native date input, `YYYY-MM-DD`).
   - Tags (full width) → `FormFields::FieldRelateMulti` with `@onCreate` (placeholder "Add tags").
   - Description (full width) → [Rich text editor](../../components/rich-text-editor.md) `AppUi::Editor` with
     `@usersList` (mentions) and `@issueSearch` (#links); placeholder "Describe the issue. @ to mention, # to link an
     issue".
4. **People box** (right; `warning`): Assigned to (`relate-user`, clearable, placeholder "Unassigned", people and
   agents grouped as today's `assigneeGroups`), Owned by (`relate-user`, defaults to the current user).
5. **Parent box** (right; `info`): Parent issue (`relate-issue`, searchable, clearable, placeholder "No parent").
6. **Actions** (below the boxes, right-aligned): Cancel (back to the issue list), Create and add another, Create issue
   (primary). [Button](../../components/button.md) → `AppUi::Button`.

## Data
- Statuses, types, milestones and members come from the project controller, as today (`typeList`,
  `issueStatusList`, `milestoneList`, `assigneeGroups`, `activeMembersList`).
- Parent search: `parentIssueSearch` task (issues of the project by number or subject), as today.
- Tags: `searchTags` / `addPendingTag`; the tags are saved after the issue is created, as today (`pendingTags`).
- Save: `store.createRecord('issue', …).save()` through the controller's `save('issueCreate')`.
- `?fromThread=<id>` (existing query param) pre-fills the subject and description from a discussion and links the
  new issue to it, as today.

## Interactions
- Validation follows [form states](issue-form-states.md): each field is checked when it loses focus, never while
  typing; Save checks all fields and shows the summary.
- **Create issue:** saves, shows a toast "Issue #N created." with View, and goes to the new issue's page.
- **Create and add another:** saves, shows the same toast, and resets the form, keeping Type, Status, Milestone and
  Owned by; focus returns to Subject.
- **Cancel:** back to the issue list. If anything was typed, the navigation guard asks to discard
  (`services/navigation-guard.js`, as today's dirty check).
- **Ctrl/Cmd+Enter** in the description does not submit the form (it is a field of a larger form).
- Milestone choice: picking a milestone with dates proposes them for empty Start/End dates, as `selectMilestone`
  does today.

## States
- **Loaded:** empty form, defaults applied.
- **Loading:** `AppUi::Skeleton::Form` (route `create-loading.hbs`).
- **Field errors and server errors:** see [form states](issue-form-states.md).
- **Saving:** Create issue shows a spinner and "Saving…"; every control is disabled.
- **No permission** (`issue.create` denied): the form is not shown (`AccessControl`), as today; the page shows "You
  can't create issues in this project."

## Phone and tablet
- **≤860px:** one column: Issue box, then People, then Parent; the form grid stays two columns down to 600px.
- **≤600px:** the form grid is one column; inputs are 44px tall. The actions become a bar fixed at the bottom of the
  viewport: Create issue full width, with Cancel and Create and add another above it or in a `…` menu.

## Edge cases
- **Long subject:** the input scrolls its text; the counter shows near the limit; 255 is a hard limit.
- **Long milestone or parent names:** cut off with "…" in the select and show in full in the option list and the
  tooltip.
- **Many tags:** chips wrap onto more lines; the field grows in height, never in width.
- **No milestones / no members:** the select shows "No options" with no error.
- **Agents as assignees:** listed in their own group with the Agent tag, as today.

## Change from today
- The single `col-md-8` box with fields stacked one per row becomes a two-column grid; Description moves from second
  place to the bottom of the box.
- The box title "Create issue" moves to the page title "New issue"; the box is titled "Issue".
- Save/Cancel (left-aligned, Save first) become Cancel, Create and add another, Create issue (right-aligned, primary
  last). The button label changes from Save to Create issue.
- Field order: Subject, Type, Priority, Status, Milestone, Start, End, Tags, Description (today: Subject,
  Description, Type, Milestone, Start, End, Status, Priority, Tags).
- **Built (aprom-5155):** the page runs on `AppUi::PageHead` and `AppUi::Box`, with the two-column grid, the new field order, the "New issue" title and the right-aligned Cancel / Create issue actions. Create and add another, the error summary and the phone action bar are not built yet.
- Nothing is removed.

## New (needs its own issue)
- Create and add another: not in the app today.
- Error summary at the top of the form with links to each field: not in the app today (see
  [form states](issue-form-states.md)).
- Fixed bottom action bar on phones: not in the app today.
