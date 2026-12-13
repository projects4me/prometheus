# Docs

> **Phase 4 spec, in force.** Canvas artboard `Docs`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.wiki` with `index` (`/app/project/:shortcode/wiki`), `page` (`…/wiki/:wiki_name`), `create` (`…/wiki/create`) and `edit` (`…/wiki/edit/:wiki_name`): from `app/router.js`. The page is the artboard |
| Today | `app/templates/app/project/wiki.hbs` (tree, `TreeList`), `wiki/index.hbs` (welcome / no home page), `wiki/page.hbs` (view, lock, upvote, tags, files, preview modal, `FormFields::FieldUpload`), `wiki/create.hbs` and `wiki/edit.hbs` (name, parent, `AppUi::Editor`, tags, add-tag modal) |
| Page pattern | list + detail (SplitView, three panes) |
| Change | layout change now; co-editing, comments and history are a **new feature** (see New) |

| Desktop | Phone |
|---|---|
| ![Desktop](img/docs-desktop.png) | ![Phone](img/docs-phone.png) |

## Purpose
Read and write a project's pages in a page tree, like Google Docs or Confluence: edit in place, attach files, tag
and like pages. Later, edit together live and discuss in comments.

**What exists today**: the wiki. It has a nested page tree, a read view and a separate edit route with explicit
Save. Pages have a parent, tags, a lock (creator only), likes (upvotes) and files (upload, preview, download,
delete). The editor supports @mentions and #issue links (`AppUi::Editor` `@usersList`, `@issueSearch`).

**What is new**: a three-pane layout; editing in place with an Edit / View switch; live co-editing (presence,
cursors, autosave); comments anchored to text; version history with restore; Share; tree search; a slash menu with
issue embeds; page titles with spaces. The New section says exactly which.

## Regions
The page uses the full content width with no padding: an [AppUi::SplitView](../../components/split-view.md)
(`flush`) with three panes.

1. **Pages pane** (left side pane; key `tree`; label "Pages"; count = pages; width 260px, min 200, max 400).
   - Header: "Pages 9", Expand (⤢) and Collapse (‹).
   - Body:
     - A search field ([Date, checkbox, switch, upload, search](../../components/date-checkbox-switch-upload-search.md)
       → `FormFields::FieldSearch`, "Find a page").
     - The page tree (today's `TreeList`, restyled). Each node is an icon (folder when it has children, page
       otherwise) and a title cut off with an ellipsis and a tooltip. Children indent 18px per level; the current
       page has the accent-soft background.
     - A "New page" [Button](../../components/button.md), full width, under the tree.
2. **Page pane** (main pane; key `doc`; no pane header):
   1. **Toolbar**, sticky at the top of the pane:
      - Format buttons: Bold, Italic, Heading, List, Checklist, Link, Image, Table, Code. These are the
        `AppUi::Editor` toolbar ([Rich text editor](../../components/rich-text-editor.md)) and show only in Edit.
      - On the right:
        - Presence: an avatar stack and "N editing · saved" (`AppUi::Avatar`).
        - An Edit / View [segmented control](../../components/button-group-and-segmented-control.md).
        - Lock (icon).
        - Share (button).
        - Page actions (⋮).
        - The split view's Expand / Restore controls (`SvControls`).
      - Phones also get a "Pages" menu button on the left.
   2. **Paper**, 1400px max (24px side padding when the pane is 800px or wider, 25px below), centred:
      - The path (parent pages) on the left and tags
        ([Tag](../../components/status-tags-labels-and-priority.md) → `AppUi::Tag`) on the right.
      - The title (H1).
      - A byline: the modifier's avatar, name, "edited \<time\>", and the like button with its count.
      - The body: headings, paragraphs, lists, checklists, tables, code, images and issue embeds. An issue embed
        is a bordered card with the list icon, the issue number, the subject link, `AppUi::StatusLabel` and the
        assignee avatar.
   3. **Files**, at the end of the paper: one row per file with `AppUi::AttachmentIcon`, the name, and Download
      and Delete icon buttons. The upload control (`FormFields::FieldUpload`) is under the list.
3. **Comments pane** (right side pane; key `cm`; label "Comments"; count = open comments; width 320px, min 260,
   max 480; collapses to the right edge).
   - Header: Expand (⤢) and Collapse (›).
   - Body: [Tabs](../../components/tabs-and-breadcrumb.md) (`AppUi::Tabs`) with **Comments (N)** and **History**.
     - Comments: [Comment](../../components/comment.md) (`ConversationUi::CommentItem`) items, each with ⋯
       actions. A reply `AppUi::Editor` sits at the bottom.
     - History: `AppUi::Timeline` of edits by day
       ([Timeline](../../components/key-value-list-timeline-accordion-milestone.md)), with a "Restore this
       version" button for the selected version.
4. **Page settings** ([Modal](../../components/modal.md) → `AppUi::Modal` `sm`, from Page actions):
   - Parent page (`FormFields::FieldRelate`, searchable).
   - Tags (`FormFields::FieldRelateMulti`, with today's "add tag" for a new tag).
   - Lock page (`FormFields::FieldSwitch`).
   - Buttons: Save, and "Delete page" on the left (danger; opens a
     [Confirm dialog](../../components/confirm-dialog.md)).
5. **Slash menu** ([Dropdown](../../components/dropdown.md)): opens at the cursor when "/" is typed in Edit.
   Heading "Insert", then Issue, Issue list, Table, Image, Code block.
6. **File preview** (`AppUi::Modal` `lg`, as today's `filePreviewDialog`).

### SplitView behaviour on this page
- **Collapse**: ‹ on Pages or › on Comments shrinks that pane to a 44px strip. The strip shows the pane icon, the
  label written vertically and the count badge. Clicking the strip brings the pane back at its last width.
  Every side pane can always come back from its strip.
- **Resize**: a divider sits beside each side pane (`role="separator"`, `aria-valuenow`, `aria-valuemin`,
  `aria-valuemax`).
  - Dragging resizes between that pane's min and max, and a tip shows the width while dragging.
  - Keyboard: arrow keys resize by 16px, Home / End jump to min / max, and Enter collapses.
  - Double-click resets to the default width.
  - The Page pane never drops below 480px: dragging stops there.
- **Expand**: ⤢ on any pane (for the Page pane, in its toolbar) gives it the full width for now. The other panes
  become strips and the dividers hide, and a "Restore Esc" button replaces ⤢.
  - Restore, Esc, or a click on a strip brings back the layout as it was.
  - Expanding the Page pane is the "focus" mode for writing.
- **Narrow windows (861–1180px)**: side panes start at min(their width, 300px). If the window shrinks below what
  fits, the Comments pane collapses first, then Pages.
- **Remembered**: widths and collapsed panes are kept per user for this route in `localStorage` (`@storageKey`
  defaults to the route name). Expand is never remembered.

## Data
- Tree and tags (as today, `routes/app/project/wiki.js`):
  - `store.query('wiki', { query: '(Wiki.projectId : <id>)' })`, built into the tree by parent.
  - `store.query('tag', { query: '(Tag.projectId : <id>)' })`.
  - The tree loads only names and parents. Don't load page bodies for the tree.
- Page (`routes/app/project/wiki/page.js`): `store.query('wiki', { query: '((Wiki.name : <name>) AND
  (Wiki.projectId : \<id\>))' })`. Fields: `name`, `markUp`, `parentId`, `locked`, `modifiedUserName`,
  `dateModified`, `tag`, `vote`.
- Files: `store.query('upload', …)` for the page, separately with its own limit (as today in
  `controllers/app/project/wiki/page.js`), never through `rels`.
- Likes: `vote` records (`upvote` creates one, as today).
- Save (Stage 1): `model.save()` with today's `wikiCreate` validation.
- Comments, history, presence and autosave need new contracts (see New); there are no live updates today.

## Interactions
**Stage 1: the restyle. It ships with today's contracts.**
- A tree click opens `app.project.wiki.page`. Search filters the tree by title and keeps the ancestors of matches.
- "New page" opens `app.project.wiki.create`, now drawn in the Page pane: title, parent, editor and Save. When
  the current page is selected, it becomes the default parent.
- **Edit / View**: Edit goes to `app.project.wiki.edit` (same panes; the toolbar formats become active; Save and
  Cancel appear in the toolbar instead of the presence text). View or Cancel goes back to `wiki.page`. Unsaved
  changes are guarded by `services/navigation-guard.js`.
- **Lock**: only the creator can toggle it, as today. When a page is locked, Edit is disabled with the tooltip
  "Locked by \<name\>".
- **Like**: the heart toggles your vote and the count updates. Once you have liked, the heart is filled, as today.
- **Files**: upload (`FieldUpload`), click to preview (modal), download, delete (with a confirm). Each follows the
  wiki ACL.
- **Page actions ⋮** opens Page settings. Delete page needs `wiki.delete`.
- **Mentions** (`@`) and issue links (`#`) in the editor, as today.

**Stage 2: new features, each with its own issue.**
- Edit in place, without the `edit` route. Changes autosave, and the toolbar reads "saving…", then "saved". Other
  editors appear as avatars and live cursors with their names.
- Selecting text shows "Comment". Commented text is highlighted, and clicking a highlight opens its comment in
  the Comments pane.
- History lists versions. Selecting one previews it in the Page pane (read-only); "Restore this version" saves it
  as the newest version.
- The slash menu inserts blocks. Issue inserts a live issue card; Issue list inserts a saved-search table.
- Share copies the page link, and a later issue adds per-page access.

### Clio's review notes (aprom-5404)
A Review can leave notes on blocks (collab contract §1.5 `note`: the Y.Map `notes` of the doc's Y.Doc, states
`open`, `resolved`, `dismissed`, `orphaned`). They show in two places:
- **In the paper** (`utils/docs/note-decorations.js`, view-only decorations): an open note's block gets an edge in
  the gutter in its severity colour (`warning` over `info` when a block has both; the text does not move), and its
  `quote` is underlined (wavy, same colour). Clicking the quoted text opens Review notes with that note selected.
  Resolved, dismissed and orphaned notes have no marker.
- **Review notes** (toolbar button "Review notes (N)", N = open + orphaned; `?notes=1` keeps it open): a
  `SplitView` pane beside the paper, like History; on a phone an `AppUi::Modal` sheet, and opening it closes the
  History sheet (one overlay at a time). `Docs::ReviewNotes` lists the notes in groups: **Open**, then
  **Orphaned: the block was deleted**, then **Resolved and dismissed** (collapsed, `AppUi::Accordion`). Each row
  (`Docs::ReviewNote`) shows the severity (`AppUi::Tag` warning/info with its icon), "Clio · asked by \<name\>", the
  time, the note text (wraps anywhere) and its actions. No notes: `AppUi::EmptyState`.
- **Actions** (only for people who may edit the body, `doc.update` + an editable connection; others see the list
  read-only): an open note has **Show in doc** (scrolls its block into view; on a phone the sheet closes first),
  **Resolve** and **Dismiss**; an orphaned note has **Clear**, which sets `dismissed`. Each changes only the note's
  `state` in the Y.Doc (no contract change); a note is never deleted.
- **Review status chip**: a finished Review that wrote notes reads "Review done, N suggestions, M notes" and offers
  **Show notes**, which opens the list.

### Diagram blocks (aprom-5550)
- The Deltos `diagram` block holds Mermaid source. The editor draws it (`app/utils/docs/diagram-view.js`, styles in
  `app/styles/components/docs/diagram.scss`); a ghost `sm` button above it toggles **Edit source** / **Show
  diagram**. While the source shows, the drawing above it follows the edits (after a short pause), from this editor
  and from other people. The toggle is per person and isn't stored; a read-only editor shows the drawing only.
- A source that can't be drawn shows a danger callout (Mermaid's message) in place of the drawing, with the source
  under it. An empty diagram reads "Empty diagram. Write its Mermaid source."
