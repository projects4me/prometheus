# Threads

> **Phase 4 spec, in force.** Canvas artboard `Threads`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.conversation.index` (`/app/project/:shortcode/conversations`) and `app.project.conversation.page` (`…/conversations/:conversation_id`): from `app/router.js` |
| Today | `app/templates/app/project/conversation.hbs` (`QuickList`, `EzSearchCompact`, New thread modal), `conversation/index.hbs` (no thread open), `conversation/page.hbs` (`Conversation::ThreadBox`, `ResultBox` or `LinkedIssueBox`, `TagsBox`, `ParticipantsBox`, `ActivityBox`; `Conversation::EditThreadModal`) |
| Page pattern | list + detail (SplitView, three panes) |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/threads-desktop.png) | ![Phone](img/threads-phone.png) |

## Purpose
Discuss a decision with the project: browse threads, read and reply, vote, link an issue and tag the thread.

## Regions
1. **Page head**: the title "Threads".
2. **[AppUi::SplitView](../../components/split-view.md)** with three panes:
   1. **Threads pane** (left side pane; key `list`; label "Threads"; count = total threads; width 360px, min 280,
      max 520).
      - Header: "Threads N", a primary "New" button (with `conversationroom.create`), Expand (⤢) and Collapse (‹).
      - Body: a borderless [Quick list](../../components/quick-list.md) (`QuickList`):
        1. Search ([Search and filters](../../components/search-and-filters.md) → `EzSearchCompact` with saved
           searches).
        2. The toolbar: a filter dropdown ("Open ▾") and the sort and group dropdowns ("Newest ▾"; today's
           `sortOptions` and `groupOptions`).
        3. The rows (`QuickList::Item`). Each row shows:
           - Leading: the starter's avatar, or the type icon for vote threads.
           - Primary: the subject.
           - Secondary: "\<starter\> · N comments · \<time\>". Vote threads show "N agree · N disagree" instead of
             the comment count. A discussion thread with a linked issue shows "#N · subject" on its own line.
           - Trailing: the status label.
        4. The pager in the footer ([List toolbar and pager](../../components/list-toolbar-and-pager.md) →
           `AppUi::Pager`, range "1–25 / N").
   2. **Thread pane** (main pane; key `thread`; label "Thread"; expandable, never collapses):
      - Head row: a back button (phones only), the status (`AppUi::StatusLabel`), "started by \<name\> · \<time\>",
        and on the right Edit thread and Thread actions (⋮).
      - The subject as H1.
      - Votes: up, the count, down (icon buttons). These are today's thread up / down votes. Vote threads show
        today's agree / disagree block (`Conversation::VoteBody`) here instead.
      - Comments ([Comment](../../components/comment.md) → `ConversationUi::CommentItem`), oldest first.
        "Load older comments" is at the top when there are more. Agent comments carry the Agent badge.
      - The reply composer (`ConversationUi::CommentComposer` with `AppUi::Editor`: "Reply… @ to mention, # to
        link an issue") and a primary "Reply" button.
   3. **Details pane** (right side pane; key `info`; label "Details"; width 300px, min 240, max 440; collapses to
      the right edge). A stack of [boxes](../../components/box.md):
      - **Result** (success): vote threads show today's `Conversation::ResultBox` (leaning, turnout). Discussion
        threads get a written result (see New).
      - **Linked issue** (info): "#N subject" as a link (`Conversation::LinkedIssueBox`).
      - **Participants** (warning): an avatar stack (`Conversation::ParticipantsBox`).
      - **Tags**: `AppUi::Tag` items and an "Edit tags" [dotted add button](../../components/dotted-add-button.md).
        It opens today's tag editor ([Tags editor](../../components/tags-editor.md) → `Tags::EditModal`).
      - **Activity**: `AppUi::Timeline` (`Conversation::ActivityBox`).
3. **New thread** ([Modal](../../components/modal.md) → `AppUi::Modal`):
   - Subject (required).
   - Details (`AppUi::Editor`).
   - Type: Discussion or Vote (`FormFields::FieldRelate`, as today).
   - Link issue (`FormFields::FieldRelate` issue search, clearable; enabled for Discussion only, as today).
   - Tags (`FormFields::FieldRelateMulti`).
   - Button: Start thread.
4. **Edit thread** (`AppUi::Modal` `sm`, today's `Conversation::EditThreadModal`):
   - Subject.
   - Description.
   - Link issue.
   - Status (see New).

### SplitView behaviour on this page
- Threads and Details collapse to 44px strips (icon, vertical label and count). Clicking a strip brings the pane
  back at its last width. The Thread pane can't collapse.
- Dividers resize each side pane between its min and max. Keyboard: arrow keys move 16px, Home / End jump to min
  / max, Enter collapses, and double-click resets. The Thread pane keeps at least 480px.
- ⤢ on any pane gives it the full width (the others become strips). "Restore Esc", Esc, or a strip click brings
  back the previous layout.
- At 861–1180px the side panes start at min(width, 300px), and Details collapses first when space runs out.
- Widths and collapsed panes are remembered per user for this route (`localStorage`). Expand is not remembered.

## Data
- List: `controllers/app/project/conversation.js` with `UrlState` and `ListLoader`. It queries `conversationroom`
  by project plus the EzSearch query, sort, order, group and `page` (limit + 1 for "has next"). Comment and vote
  counts come from `conversationroomcount` (`threadCounts.byRoom`), as today.
- Thread: `conversationroom` by id, with the issue. Comments, votes, tags, participants and activities are each
  loaded separately with their own limit (`threadComments` paged by "load older", `threadVotes`, `threadTags`,
  `threadActivities`), never through `rels`.
- Live updates: `services/hermes.js` (`hermes.register(this, projectId, …)` in the conversation and page
  controllers) adds new comments, votes and list changes in place.
- URL state: `query`, `searchId`, `page`, `sort`, `order`, `group` and the selected `conversation_id`.

## Interactions
- A row click opens `app.project.conversation.page`, keeping the list query in the link (today's `linkQuery`).
  The active row is highlighted.
- "New" opens the New thread modal. On save, the new thread opens and the list reloads in place.
- **Votes**: up or down toggles your vote, and the count updates at once (rolled back on error). Vote threads use
  agree / disagree, as today.
- **Reply**: Ctrl+Enter or the button posts. The comment appears at once as pending (`ConversationUi::PendingComment`)
  and is confirmed or marked failed with Retry.
- **Edit thread** opens the modal (with `conversationroom.update`). Thread actions ⋮ has Delete (confirm) and
  Copy link.
- **Tags**: "Edit tags" opens the tag editor. Saving reloads the Tags box (today's `reloadTags`).
- **Linked issue**: the link opens the issue page.
- **Saved searches**: pick, save (the "Save search" modal) and update, as today.

## States
- **Loaded**: as in the image.
- **Loading**: list skeleton rows (`QuickList` `@isLoading`), and the thread shows
  `AppUi::Skeleton::ConversationGrid`.
- **No thread open** (index route): the Thread pane shows "No thread open" and "Pick a thread on the left, or
  start one." (today's `noneOpen` / `noneOpenHint`).
- **Empty list**: "No threads yet. Start one to discuss a decision." with a "New thread" button. When a search is
  active: "No threads match." with Clear search (today's `clearListSearch`).
- **Error**: the list error with Retry (`QuickList` `@error` / `@onRetry`). The thread shows its error with Retry.
- **No comments**: "No replies yet. Be the first."
- **Read-only** (no `comment.create`): the composer is hidden and the votes are disabled.

## Phone and tablet
- **≤ 860px**: the split view stacks. There are no dividers, strips, Expand controls or pane chrome; pane titles
  become section headings.
  - The index route shows the Threads list full width.
  - A thread shows the Thread pane, then the Details boxes below it. The list is hidden, and the back button in
    the thread head returns to the list (the index route, keeping the query).
- **≤ 600px**: "New" stays in the list header. The composer sticks to the bottom of the screen while typing.
  Taps are 44px.

## Edge cases
- **Long subjects**: two lines in the list, then an ellipsis. The H1 wraps anywhere.
- **Long words or URLs in comments**: they break and never widen the pane.
- **Many comments**: load older in pages. The view never jumps when older comments are inserted above (it keeps
  the scroll anchor).
- **Large counts**: thousands separators in the pane count and the votes.
- **Linked issue deleted, or no `issue.read`**: show "#N" without a link, muted.
- **Many participants**: 5 avatars + "+N".
- **A thread from another project in the URL**: Page not found.

## Change from today

**Built in aprom-5159.** The page is now `AppUi::PageHead` plus the three-pane `AppUi::SplitView` (`storageKey` "threads"): the list pane holds an embedded `QuickList`, the thread pane the outlet, and the Details pane the Result or Linked issue, Participants, Tags and Activity boxes (`AppUi::Box`), read from the open thread page controller (`pageController` on the layout controller). The thread boxes, `VoteBody`, `VoterList` and `EditThreadModal` no longer use `box*`, `info-box*`, `progress*`, `label-*`, `btn-box-tool`, `form-group`, `col-md-*` or `text-muted` classes. The conversation module and page styles held no `!important` to remove. No legacy class lost its last use (each is still used on other screens), so `compat-classes.mjs` is untouched. Not done yet: the status label and thread actions menu in the Thread pane head, the up / down votes in the pane head, and `AppUi::Timeline` for Activity.
- The `col-md-3` QuickList plus `col-md-9` outlet (with a `col-md-8` / `col-md-4` detail) becomes the
  three-pane SplitView. The page gets a "Threads" title row.
- The list gains resize and collapse. Today only Ideas can collapse its list.
- The list secondary line adds the comment count beside the starter and time. Today the count is on a third
  line.
- **Gap**: the canvas New thread modal has no **Type** (Discussion or Vote). Today it does, and vote threads
  (agree / disagree, ResultBox) stay as described above.
- **Gap**: the canvas Edit thread modal has only Subject and Status. Today's Description and Link issue stay.
- **Gap**: the canvas list toolbar draws no group control and no saved searches. Both exist today and stay.

## New (needs its own issue)
- **`AppUi::SplitView`**: the new component (shared with Docs and Ideas).
- **Thread status (Open / Closed)** and the status filter: not in the app today. `conversationroom` has no status
  field, so this is a Gaia contract change.
- **Written result for discussion threads** ("Result" text with "Edit result"): not in the app today. Today the
  Result box exists only for vote threads, as a tally. This needs a field on `conversationroom`.
- **Tags in the New thread modal**: today tags are added after creation (TagsBox). Setting them at creation is
  UI over the same tag contract.
