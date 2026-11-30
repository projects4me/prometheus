# Ideas

> **Phase 4 spec, in force.** Canvas artboard `Ideas`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.idea.index` (`/app/project/:shortcode/idea`), `app.project.idea.page` (`…/idea/:idea_id`), `app.project.idea.create` (`…/idea/create`): from `app/router.js`. Query param `view=plan` selects review mode (`controllers/app/project/idea.js`) |
| Today | `app/templates/app/project/idea.hbs` (`QuickList`, `EzSearchCompact`, archived toggle, browser collapse divider), `idea/index.hbs` (brainstorm hint), `idea/page.hbs` (`Idea::ConversationBox`, `Idea::PlanBox`, `Idea::CreatedIssuesBox`, `Idea::SummaryBox`), `idea/create.hbs` (title, description, Start) |
| Page pattern | list + detail (SplitView, three panes, two presets) |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/ideas-desktop.png) | ![Phone](img/ideas-phone.png) |

## Purpose
Describe an idea, discuss it with Nestor (the planning agent), review the plan it drafts, choose the milestone and
approve it so the issues are created.

## Regions
1. **Page head**: the title "Ideas". On the right, a "Layout" label and a
   [segmented control](../../components/button-group-and-segmented-control.md): **Discuss** | **Review plan**.
2. **[AppUi::SplitView](../../components/split-view.md)** (`@presets`) with three panes:
   1. **Ideas pane** (left side pane; key `list`; label "Ideas"; count = ideas; width 320px, min 260, max 480).
      - Header: "Ideas N", a primary "New" button (with `idea.create`), Expand (⤢) and Collapse (‹).
      - Body: a borderless [Quick list](../../components/quick-list.md) (`QuickList`):
        1. Search ([Search and filters](../../components/search-and-filters.md) → `EzSearchCompact` with saved
           searches).
        2. The sort and group toolbar (today's `sortOptions` and `groupOptions`).
        3. The rows. Each row shows:
           - Leading: the author's avatar.
           - Primary: the title.
           - Secondary: "\<status\> · \<author\> · \<time\>".
           - Status: today's progress label (`progressByIdea`, with its skeleton while it loads).
        4. The pager.
        5. The footer toggle "Show archived (N)" / "Hide archived".
   2. **Conversation pane** (main pane in Discuss; key `chat`; the label is the idea's title):
      - **Plan-ready suggestion**, shown in Discuss only, under the pane header: a spark icon, "**Plan vN is
        ready** · M issues" and a primary "Review plan" button. It never switches the layout on its own.
      - The messages (`Idea::MessageItem`, styled as [Comment](../../components/comment.md)): user messages, and
        Nestor's messages with the Agent badge, its steps and its screens (`Idea::MessageScreens`).
      - The composer (`Idea::Composer`: `AppUi::Editor`, "Ask Nestor to change the plan…") and a primary "Send"
        button.
      - The pane header's tools hold today's conversation actions: Rename, Archive / Unarchive and Refresh.
   3. **Plan pane** (right side pane in Discuss; key `plan`; label "Plan · vN"; count = issues in the plan; width
      400px, min 320, max 640; collapses to the right edge).
      - Header: the version tabs (v1, v2, …, today's `PlanBox` versions), the plan status label, a primary
        "Approve" button (`ideaplan.update`), Expand and Collapse.
      - Body:
        - Today's milestone select for the plan (`FormFields::FieldRelate`, `data-field="ideaplan.milestone"`).
        - The numbered issue list. Each row shows:
          - The number.
          - The project code.
          - The title.
          - Complexity.
          - Milestone (marked "new" when it will be created).
          - "after #N" dependencies.
          - Priority (`AppUi::PriorityIcon`).
          - Once created, the issue key as a link.
        - Then two boxes:
          - **Created issues** (info; `Idea::CreatedIssuesBox`, with the done count).
          - **Summary** (`Idea::SummaryBox`, as a key–value list).
3. **Approve plan** ([Modal](../../components/modal.md) → `AppUi::Modal`): "Approve plan vN?" with the text
   "Nestor will create these N issues in the \<milestone\> milestone:", the milestone (`FormFields::FieldRelate`)
   and an info [Callout](../../components/callout-and-alert.md): "Issues are created in \<projects\>; each names its
   dependencies." Button: "Approve and create".
4. **New idea** (`AppUi::Modal`):
   - Title (required).
   - "Describe it" (`AppUi::Editor`).
   - Button: Create idea.

### Presets and SplitView behaviour
- **Discuss** (default; no `view` param): Ideas 320px | Conversation takes the rest | Plan 400px.
- **Review plan** (`?view=plan`): Ideas 320px | Conversation fixed at 380px | Plan takes the rest. Today this is
  `isReviewMode`, which swaps the column classes. The preset is in the URL as today, and browser links carry it
  (`linkQuery`), so opening another idea keeps the preset.
- The segmented control and the suggestion's "Review plan" button switch presets. A new plan only shows the
  suggestion; it never switches for the user.
- **Collapse**: Ideas and Plan collapse to 44px strips (icon, vertical label and count). In Review plan the
  Conversation pane can collapse too (it is then a side pane). Clicking a strip brings the pane back.
- **Resize**: dividers next to each side pane. Arrow keys move 16px, Home / End jump to min / max, Enter
  collapses, and double-click resets. The pane that takes the rest keeps at least 480px.
- **Expand**: ⤢ on any pane gives it the full width. "Restore Esc", Esc, or a strip click brings back the
  previous layout. Switching preset also clears Expand.
- Widths, collapsed panes and the last preset are remembered per user for this route (`localStorage`). This
  replaces today's single `localStorage` key for the collapsed browser. The URL `view` param wins over the
  remembered preset.

## Data
- List: `controllers/app/project/idea.js` with `UrlState` and `ListLoader`. It queries `idea` by project plus the
  query, sort, order, group, `page` and `archived`. Status labels come from `progressByIdea` (loaded after the
  rows, with skeletons), as today.
- Page (`controllers/app/project/idea/page.js`): `idea` by id. Messages (`ideamessage`), plans (`ideaplan`) and
  plan issues (`ideaplanissue` with `issue`) are each queried separately with their own limit, never through
  `rels`. It also loads the readable project ids and the milestone names for the plan.
- Live updates: `services/hermes.js` (`hermes.register(this, projectId, …)`) adds Nestor's messages and new plan
  versions, and flips plan status in place.
- Approve: today's `approvePlan`, with the milestone from `setPlanMilestone`.

## Interactions
- A row click opens `app.project.idea.page`, keeping `view`, `query`, `searchId` and `archived`.
- "New" opens the New idea modal; `app.project.idea.create` opens the same modal over the list for deep links.
  "Create idea" creates the idea and opens it. Nestor starts on the first message.
- **Send**: Ctrl+Enter or the button. The message appears at once, and Nestor's reply streams in by Hermes.
- **Version tabs** show older plans read-only; only the shown version can be approved. When the plan list is
  long, the plan pane scrolls on its own.
- **Approve** opens the confirm. On confirm the button is busy, Created issues fills as issues are created, and a
  success [Toast](../../components/toast.md) shows.
- **Rename** works inline in the pane header. **Archive** moves the idea out of the default list. Both are today's
  actions.
- A screen thumbnail in a message opens the image large (`Idea::MessageScreen`).

## States
- **Loaded**: as in the image.
- **Loading**: list skeleton rows, and per-pane skeletons for messages and the plan.
- **No idea open** (index route): the Conversation pane shows today's brainstorm hint (`views.app.idea.brainstorm`).
- **Empty list**: "No ideas yet. Describe one and Nestor will plan it." with "New idea".
- **No plan yet**: the Plan pane shows today's `views.app.idea.plan.empty`. The suggestion is hidden.
- **Plan creating**: the status label shows a spinner (today's `isCreating`), and Approve is disabled.
- **Plan failed**: `ideaplan.error` shows as a danger callout in the Plan pane.
- **Created issues load failed**: today's `createdIssues.error` with Retry.
- **Error**: the list error with Retry. The page error with Retry in the Conversation pane.
- **Archived idea**: the composer is replaced by "This idea is archived" and Unarchive.

## Phone and tablet
- **≤ 860px**: the split view stacks, and the Layout presets, dividers, strips and Expand controls are hidden.
  - The index route shows the Ideas list.
  - An idea shows Conversation, then Plan (with Created issues and Summary) below it. A back button in the
    conversation header returns to the list.
  - The suggestion's "Review plan" scrolls to the Plan section instead of switching layout.
- **≤ 600px**: the composer sticks to the bottom while typing. Approve stays in the Plan heading. Taps are 44px.

## Edge cases
- **Long titles**: two lines in the list. In the pane header they cut off with a tooltip.
- **Long messages and URLs**: they wrap anywhere.
- **Many plan issues**: the list scrolls inside the Plan pane. Each title cuts off at two lines with a tooltip.
- **Plan issues in projects the user can't read**: show the key without a link (today's `readableProjectIds`).
- **Many versions**: the tabs scroll sideways.
- **Approve without a milestone**: the button stays disabled until one is chosen (today's
  `milestonePlaceholderKey`).
- **Large counts**: thousands separators.

## Change from today
- **Built in aprom-5160**: the list and the conversation sit on `AppUi::SplitView` (Ideas side pane, Conversation main
  pane) under an `AppUi::PageHead`; the old `board-panel-divider` collapse is the pane collapse and strip, and the
  `localStorage` key `ideaBrowserCollapsed` is replaced by the split view's per-user layout. The conversation, plan,
  Created issues and Summary boxes are `AppUi::Box`; the version tabs are `AppUi::Tabs`; the Summary is a key-value
  list. `?view=plan` still swaps the widths of the conversation and plan columns inside the main pane (a grid, no
  `col-md-*`). Still to do: the Plan pane as its own split-view pane, the Layout presets and Review plan button, the
  plan-ready suggestion, Planner and Projects rows, and Create as a modal (the route stays a page).
- The `col-md-3` list plus `col-md-9` page with a column swap for review mode becomes the SplitView with Discuss /
  Review plan presets. The `board-panel-divider` collapse button becomes the pane collapse and strip, and resizing
  and expanding are added.
- The review toggle moves from the Plan box's header button to the Layout segmented control in the page head, and
  the plan-ready suggestion is added. `view=plan` stays the URL contract.
- Create moves from a page (`idea/create.hbs`) to a modal. The route stays and opens the modal.
- **Gap**: the canvas Summary shows Status, Owner, Planner and Projects. Today's Summary (cost, created, updated,
  messages, versions) stays. Status and Owner can be added from data already loaded (see New for Planner).
- **Gap**: the canvas draws no version tabs, milestone select on the plan, complexity, dependency or priority
  details, archived toggle, rename, archive or refresh. All exist today and stay where described above.

## New (needs its own issue)
- **`AppUi::SplitView` with presets**: the new component (shared with Docs and Threads).
- **Plan-ready suggestion banner**: UI only, driven by the existing Hermes plan event.
- **Summary "Planner" and "Projects" rows**: not in the app today. Planner needs the planning agent recorded on
  the idea or plan. Projects can be derived from the plan issues' project codes (UI only).