- Insert one with the toolbar's **Diagram** button (sitemap icon) or by typing ```` ```mermaid ```` and a space or
  Enter on an empty line. A new diagram opens with its source; moving the caret into a diagram opens its source.
- Mermaid and DOMPurify load only when a doc has a diagram. Mermaid runs with `securityLevel: 'strict'` and its SVG
  is sanitized with DOMPurify before it is shown; the colours come from the `--p4m-…` tokens at render time.

### Linked docs (aprom-5552)
A doc links to other docs, in any project the person can see (Gaia `Doclink`, Docs D-018: type `references` or
`relates`, from a source doc to a target doc).
- **Links** (toolbar button, link icon; "Links (N)" once the list has loaded; `?links=1` keeps it open): a `SplitView`
  pane beside the paper, like History and Review notes; on a phone an `AppUi::Modal` sheet, and opening it closes
  the History and Review notes sheets (one overlay at a time).
- `Docs::LinkedDocs` (`app/components/docs/linked-docs.*`, styles `app/styles/components/docs/linked-docs.scss`)
  lists **Links to (N)** (outgoing) and **Linked from (N)** (backlinks), each sorted by title. A row is a card with
  the type (`AppUi::Tag`: References `info`, Relates to `default`), the other doc's title (a link to it, in its own
  project) and that doc's project name, muted. Titles and names wrap anywhere.
