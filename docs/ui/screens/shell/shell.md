# Header and navigation

> **Phase 4 spec, in force.** Canvas artboard `Shell`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app` and every child route (`/app/...`): the shell is `app/templates/app.hbs`, from `app/router.js` |
| Today | `app/templates/app.hbs` → `AppLayouts::ApplicationWrapper`, `AppLayouts::ApplicationHeader` (+ `AppLayouts::ProjectSwitcher`, `AppLayouts::GlobalSearchNote`), `AppLayouts::ApplicationSidebar` (+ `AppUi::NavBar`, `AppUi::NavbarItems`), `AppLayouts::ApplicationContent`, `AppLayouts::ApplicationFooter`, `AppLayouts::NotificationsSidebar`; timezone check in `controllers/app.js` (`detectTimezoneChange`) |
| Page pattern | shell (wraps every app page) |
| Change | restyle · layout change (breadcrumb moves into the header; theme toggle and timezone banner are new) |

| Desktop | Phone |
|---|---|
| ![Desktop](img/shell-desktop.png) | ![Phone](img/shell-phone.png) |

Tablet: ![Tablet](img/shell-tablet.png)

## Purpose
The frame around every signed-in page: get to any project, page or record, create things, see notifications and
manage the account. The artboard shows the live header and sidebar plus every open state as a specimen box.

## Regions

The shell is a sidebar on the left and a column on the right: header, optional banner, page content, footer.

1. **Sidebar** ([Sidebar](../../components/sidebar.md) → `AppLayouts::ApplicationSidebar` + `AppUi::NavBar`).
   Top to bottom:
   - Brand row: logo tile and "Projects4Me". On phones it also has a close button.
   - Workspace group, without a heading: Dashboard, Projects, Workspaces.
   - Project group: the heading is the selected project's name plus its short code as a tag. Items: Overview,
     Issues, Task board, Gantt, Calendar, Docs, Threads, Ideas. Issues and Threads show a count on the right.
   - Administration group: Users, Roles, Agents, Workflows, Settings.
   - Foot, pinned to the bottom: Component library.

   Each item is an [Icon](../../components/icon.md) (`AppUi::Icon`) plus a label. The active item gets the
   accent-soft background and `aria-current="page"`. Items come from the `Navigation` metadata
   (`utils/metadata/metadata.js`), filtered by `acl.checkAccess` as today.
2. **Collapsed strip**: the sidebar shrinks to a 56px column of icon buttons (logo, then one button per item).
   Each button has `aria-label` and a [Tooltip](../../components/tooltip.md) with the label. Groups are split by
   a divider, as today.
3. **Header** ([Header](../../components/header.md) → `AppLayouts::ApplicationHeader`), one row from left to right:
   1. Menu button (phones and tablets only), `aria-expanded` bound to the drawer.
   2. **Project switcher** (`AppLayouts::ProjectSwitcher`): a chip with the project tile (initials on a colour),
      the name in bold and a caret. With no project it reads "Select a project". It opens a popover with a search
      field ([Select and relate fields](../../components/select-and-relate-fields.md) → `AppUi::Select`
      `@searchEnabled`). Each row shows tile, name and short code, and the current project has a check. The
      footer has the links "All projects" (`app.projects`) and "Workspaces" (`app.workspaces`).
   3. **Breadcrumb** ([Tabs and breadcrumb](../../components/tabs-and-breadcrumb.md) → `.breadcrumb`, labels from
      `services/breadcrumb.js`). The last crumb is bold and is not a link. The project crumb is dropped because
      the switcher already names the project.
   4. **Global search** ([Search and filters](../../components/search-and-filters.md),
      [Date, checkbox, switch, upload, search](../../components/date-checkbox-switch-upload-search.md) →
      `AppUi::Select` with `@search`, as today). The placeholder is "Search issues, docs, threads, people…" and
      there is a `Ctrl K` hint. Results are grouped under headings (Issues, Docs), with the matched words marked.
      When Ares can't embed the query, an info [Callout](../../components/callout-and-alert.md) reads "Semantic
      search is unavailable right now. Showing text matches." This is today's `semanticUnavailable` note.
   5. **New ▾** (primary [Button](../../components/button.md) + [Dropdown](../../components/dropdown.md) →
      `AppUi::Dropdown`). Items: Issue ("in \<project\>"), Thread ("in \<project\>"), a divider, then Project.
   6. **Theme toggle**: an icon-only ghost button (moon/sun), `aria-label="Toggle dark mode"`.
   7. **Bell**: an icon-only button with an unread dot, `aria-label="Notifications, N unread"`.
   8. **Account**: an [Avatar](../../components/avatar-and-user-chip.md) (`AppUi::Avatar` `lg`) with a green
      status dot.
4. **Account menu** (Dropdown): avatar, name, title and "Member since \<Mon YYYY\>"; an "Online, visible to the
   team" row; a divider; Profile (`app.user.page` for the current user); Dark mode (phones only, because the
   header toggle is hidden there); a divider; Sign out.
5. **Notifications panel** (`AppLayouts::NotificationsSidebar`): a panel 380px wide on the right, full height,
   with its own scroll.
   - Header: "Notifications", an unread [Badge](../../components/status-tags-labels-and-priority.md),
     "Mark all as read" and a close button.
   - An All / Unread [segmented control](../../components/button-group-and-segmented-control.md).
   - Date groups (Today, Earlier). Each row has an avatar, a sentence with the bold actor and record, and the time.
     Unread rows have the accent-soft background.
   - "Load more" at the end, as today's `InfiniteScroll` `@useLoadMoreButton`.
6. **Timezone banner** ([Banner](../../components/banner.md) → `AppUi::Banner`, warn). It floats under the header
   and never pushes the page down. Text: "Your browser's timezone (\<browser\>) differs from your profile
   (\<profile\>). Update your profile?" Buttons: "No, keep it" and the primary "Yes, update". The result shows as a
   [Toast](../../components/toast.md) (`AppUi::Toast`): "Timezone updated to \<zone\>."
7. **Page content**: the route outlet (`AppLayouts::ApplicationContent`). The page owns its title row.
8. **Footer** (`AppLayouts::ApplicationFooter`): "© \<year\> Projects4Me" on the left and "Report an issue" on the
   right (the GitHub issues link, as today).
9. **Phone tab bar** (`AppLayouts::PhoneTabBar`, phones only, ≤ 600px): a bar fixed to the bottom of the screen,
   60px tall (`--p4m-shell-tab-bar-height`) plus the safe-area inset, z-index `--p4m-z-shell-tab-bar` (with the
   header, below dropdown menus and modals). Five tabs, each an icon over a label with a 44px tap target:
   - **Issues** (`app.project.issue`) and **Board** (`app.project.board`): links with `aria-current="page"` on the
     active one. Without a project both are disabled with the sidebar's "Select a project" hint.
   - **New** (centre, primary square): the header's New menu (`AppLayouts::NewMenuItems`: Issue, Thread, Project,
     with the same "Select a project first" state), on `AppUi::Dropdown`, which opens it upwards.
   - **Search**: opens `AppUi::Modal` (full screen on phones) holding `AppLayouts::GlobalSearch` with the focus in
     the field; choosing a result closes the modal.
   - **Alerts**: the bell with the unread dot and the ring; toggles the notifications panel (`services/
     notifications-panel.js`), which then spans from the header to the top of the bar.

   One overlay at a time: New, Search and Alerts close the panel and the drawer; the New menu closes on any tap
   outside it. Esc closes the open one and the focus goes back to its tab. The page content gets the bar's height as
   extra bottom padding while the bar is on the page, so nothing ends up under it.

   **Pages with their own bottom action bar** (a form's Cancel / Save row fixed to the bottom on phones) mark it
   with the `{{bottom-action-bar}}` modifier. It registers the bar with `services/bottom-action-bar.js` on insert
   and releases it on destroy; the tab bar hides while any is registered, and never reads the DOM. Today that is
   the user create page (`user-create__actions`); project create, issue create and edit and the projects
   selection bar add the modifier when they get their fixed phone bar.

## Data
- Projects for the switcher: `@projects` from the `app` route, as today. The current project comes from
  `services/tracked-project.js`.
- Global search: `services/search.js` `issues(query)` (ranked, with `snippet` parts and `semanticUnavailable`),
  as a restartable `ember-concurrency` task. The Docs, Threads and People groups need new search sources (see New).
- Notifications: `services/notifications.js`. It runs `store.query('systemnotification', { query:
  '((recipientRecords.userId : \<me\>))', limit: pageSize })` with `pageSize` 15, takes `unreadCount` from `meta`,
  and gets live updates through `services/hermes.js` (`hermes.register`). Grouping stays in
  `groupedNotifications`.
- Account: `services/current-user.js` (`user.name`, `title`, `dateCreated`).
- Sidebar state: `services/sidebar.js` (`collapsed`, `open`, `hoverExpanded`), persisted by
  `services/sidebar-preference.js`.
- Sidebar counts (Issues, Threads): not loaded today (see New).
- Timezone: `controllers/app.js` `detectTimezoneChange()` compares `currentUser.user.timezone` with
  `dates.guessTimezone()`. Yes saves `user.timezone` with `user.save()`.

## Interactions
- **One popover at a time**: opening the switcher, New menu, notifications or account menu closes the other
  three. Esc or a click outside closes the open one and returns focus to its trigger.
- **Project switcher**: typing filters by name and code. Enter or a click switches the project and keeps
  today's `projectChanged` rules: on `app.project.index`, `issue.page` and `wiki.page` it goes to the new
  project's equivalent page instead of reloading a record that belongs to the old project.
- **Global search**: `Ctrl K` (`⌘K` on macOS) focuses the field from anywhere, and Esc clears and closes it.
  Arrow keys move through results across groups. Enter opens the record: issue → `app.project.issue.page`,
  doc → `app.project.wiki.page`. On a failed search the dropdown says so (today's `searchFailed`), never "no
  results".
- **New menu**: Issue → `app.project.issue.create`; Thread → `app.project.conversation` with the New thread
  modal open; Project → `app.projects.create`. Issue and Thread are disabled, with the hint "Select a project
  first", when `trackedProject.shortCode` is empty.
- **Theme toggle**: switches light and dark at once by setting `data-theme` on the root. The choice is kept in
  `localStorage` for this browser. The first visit follows `prefers-color-scheme`.
- **Bell**: opens and closes the notifications panel.
  - A row click opens the record and marks the notification read.
  - All / Unread filters the list.
  - "Mark all as read" calls today's `markAllAsRead`.
  - The panel's close button or Esc closes it.
  - Keep today's ring animation when a live notification arrives.
- **Account menu**: Profile, Dark mode (phones) and Sign out (`invalidateSession`). When the session is not
  authenticated, Sign out is replaced by Sign in, as today.
- **Sidebar toggle** (menu button): on desktop it flips `collapsed`, which is persisted. On phone and tablet
  widths it opens the drawer.
- **Collapsed strip**: hovering a button shows its label as a tooltip. Today the whole sidebar expands on hover
  (`hoverExpanded`). The canvas shows tooltips instead; see Change from today.
- **Drawer**: the scrim, the close button, Esc or a navigation (`close-sidebar-on-navigate`) closes it. Focus
  stays inside while it is open.
- **Timezone banner**: shown once per session after the `app` route's `setupController`, when the zones differ.
  - "Yes, update" saves. The button shows busy while saving, then the banner closes and the success toast shows.
  - When the save fails, a danger toast reads "Couldn't update your timezone. Try again later." and the banner
    stays.
  - "No, keep it" closes the banner for the session.

## States
- **Loaded**: as in the images.
- **No project selected**: the switcher reads "Select a project" ("Project" on phones). The Project group items
  are dimmed and disabled, and the heading shows "Select a project" instead of a code, as today. New → Issue and
  Thread are disabled.
- **Switcher**:
  - Loading: skeleton rows in the list (`AppUi::Skeleton::*`).
  - No match: "No projects found" (`views.nav.noprojectsfound`).
  - Error: "Couldn't load projects" with Retry.
- **Search**:
  - Loading: a spinner in the field.
  - Empty: "No results for "\<query\>". Try fewer words."
    ([Empty, error and loading](../../components/empty-error-and-loading.md)).
  - Failed: an error row.
  - Semantic unavailable: the info callout under the results.
- **Notifications**:
  - Loading: skeleton rows.
  - Empty: bell icon, "No notifications", "You're all caught up. New mentions and assignments show here."
  - Error: "Couldn't load notifications" with Retry.
  - End of list: today's `endMessageText`.
- **Timezone save**: busy, then success (toast), or error (danger toast; the banner stays).

## Phone and tablet
- **≤ 860px (tablet and phone)**:
  - The sidebar is hidden and the menu button appears. The sidebar opens as a 280px drawer over a dimmed scrim
    with a close button in the brand row.
  - The breadcrumb shows only the current page.
  - The footer stays on tablets; on phones (≤ 600px) it moves into the drawer (below).
- **≤ 767px**: the theme toggle is hidden (Dark mode moves into the account menu), New shows only its `+` and the
  breadcrumb hides; the search stays in the header row and shrinks.
- **≤ 600px (phone)**:
  - The header is one 56px row (`--p4m-shell-header-height`): menu, project chip and the avatar. There is no
    breadcrumb on phones. Search, New and the bell move to the phone tab bar at the bottom (Regions 9).
  - The switcher chip takes the freed width: at ≤ 767px the name truncates with an ellipsis and the code stays visible.
  - The notifications panel takes the full width, from the header to the top of the tab bar.
  - Popovers are full width with a 16px gutter.
  - The footer is hidden. Its copyright line and "Report an issue" link (the same `AppLayouts::FooterLegal`) show as a
    small muted block at the bottom of the drawer, under the foot group. The collapsed and desktop sidebar never show it.
- Every header control is at least 44×44px on touch.
- The drawer breakpoint is 860px (`TABLET_MAX_WIDTH` in `services/viewport.js`, `$p4m-bp-tablet`; see
  [Layers and breakpoints](../../components/layers-and-breakpoints.md)).

## Edge cases
- **Long project name**: the chip cuts off at 240px with an ellipsis and a tooltip with the full name. In the
  switcher list, names cut off on one line and the code never wraps.
- **Many projects**: the switcher list scrolls inside the popover (max 60vh), and search stays pinned at the top.
- **Long breadcrumb**: middle crumbs are hidden first, and the last crumb cuts off with an ellipsis. The search
  field shrinks before anything wraps.
- **Long notification text**: it wraps anywhere (`overflow-wrap: anywhere`) and never widens the panel.
- **Unread count over 99**: shows "99+". The dot alone shows below 1.
- **Permissions**: sidebar items and admin items show only when the ACL allows them, as today. New → Project shows
  only with `project.create`.
- **Long search snippets**: two lines, then an ellipsis.

## Change from today
- **Logo**: moves from the header's left cell to the sidebar brand row.
- **Header row**: the hamburger is visible on desktop only as the collapse toggle (an icon button, no longer an
  AdminLTE `sidebar-toggle` link). The crimson filled switcher becomes a neutral chip with a project tile.
- **Breadcrumb**: moves from the content header (`templates/app/project.hbs`, `<BreadCrumb/>`) into the header,
  without the project crumb. The project-name link above project pages is removed; the switcher names the
  project.
- **New menu**: "Conversation" in the canvas specimen is labelled **Thread** to match the sidebar and today's New
  menu.
- **User menu**: today's Profile / Sign out buttons in a `user-footer` become menu items. The name next to the
  avatar is no longer shown in the header (the avatar only), as today on phones.
- **Notifications sidebar**: becomes the floating panel. It adds the All / Unread filter, date groups and a close
  button. It keeps grouping, mark all as read, infinite scroll with Load more, the empty state and the bell ring.
- **Phones (aprom-5512)**: the header's second row (the full-width search under 768px) is gone. At 600px and
  below the header is one row and Search, New and the bell live in the phone tab bar; the panel's open state moves
  from a body-class toggle into `services/notifications-panel.js` (the body class follows it).
- **Timezone**: moves from a Messenger post (`new Messenger().post`) to `AppUi::Banner` plus `AppUi::Toast`.
  The texts stay in `views.app.timezone.change.*`, plus one key naming both zones.
- **Sidebar**:
  - It grows from 200px to 240px, and the collapsed width goes from 50px to 56px.
  - The group headings become "\<project name\> \<code\>" and "Administration". The Workspace group loses its
    heading.
  - Items not in the `Navigation` metadata today must be added: Overview (`app.project.index`), Calendar
    (`app.project.calendar`), Docs (`app.project.wiki`), Workspaces (`app.workspaces`; today a sub-action of
    Projects), Agents (`app.agent`) and Workflows (`app.workflow`). The label "Gantt Cal" becomes "Gantt".
    Developer becomes "Component library" in the foot (`app.developer.components`).
- **Hover on the collapsed sidebar**: today it expands the sidebar (`hoverExpanded`). The canvas shows tooltips.
  Keep `hoverExpanded` until the reviewer confirms the switch.
- **Gap**: the Project group's **Workspace** item (`app.workspace` for the selected project's workspace,
  `workspaceRelated`) is not in the canvas sidebar. Keep it as the last Project item, or put the workspace name in
  the group heading as a link.
- **Gap**: Projects' sub-actions (All projects, Workspaces) disappear as tree children. They are covered by the
  separate Projects and Workspaces items. Nothing else is dropped.

## New (needs its own issue)
- **Dark mode and the theme toggle**: not in the app today. It needs the token dark values, the toggle and
  `localStorage` persistence. Syncing the choice to the account is a later Gaia change.
- **Global search across Docs, Threads and People**: not in the app today (search is issues only). It is a Gaia
  or Ares contract change for the extra sources, plus grouped results.
- **`Ctrl K` / `⌘K` shortcut**: not in the app today.
- **Notifications All / Unread filter**: not in the app today. It needs a query on the recipient's read flag;
  check that Gaia supports filtering on it.
- **Sidebar counts** (open issues, open threads per project): not in the app today. A count query per project,
  refreshed by Hermes events.
- **Project tile colour**: not in the app today. Derive it from the short code (a fixed palette indexed by a
  hash), so no new Gaia field is needed.
- **`AppUi::Banner` and `AppUi::Toast`** components: new components, with their own component issues.