- **Add** (only with `doc.update`): a doc picker (`FormFields::FieldRelate`, searchable; titles across the person's
  projects, the doc itself left out; each option shows the project under the title), the type
  (`FormFields::FieldRelate`, References by default) and an "Add link" button. Gaia's refusal (a duplicate, a deleted
  doc) shows in a danger `AppUi::Callout` under the button.
- **Remove** (only with `doc.update`, and only on outgoing links: a backlink belongs to the other doc): an ×
  icon button on the row opens a danger confirm (`AppUi::Modal @tone="danger"`). A failed remove keeps the confirm
  open with the error.
- States: loading (`AppUi::Loader`), error with Retry (`AppUi::ErrorState`), empty ("No linked docs…",
  `AppUi::EmptyState`). Gaia lists only links whose two docs the reader can see. Links have no live events yet.
- Data (`services/doc-links.js`): `doclink` queried twice, `(Doclink.sourceDocId : <id>)` with
  `rels=targetDoc,targetProject` and `(Doclink.targetDocId : <id>)` with `rels=sourceDoc,project` (hasOne rels only,
  limit 200 each); the picker queries `doc` with `(Doc.title CONTAINS <text>)`, limit 20.

## States
- **Loaded**: as in the image.
- **Loading**: the tree shows skeleton rows, and the page shows `AppUi::Skeleton::WikiArticle`.
- **No pages yet** (today's `wiki/index.hbs`): the Page pane shows "Welcome to Docs", today's "no home page" text
  and a "New page" button. The tree shows "No pages yet".
- **New page (empty)**: the paper shows a faint "Untitled" title and "Type / for blocks, @ to mention, # to link an
  issue."
- **Page not found**: "This page doesn't exist or was deleted", with a link back to the docs home (today's
  `views.app.wiki.notfound` callout).
- **Locked**: the lock icon is filled and Edit is disabled. Opening the `edit` URL directly shows today's
  "locked" callout.
- **Error**: tree error with Retry in the Pages pane; page error with Retry in the Page pane.
- **Comments empty**: "No comments. Select text to comment on it."
- **Read-only** (no `wiki.update`): no Edit / View control and no format buttons.
- **Clio suggestions** (`app/styles/components/docs/suggestions.scss`, aprom-5406): a suggestion never reads as
  accepted doc text.
  - Inline: inserted text is underlined in `--p4m-color-success` on `--p4m-color-success-bg`; deleted text is
    struck through in `--p4m-color-text-muted`.
  - Proposed block: a framed card, in the editor and in the read-only body alike. An insert is tinted
    `--p4m-color-success-bg` with a `--p4m-color-success` frame; a delete is tinted `--p4m-color-danger-bg` with a
    `--p4m-color-danger` frame and struck-through, muted content. The left edge is 4px, the rest of the frame 1px,
    so the kind shows by colour and by the strike-through, and dark mode follows from the tokens.
  - The header ("Clio suggests adding / removing · Asked by …") sits above the content and the reason below it.
  - Actions (Accept, Edit for an insert, Reject; Stop while streaming) sit under the content and stick to the bottom
    of the scroll area while any part of the block is in view, so a long block keeps them reachable. They wrap on a
    phone, where the buttons take the 44px tap size. A read-only editor hides them.

## Phone and tablet
- **≤ 860px**:
  - The split view stacks. Only the Page pane is shown, with no dividers, strips or Expand controls.
  - The Pages pane opens as a drawer from the "Pages" menu button in the toolbar.
  - Comments and History open as a bottom sheet
    ([Large modal and bottom sheet](../../components/large-modal-and-bottom-sheet.md)) from a "Comments (N)"
    item in Page actions.
  - The paper padding is 20px / 16px, and the title shrinks to 24px.
- **≤ 600px**:
  - The toolbar wraps onto two rows: formats first, then Edit / View, Share and ⋮. Presence shows the avatars
    only.
  - Tables scroll sideways inside their own box. Code blocks wrap.
- Taps are 44px.

## Edge cases
- **Long titles**: the tree cuts them off with a tooltip. The H1 wraps anywhere.
- **Long words or URLs in the body**: they break (`overflow-wrap: anywhere`). The paper never scrolls sideways
  (`overflow-x: clip`), except tables and code.
- **Deep trees**: indentation stops growing after 4 levels. Deeper nodes keep the level-4 indent and show their
  path in a tooltip.
- **Many pages**: the tree scrolls inside the Pages pane. Search is how to find pages.
- **Titles**: today a page name is alphanumeric only and is the URL key (`/:wiki_name`). Until that changes,
  titles with spaces or punctuation are rejected by today's mask. Renaming a page changes its URL; the app must
  redirect, or the old link breaks.
- **Many files**: the list shows 10, then "Show all N".
- **Concurrent edits (Stage 1)**: the last save wins, as today. Stage 2 removes this.
- **Lock semantics**: the canvas modal says "only managers can edit". Today the creator locks the page and nobody
  can edit it while it is locked. Keep today's rule until the reviewer decides.

## Change from today
- The two Bootstrap columns (tree `col-md-2`, page `col-md-10`) become the three-pane SplitView. Comments are a
  new pane.
- The page header row becomes the toolbar and the byline:
  - Lock icon.
  - "Name - parent / name".
  - Heart count.
  - "Modified by … on …".
- Tags move from the box footer to the top of the paper.
- The Edit and Delete footer buttons become the Edit / View control and Delete in Page settings.
- Files move from a separate `box-info` under the page into the end of the paper.
- Edit and create keep their routes in Stage 1 but render inside the same panes. Parent and tags move from the
  edit form into Page settings; title and body stay in the paper.
- The sidebar gets a **Docs** item (`app.project.wiki`). There is no wiki item in the `Navigation` metadata today.
  The label "Wiki" becomes "Docs"; the URL stays `/wiki`.
- **Gap**: the canvas draws only Download on files. Upload, preview and delete exist today and stay.
- **Gap**: the canvas draws no "add a new tag" control. Today's add-tag modal stays, inside Page settings.
- **Gap**: on phones the canvas hides the Comments pane with no way to reach it. The bottom sheet above is
  required.
- **Stage 1 built (aprom-5161).** `wiki.hbs` is a `PageHead` plus a two-pane `AppUi::SplitView` (Pages tree, page); page, create and edit use a toolbar, a paper, `AppUi::Button`, `AppUi::Tag`, `AppUi::Callout` and `AppUi::AttachmentIcon`. The `box`, `box-primary`, `callout`, `btn`, `row`, `col-md-*`, `nav-pills` and `label` classes are gone from the wiki templates. Not built yet: the Comments pane (so no phone bottom sheet), tree search, and Page settings (parent and tags stay in the edit form, with the add-tag modal).

## New (needs its own issue)
Each of these is not in the app today:
- **`AppUi::SplitView`**: the new component (resize, collapse to a strip, expand, remembered layout).
- **Live co-editing**: presence, live cursors and conflict-free merging (CRDT or OT). It needs a Hermes channel
  per page, Gaia storage for the document state, and autosave instead of the Save / edit route.
- **Page comments anchored to text**: Gaia has no comments on wiki pages (`comment` links to `conversationRoom`).
  It needs a contract for page comments and their text anchors.
- **Version history and restore**: Gaia keeps no wiki revisions. It needs a revision model and a restore
  endpoint.
- **Share**: copying the link is UI only. Per-page access is a Gaia contract change.
- **Slash menu with Issue and Issue list blocks**: issue embed cards and saved-search tables inside a page. This
  needs editor extensions and a stored block format. Tables, checklists and code blocks depend on what the Toast
  UI editor already supports; check before counting them as new.
- **Tree search**: client-side over the loaded tree; UI only.
- **Page titles with spaces / stable page URLs**: routing by id or slug instead of `wiki_name`. A route and Gaia
  change.
- **Optional rename of the URL from `/wiki` to `/docs`**: a new route with a redirect from the old one.
