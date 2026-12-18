# Prometheus UI and design system (v2)

> **In force (Phase 4).** This file replaced the Bootstrap/AdminLTE-era design system in the switch-over
> (aprom-5109). The earlier version is in git history.

Phase 4 of aprom-4999 gives Prometheus a new look on the CSS foundation that Phases 1–3b built: our own tokens,
base styles, shell and components, in cascade layers, with no Bootstrap or AdminLTE. The look is defined by the
modern-UI concept canvas, which is exported here as files:

| What | Where |
|---|---|
| The rules (this file) | `design-system.md` |
| Every component: options, states, edge cases, rules, picture | [`components/`](components/README.md) |
| Behaviour patterns shared by several screens | [`patterns/`](patterns/README.md) |
| Every screen, desktop / tablet / phone | [`screens/`](screens/README.md) |
| Where styles go | [`scss-architecture.md`](scss-architecture.md) |

## 1. Decisions (answered by the reviewer, 29 Nov 2026)

The canvas choices below each reverse a rule of the earlier design system; the reviewer confirmed all nine as
proposed. The tokens are set up so that a later change costs one token change, not a rewrite.

| # | Decision | Answer | Notes |
|---|---|---|---|
| D1 | Corners | **Rounded**: cards 8px, controls 6px, pills round (`--p4m-radius-card`, `-control`, `-pill`) | Square was the alternative (three token values) |
| D2 | Font | **Inter, 14px base**, self-hosted woff2 files | Not a Google Fonts link or an npm package |
| D3 | Icons | **Own SVG line icons**, 16px, 1.8px stroke, behind `AppUi::Icon` | Font Awesome is removed |
| D4 | Shadows | **Three levels, overlays only** (§4.6); flat cards | |
| D5 | Box accent | **2px top line** in the variant colour, inside a 1px bordered card | Replaces the 4px gradient bar |
| D6 | Form fields | **Bordered inputs**, labels in text colour | Replaces underline inputs with crimson labels |
| D7 | Status colours | **Seven tinted pairs** (text on a light tint, §4.2) | Replaces solid labels |
| D8 | Dark mode | **Yes**: a second set of token values, toggle in the header (account menu on phones) | |
| D9 | Theme storage | **Browser** (`localStorage`) | A Gaia user setting can be a separate idea later |

### 1a. Further decisions (answered)

These were the open questions of the Phase 4 planning.

| # | Decision | Answer |
|---|---|---|
| 1 | Roles permission model | **Restyle now** (Allow/None for actions; All/Members/None for scoped resources; a Fields tab). The canvas's four-level model is a separate idea (an ACL contract change in Gaia) |
| 2 | Roles browser | **Keep the list** (search, saved searches, coverage) in the split view's list pane |
| 3 | Collapsed sidebar | **Tooltips** (as the canvas), not hover-expand |
| 4 | Docs lock rule | **The creator locks** a page (today's rule) |
| 5 | Agent sponsor | **Optional** (today's behaviour) |
| 6 | Settings navigation | **Keep the sub-navigation** and drop the in-page tab card |
| 7 | User profile editing | **Inline** (today's behaviour) |
| 8 | Reference shots | Today's shots were kept until step 8 and are now deleted (aprom-5194); they are in git history |

Everything else in this file (principles, layout, behaviour) is either agreed already or follows from the
principles.

## 2. Rules (the non-negotiables)

1. **Reuse first.** Build screens only from the components in [`components/`](components/README.md) and the
   patterns in [`patterns/`](patterns/README.md). If none fits, ask before building (headless: finish with
   `needs_input` and propose options). Never write your own markup or styles for something a component does.
2. **Tokens only.** Colours, spacing, type, radius, shadows, layers and durations come from `var(--p4m-…)`
   tokens. No hex values, no Sass colour functions, no raw `z-index` numbers, no pixel values that a token covers.
   Alpha via `color-mix(in srgb, var(--p4m-…) N%, transparent)`.
3. **Dark mode is token values only.** No component has its own dark styles. If a component looks wrong in dark
   mode, the fix is a token.
4. **The twelve principles in §3 are rules,** not guidelines. Each screen spec says how it applies them.
5. **No feature is dropped.** Every feature today's screen has stays. Anything new is marked **NEW** in the specs
   and gets its own issue.
6. **No third-party UI library or new dependency** without approval. Our own foundation CSS is the design system.
7. **Every user-facing string** goes in `translations/en-us.json`.
8. **Check it in the browser,** at 1440px, 820px and 390px, light and dark, against the screen's spec images.

## 3. Principles

1. **The layout never jumps.** Anything that appears after the page loads floats above the content: toasts,
   notifications, menus, panels, the timezone prompt. Skeletons hold the final size. Room is reserved for
   validation messages. Images and avatars have fixed sizes.
   *Do:* toasts float. *Don't:* a banner that pushes the page down.
2. **Text always fits.** Anything a user typed wraps anywhere (`overflow-wrap: anywhere`): titles, comments,
   field values, URLs, branch names. Text areas grow with their content. Only interface labels in fixed slots
   (breadcrumb, project switcher, table headers, sidebar entries, tabs) may cut off with "…", and then the full text
   is in a tooltip or `title`.
   *Do:* a 200-character subject wraps. *Don't:* a long URL widening a table past the screen.
3. **A modal scrolls with the whole page.** The backdrop is the scroll container; the modal is as tall as its
   content; the page behind is locked. On phones a modal is full screen with its actions fixed at the bottom.
   Esc, × and Cancel always close; clicking the backdrop closes only when nothing has been typed.
   *Don't:* a fixed-height modal with its own inner scrollbar.
4. **One overlay at a time.** Opening a menu, panel or popup closes any other. Esc closes it and focus returns to
   the control that opened it. Exception: a picker inside a modal renders in place, inside the modal.
5. **Every value comes from a token** (rule 2). Corner rounding is one token per role; dark mode is a second set.
6. **One shell.** The header says where you are (project switcher, then the page); the sidebar holds
   destinations. List, detail and form layouts are shared, never rebuilt per page.
7. **Content first.** Neutral surfaces, one accent colour (crimson). Colour only where it means something:
   status, priority, danger, selection. A status always shows a word, never colour alone.
8. **Phones rearrange the same screens.** Tables become cards, the sidebar becomes a drawer, list-and-detail
   shows one pane with a back button, side boxes move below, main actions stay fixed at the bottom. Tap targets
   are at least 44px on phones. No separate phone-only screens.
9. **Each region has one scroll area.** The page scrolls unless a region needs its own (board lanes, gantt
   timeline, docs page tree, split-view panes). Table headers and form actions stay visible. Never a scroll area
   inside another that scrolls the same way.
10. **Every list has four states,** each designed: loaded, loading (a skeleton of the same shape), empty with a
    next step, error with a retry.
11. **Feedback stays close to the action.** Field errors inline under the field, successes as a toast,
    ongoing conditions as a floating banner. Destructive actions confirm; the worst ones make you type the name.
12. **No features dropped** (rule 5).

## 4. Tokens

Tokens live in `app/styles/settings/tokens.scss` (layer `settings`), as today. Phase 4 adds the semantic tokens
below, points the existing semantic tokens at the new values, and adds a `[data-theme="dark"]` block (plus
`prefers-color-scheme` when the user hasn't chosen). The raw palette and naming rules of the current design
system §4a stay: a new colour gets a palette token by the naming formula, and the semantic token is a `var()` of it.

Names: the **Token** column is the name to use in code. The **Canvas** column is the short name in the canvas
source, for cross-reference only.

### 4.1 Surfaces, text, accent

| Token | Canvas | Light | Dark | Use |
|---|---|---|---|---|
| `--p4m-color-surface-page` | `--bg` | `#F6F6F7` | `#0F0F12` | Page background |
| `--p4m-color-surface` | `--surface` | `#FFFFFF` | `#17171B` | Cards, header, menus, modals |
| `--p4m-color-surface-muted` | `--surface2` | `#FAFAFB` | `#1B1B20` | Sidebar, card side columns, table header |
| `--p4m-color-surface-hover` | `--hover` | `#F0F0F3` | `#24242A` | Hover rows, chips, ghost buttons |
| `--p4m-color-border` | `--border` | `#E4E4E8` | `#2A2A31` | Box and table borders, dividers (decorative, 1.27:1 on white) |
| `--p4m-color-border-strong` | `--border2` | `#CFCFD6` | `#3A3A43` | Dashed add buttons, inactive toggles, keyboard hints |
| `--p4m-color-skeleton` | – | `#E9ECEF` | `#24242A` | Skeleton loader blocks (`AppUi::Skeleton::*`) |
| `--p4m-color-skeleton-highlight` | – | `#F5F6F7` | `#2A2A31` | Skeleton shimmer highlight |
| `--p4m-color-border-control` | new | `#85858F` | `#6B6B75` | Edge of inputs, selects, checkboxes, search and default buttons: 3.6:1 on white and 3.5:1 on the dark surface (§11) |
| `--p4m-color-text` | `--text` | `#18181B` | `#ECECF0` | Body text |
| `--p4m-color-text-muted` | `--muted` | `#55555F` | `#A6A6B0` | Secondary text, icons |
| `--p4m-color-text-faint` | `--faint` | `#6B6B75` | `#9494A0` | Meta text, placeholders, captions (still 4.5:1 on surface) |
| `--p4m-color-brand` | `--accent` | `#B3244F` | `#C2335D` | Primary buttons, focus, selection, active tab |
| `--p4m-color-brand-hover` | `--accent-h` | `#9C1F45` | `#D0446E` | Link hover. The primary button darkens `brand` itself (see `on-brand`) |
| `--p4m-color-brand-subtle` | `--accent-soft` | `#FBEAF0` | `#3A1624` | Selected row/nav, unread, code chip |
| `--p4m-color-brand-text` | `--accent-text` | `#9C1F45` | `#F08AA8` | Crimson text on surfaces |
| `--p4m-color-on-brand` | new | `#FFFFFF` | `#FFFFFF` | Label and icon on a solid brand fill (6.4:1 rest, 7.8:1 hover light; 5.4:1 rest, 6.3:1 hover dark). Never `brand-text` on a brand fill |
| `--p4m-color-on-danger` | new | `#FFFFFF` | `#0F0F12` | Label and icon on a solid danger fill (6.6:1 light, 9.5:1 dark) |
| `--p4m-color-brand-strong` | `--plum` | `#6D28D9` | `#BBA0F6` | Agents, milestones (plum role) |
| `--p4m-color-link` | `--link` | `#1B6FA8` | `#6CB4E8` | Links |

### 4.2 Status and feedback (always a pair: text colour on its tint)

| Token pair | Canvas | Light text / tint | Dark text / tint | Use |
|---|---|---|---|---|
| `--p4m-color-status-new` / `-new-bg` | `--s-new` | `#2563C9` / `#EAF1FD` | `#86ACF2` / `#1A2740` | New |
| `--p4m-color-status-pending` / `-bg` | `--s-pend` | `#8A5600` / `#FDF3E3` | `#E2AA4E` / `#33260F` | Pending |
| `--p4m-color-status-in-progress` / `-bg` | `--s-prog` | `#B3244F` / `#FBEAF0` | `#F08AA8` / `#3A1624` | In Progress |
| `--p4m-color-status-feedback` / `-bg` | `--s-fb` | `#6D28D9` / `#F1ECFD` | `#BBA0F6` / `#271D3D` | Feedback |
| `--p4m-color-status-in-review` / `-bg` | `--s-rev` | `#0E6F78` / `#E2F3F4` | `#5CC6CF` / `#11302F` | In Review |
| `--p4m-color-status-done` / `-bg` | `--s-done` | `#1A6E44` / `#E5F3EB` | `#62CC90` / `#12301F` | Done |
| `--p4m-color-status-deferred` / `-bg` | `--s-def` | `#55555F` / `#EFEFF2` | `#A6A6B0` / `#26262C` | Deferred, Closed, unknown |
| `--p4m-color-danger` / `-bg` | `--s-danger` | `#B42318` / `#FDECEA` | `#F59A8F` / `#3A1714` | Errors, destructive actions |
| `--p4m-color-warning` / `-bg` | `--s-warn` | `#8A5600` / `#FDF3E3` | `#E2AA4E` / `#33260F` | Warnings, conflicts |
| `--p4m-color-success` / `-bg` | `--s-ok` | `#1A6E44` / `#E5F3EB` | `#62CC90` / `#12301F` | Success |
| `--p4m-color-info` / `-bg` | `--s-info` | `#1B6FA8` / `#E8F2FA` | `#6CB4E8` / `#14283A` | Information |

Every text/tint pair meets 4.5:1. Statuses are drawn only by `AppUi::StatusLabel`. Gantt bars keep their own,
stronger `--p4m-gantt-bar-*` tokens with white labels at 4.5:1 (the existing test stays). `--p4m-color-error`
becomes an alias of `--p4m-color-danger`.

### 4.3 Type

| Token | Value | Use |
|---|---|---|
| `--p4m-font-family` | `Inter, system-ui, sans-serif` (D2) | Everything |
| `--p4m-font-family-mono` | `ui-monospace, Consolas, monospace` | Queries, masks, code, keyboard hints |
| `--p4m-font-size-page-title` | 28px / 650 | Page head title |
| `--p4m-font-size-title` | 22px / 650 | Record title (issue subject, project name) |
| `--p4m-font-size-section` | 16px / 600 | Card titles on detail pages |
| `--p4m-font-size-body` | 14px / 400, line height 1.45 | Body |
| `--p4m-font-size-small` | 13px | Meta, table secondary text, buttons `sm` |
| `--p4m-font-size-caption` | 12px / 500 | Captions, counts, field messages; uppercase only for section labels inside panels |

Numbers that line up (counts, dates, estimates, issue numbers) use `font-variant-numeric: tabular-nums`.

### 4.4 Space

`--p4m-space-N` is N pixels (`0.Nrem` under the 10px root): `--p4m-space-8` is 8px and `--p4m-space-2` is 2px. The tokens are named by pixels, not by step.
Components use the steps 4, 8, 12, 16, 20, 24 and 32 (`--p4m-space-4`, `-8`, `-12`, `-16`, `-20`, `-24`, `-32`). Page padding 24px (16px on phones),
card padding 16px, gap between cards 20px, table cell 8px 12px.

### 4.5 Radius (D1)

| Token | Rounded | Square |
|---|---|---|
| `--p4m-radius-card` | 8px | 0 |
| `--p4m-radius-control` | 6px | 0 |
| `--p4m-radius-pill` | 999px | 0 |
| `--p4m-radius-round` | 50% (avatars, status dots, toggle knobs) | 50% |

### 4.6 Shadow (D4)

| Token | Value | Use |
|---|---|---|
| `--p4m-shadow-1` | `0 1px 2px rgba(0,0,0,.06)` | Raised controls (rare) |
| `--p4m-shadow-2` | `0 12px 32px rgba(0,0,0,.14)` | Menus, popovers, toasts, floating quick view |
| `--p4m-shadow-3` | `0 24px 60px rgba(0,0,0,.3)` | Modals |

Cards are flat (border, no shadow).

### 4.7 Layers

The existing tokens, in this order: `--p4m-z-sticky` (sticky headers, form action bars) → `--p4m-z-dropdown`
(selects, header menus) → `--p4m-z-dropdown-menu` (`AppUi::Dropdown` menus, above sticky bars) →
`--p4m-z-drawer` (phone sidebar, docked panels) → `--p4m-z-modal-backdrop` /
`--p4m-z-modal` → `--p4m-z-dropdown-raised` (the floating side panel: quick view, calendar day panel) →
`--p4m-z-toast` (toasts, banners) → `--p4m-z-tooltip`. The floating side panel starts below the app header (its inset,
not its layer) and sits above the page's toolbars and search menus; `AppUi::Modal` is a native `<dialog>` in the top
layer, so modals still cover it. Never a raw number.

### 4.8 Sizes and breakpoints

| Token / variable | Value | Use |
|---|---|---|
| `--p4m-tap` | 34px desktop, 44px at ≤860px | Height of buttons, inputs, menu rows, nav items |
| `--p4m-tap-sm` | 28px desktop, 36px at ≤860px (with a 44px hit area) | Small buttons in toolbars, dense rows and cards |
| `$p4m-bp-phone` | 600px | One column; tables become cards |
| `$p4m-bp-tablet` | 860px | Sidebar becomes a drawer; side boxes move below; tap targets 44px |
| `$p4m-bp-laptop` | 1180px | Two-column splits collapse to one |
| Page width | 1360px max (`--p4m-page-width`), none (`--wide`: board, gantt, calendar, ideas, conversations, people, docs, project overview, issue detail, roles), 1040px (`--narrow`, `--p4m-page-width-narrow`: forms, settings) | The page root's `app-layouts-application-content__page` modifiers, chosen from the route name ([Page head](components/page-head.md#page-container)) |
| Sidebar | 240px, collapsed 56px | |

Breakpoints are Sass variables in `settings/` and used through the `respond-below($bp)` mixin. Components that
live in containers of varying width (data table, card header, quick view) use **container queries** rather than
viewport breakpoints.

### 4.9 Motion

`--p4m-duration-fast` 120ms (hover, focus), `--p4m-duration` 200ms (menus, drawers, panels), `--p4m-duration-pulse` 2.4s (the sign-in logo pulse, one slow ambient cycle). Respect
`prefers-reduced-motion`: no movement, only opacity (ambient loops stop).

## 5. Shell

Full spec and images: [Shell screen](screens/shell/shell.md), [Header](components/header.md),
[Sidebar](components/sidebar.md).

- **Header** (56px, surface, bottom border), left to right: phone menu button; **project switcher**
  (`AppLayouts::ProjectSwitcher`; logo chip + project name, a code chip on phones; "No project" when none);
  **breadcrumb** of the current page without the project (project pages drop "Projects › A Prometheus");
  **global search** (centred, up to 440px, `/` focuses it; a full-width row on phones); **New ▾** menu;
  theme toggle; notifications bell with unread dot (opens the notifications panel); account avatar with status
  dot (account menu: profile, theme on phones, sign out).
- **Sidebar** (240px, muted surface): brand; **Workspace** group (Dashboard, Projects); **Project** group headed
  by the selected project's code (Issues, Task board, Gantt, Calendar, Docs, Threads, Ideas; disabled until a
  project is selected); **Admin** group by ACL (Workflows, Agents, Settings, Developer). The `Navigation`
  metadata (`app/utils/metadata/metadata.js`) has no Overview, Calendar, Docs, Agents or Workflows entries today
  (the current design system §2 lists Agents and Workflows, but the metadata doesn't): adding them is part of the
  shell issue. Active item: surface
  background with a border and a crimson icon. Collapses to a 56px icon strip; on ≤860px it is a drawer over a
  scrim that closes on navigation.
- **Notifications panel** floats over the right edge (380px, full height), grouped by day, with Mark all read.
- **Footer**: copyright left, Report an issue right.
- **Page head** (`PageHead`): title (wraps), optional meta line, actions on the right (on phones they stay on the
  title row, right-aligned, and wrap to the next line only when they don't fit).

## 6. Page patterns

| Pattern | Layout | Screens |
|---|---|---|
| **List** | Page head; one card with list toolbar (search, filters as chips, saved searches), data table, pager. Rows open a detail page or the quick view | [Issues](screens/issues/issue-list.md), [Projects](screens/home/projects.md), [Users](screens/admin/users.md), [Agents](screens/ws/agents.md), [Workflows](screens/ws/workflows.md) |
| **Detail** | Record card (title, status, facts) + related cards in the main column; side column (340px) of small cards (people, dates, links, files). Side column moves below at ≤1180px | [Issue detail](screens/issues/issue-detail.md), [Project overview](screens/home/project-overview.md), [User detail](screens/admin/user-detail.md), [Agent detail](screens/ws/agent-detail.md) |
| **Form** | `page narrow`; form card(s) in one column with sections; side cards for people/parent; actions in a sticky bar at the bottom of the form (fixed on phones). Create and edit share one template | [Issue create](screens/issues/issue-create.md), [Issue edit](screens/issues/issue-edit.md), [Form states](screens/issues/issue-form-states.md), [Project create](screens/home/project-create.md), [User create](screens/admin/user-create.md), [Agent create](screens/ws/agent-create.md) |
| **List + detail** | `AppUi::SplitView`: list pane, detail pane, optional info pane; collapse, resize, expand. Phones show one pane with a back button | [Threads](screens/collab/threads.md), [Ideas](screens/collab/ideas.md), [Docs](screens/collab/docs.md), [Roles](screens/admin/roles.md) |
| **Board / timeline** | `page wide`; tabs (milestones / views), toolbar, a region with its own horizontal scroll; the issue quick view opens beside it | [Task board](screens/issues/task-board.md), [Gantt](screens/issues/gantt.md), [Calendar](screens/issues/calendar.md) |
| **Dashboard** | Stat tiles, then a grid of cards, each one widget | [Dashboard](screens/home/dashboard.md), [Workspace](screens/ws/workspace.md) |
| **Settings** | Side navigation (tabs on phones) + one form card per section | [Settings](screens/admin/settings.md) |
| **Plain** | No shell; a centred 420px card | [Sign in](screens/shell/sign-in.md), [Reset password](screens/shell/reset-password.md), [Not found](screens/shell/not-found.md), [Access denied](screens/shell/access-denied.md) |

Project pages render no own header, breadcrumb or page frame beyond the page head: the shell provides them.

## 7. Responsive rules

- **≤1180px:** two-column splits stack (side column below main).
- **≤860px:** sidebar becomes a drawer; header wraps (search on its own row); `--p4m-tap` becomes 44px; modals
  open full screen with actions fixed at the bottom; split views show one pane at a time.
- **≤600px:** tables become stacked cards (checkbox left, actions top-right, the main column as the card title,
  `lo` columns hidden; group headings span the width); form actions fixed at the bottom; page padding 16px.
- **Tablet (601–860px)** is checked on the key screens (shell, issue list, issue detail, issue create, task board,
  gantt); the others follow the same rules.
- Wide regions that must scroll sideways (board lanes, gantt, calendar) scroll inside their region; the page itself
  never scrolls sideways at any width.

Details: [Tables on phones](patterns/tables-on-phones.md).

## 8. Overlays and feedback

| Need | Use | Pattern |
|---|---|---|
| Focused task, form | `AppUi::Modal` (`@size` sm/md/lg/xl) | [Overlays and modals](patterns/overlays-and-modals.md) |
| Destructive confirm | `AppUi::Modal @tone="danger"`; type-the-name for workspaces, projects, roles in use | same |
| Menu, select list, picker | `AppUi::Dropdown`, `AppUi::Select`, anchored popovers | [Anchored popovers](patterns/anchored-popovers.md) |
| Look at an issue without leaving the board, gantt or list | `Issue::QuickView` | [Issue quick view](patterns/issue-quick-view.md) |
| Brief success, undo | `AppUi::Toast` | [Floating feedback](patterns/floating-feedback.md) |
| Ongoing condition (timezone, offline, read-only) | `AppUi::Banner` (floats) | same |
| Inline explanation | `.callout` (static, part of the page) | same |
| Field help | Info icon next to the label with a tooltip; never helper text under the field | [Forms and validation](patterns/forms-and-validation.md) |

## 9. Forms

Full rules: [Forms and validation](patterns/forms-and-validation.md).

- `FormFields::*` only; a select is `FormFields::FieldRelate`. Labels above the field, required marked `*`.
- Field help is an **info icon with a tooltip** next to the label. No helper text under fields.
- A length counter, when a field has a limit, sits at the right end of the label row.
- Validation: on blur, then on every change once shown; on submit, all errors show and focus moves to the first.
  The message replaces the reserved line under the field (no jump). Server errors map to their field; others show
  in a banner at the top of the form.
- Masks (duration, dates) show their fixed parts as a ghost and accept only valid characters.
- Pass `@data-field` and `@aclContext` as today, so field-level ACL keeps working.

## 10. Content robustness

| Content | Rule |
|---|---|
| User text (subjects, names, comments, values, URLs) | Wraps anywhere; never truncated in a detail view; clamped to 2–3 lines in cards and lists with the full text on the detail page or in `title` |
| Interface labels in fixed slots | Ellipsis + tooltip with the full text |
| Table cells | Only the main column wraps (min 220px); dates, numbers, statuses never wrap; secondary (`lo`) columns hide first as the container narrows; the table scrolls sideways only as a last resort, inside its card |
| Numbers | Tabular; large counts abbreviated (1.2k) with the exact value in `title` |
| Avatars | Fixed size from `AppUi::Avatar @size`; initials when no picture; stacks show +N |
| Empty values | "—" in tables and facts, never blank |
| Many items | Pager or "load more"; chips and tags wrap, with +N when clamped |
| Loading | Skeleton of the same shape and height (`AppUi::Skeleton::*`) |
| Errors | Error state with a retry inside the region that failed; the rest of the page stays usable |
| Permissions | Hide what the user can never do; disable with a tooltip what they can't do now |

Each component page has a "When it goes wrong" table with its own cases.

## 11. Accessibility

- Contrast 4.5:1 for text (3:1 for large text and UI boundaries), in both themes.
- Control edges (inputs, selects, checkboxes, default buttons) use `--p4m-color-border-control`, which is at least 3:1 in both themes; `--p4m-color-border` stays for dividers and box edges.
- Visible focus ring on every interactive element: 2px `--p4m-color-brand` outline, 2px offset.
- Icon-only buttons carry `aria-label`; decorative icons are `aria-hidden`.
- Status, priority and conflicts are never colour alone (word or icon + text).
- Overlays: focus moves in, is trapped in modals, returns to the trigger; Esc closes.
- Split view handles are `role="separator"` with keyboard resize (arrows 16px, Home/End, Enter collapses).
- Tap targets 44px on phones; nothing that needs hover to be discovered on touch.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`.

## 12. Icons, tooltips, dropdowns, avatars, dates (carried over)

- **Icons** are `<AppUi::Icon @name="plus" />` only; never hand-written icon markup or icon class strings in JS.
  The set behind it is the own SVG set (D3).
- **Tooltips** are the `{{tooltip}}` modifier (plain text, translated); rich ones `{{initialize-tooltip}}`. No
  `data-toggle`.
- **Dropdowns** are `AppUi::Dropdown` or `{{dropdown-toggle}}`; no Bootstrap/AdminLTE JS or jQuery plugins.
- **Avatars:** every user or agent picture is `AppUi::Avatar` with a standard `@size` (`xs` 20, `s` 30, `m` 40, `ml` 64,
  `l` 96); agents carry a small robot badge. Never size it with your own CSS.
- **Statuses** render with `AppUi::StatusLabel`; priority with `AppUi::PriorityIcon` (icon + word).
- **Dates** use the `utils/date` formats: `13 Oct '26` in tables, `13th Oct '26` in details, `2 minutes ago`
  in activity; full timestamp in `title`.
- **Translation limits:** `app/utils/intl/message-format.js` supports only `{arg}`, `plural` and `select`;
  extend it before using anything else.

## 13. Composing views from components (carried over)

- **R1 Rule of three.** Extract a shared component only when the same markup and behaviour exists in 3+ places.
- **R2 Blocks before arguments.** Variable content is a named block or a yielded contextual component; more than
  ~10 args triggers a design review.
- **R3 Data in, events out.** Components take records, descriptors and callbacks; they never inject a
  controller or load route data. Services for cross-cutting concerns only.
- **R4 Change only with a benefit.** In Phase 4 every screen is being changed, so every screen moves onto the
  components as it is restyled.
- **R5 Test selectors are `data-test-*` only;** CSS and app JS never use them.
- **R6 Ship the whole set.** A new or changed shared component ships with its ui-docs page, contract manifest,
  Component Library entry and integration tests.
- **R7 Where components live.** Generic UI in `app-ui/`, domain UI in `<domain>/`; no new top-level components.

## 14. Developer Component Library

The in-app library (`/app/developer/components`, `Developer::*`, registry in
`app/utils/developer/component-registry.js`) stays the live reference and is restyled with everything else. Each
component in [`components/`](components/README.md) that is stable or new gets an entry when its Phase 4 issue
lands (registry entry, demo in `components/developer/demos/`, `public/ui-docs/<name>.md`, manifest, tests). The
canvas library cards are the target for those entries: the same options, states and edge cases.

## 15. Prototypes

Prototypes of features still being designed live in [`prototypes/<feature>/`](prototypes/), as today. A
prototype decides layout, content and flow; this file and the components decide how it is built.

## 16. Checklist for every Phase 4 UI change

- [ ] Built from `components/` and `patterns/`; nothing hand-rolled; a new component was agreed first
- [ ] Matches its screen spec at 1440 / 820 / 390px, light and dark
- [ ] Tokens only: no hex, raw z-index or raw radius; no component-level dark styles
- [ ] Styles in the right layer and scope ([scss-architecture.md](scss-architecture.md)); no `!important` outside `vendor/`
- [ ] The four list states and the screen's own states exist; skeleton matches the loaded shape
- [ ] Long text, empty values and narrow widths tried (the "Edge cases" in the screen spec)
- [ ] Overlays float, one at a time, Esc and focus return work; modals scroll with the page
- [ ] Forms: info-icon help, reserved error line, validation timing, `@data-field` / `@aclContext`
- [ ] Keyboard and screen reader: focus ring, labels on icon buttons, no colour-only meaning
- [ ] Strings in `translations/en-us.json`; `data-test-*` selectors; acceptance tests pass
- [ ] Before/after screenshots (desktop and phone, light and dark) in the PR
- [ ] Every feature of today's screen still there; anything new has its own issue
- [ ] Every gap listed in the screen spec's "Change from today" is kept
- [ ] The component page, the ui-docs entry and the Component Library entry are updated (R6)
- [ ] No new `!important`, bare generic class or stacked variant (`.box.box-primary`) in touched files, and the `!important` count of each touched file is lower
- [ ] No old (Bootstrap/AdminLTE) class names: the `p4m/no-compat-classes` lint rule reports them (§17)

## 17. Old class names (banned)

The Bootstrap 3 / AdminLTE 2 class names below are banned. The template-lint rule `p4m/no-compat-classes` reports every
one as an error (see [`docs/ci/lint.md`](../ci/lint.md#our-own-rules)); reuse a component: `AppUi::Box`, `AppUi::Button`,
`AppUi::Tabs`, `AppUi::DataTable`, `AppUi::Modal`, `AppUi::Dropdown`, `AppUi::StatusLabel`, `FormFields::*` (section 9).
The list lives in `lib/template-lint/compat-classes.mjs`; a test keeps this table in step with it.

| Group | Deprecated classes |
|---|---|
| `_grid.scss` | `.clearfix`, `.col-lg-10`, `.col-md-1`, `.col-md-2`, `.col-md-3`, `.col-md-4`, `.col-md-5`, `.col-md-6`, `.col-md-7`, `.col-md-8`, `.col-md-9`, `.col-md-10`, `.col-md-12`, `.col-md-pull-4`, `.col-md-push-8`, `.col-sm-1`, `.col-sm-2`, `.col-sm-3`, `.col-sm-4`, `.col-sm-6`, `.col-sm-10`, `.col-sm-12`, `.col-sm-pull-1`, `.col-sm-push-8`, `.col-xs-1`, `.col-xs-2`, `.col-xs-3`, `.col-xs-6`, `.col-xs-9`, `.col-xs-10`, `.col-xs-12`, `.hidden-sm`, `.hidden-xs`, `.row`, `.visible-xs-inline` |
| `components/_box.scss` | `.box`, `.box-body`, `.box-danger`, `.box-default`, `.box-footer`, `.box-header`, `.box-info`, `.box-primary`, `.box-solid`, `.box-success`, `.box-title`, `.box-tools`, `.box-warning`, `.btn-box-tool`, `.collapsed-box`, `.overlay`, `.with-border` |
| `components/_buttons.scss` | `.btn`, `.btn-block`, `.btn-danger`, `.btn-default`, `.btn-flat`, `.btn-group`, `.btn-group-sm`, `.btn-group-xs`, `.btn-link`, `.btn-primary`, `.btn-sm`, `.btn-success`, `.btn-xs` |
| `components/_forms.scss` | `.checkbox`, `.checkbox-inline`, `.checkbox-primary`, `.form-control`, `.form-control-feedback`, `.form-group`, `.form-inline`, `.has-feedback`, `.help-block`, `.icheck`, `.input-group`, `.input-group-addon`, `.input-group-btn`, `.input-sm` |
| `components/_tables.scss` | `.table`, `.table-bordered`, `.table-condensed`, `.table-hover`, `.table-responsive`, `.table-striped` |
| `components/_labels.scss` | `.alert`, `.alert-danger`, `.alert-warning`, `.badge`, `.callout`, `.callout-danger`, `.callout-info`, `.callout-success`, `.callout-warning`, `.info-box`, `.info-box-content`, `.info-box-icon`, `.info-box-number`, `.info-box-text`, `.label`, `.label-danger`, `.label-default`, `.label-info`, `.label-primary`, `.label-success`, `.label-warning`, `.progress`, `.progress-bar`, `.progress-description` |
| `components/_nav.scss` | `.breadcrumb`, `.nav`, `.nav-divider`, `.nav-pills`, `.nav-stacked`, `.nav-tabs`, `.nav-tabs-custom`, `.pagination`, `.tab-content`, `.tab-pane` |
| `components/_dropdown.scss` | `.divider`, `.dropdown`, `.dropdown-header`, `.dropdown-menu`, `.dropdown-menu-right`, `.dropdown-toggle` |
| `components/_utilities.scss` | `.bg-aqua`, `.bg-blue`, `.bg-gray`, `.bg-green`, `.bg-orange`, `.bg-primary`, `.bg-purple`, `.bg-red`, `.bg-yellow`, `.caret`, `.close`, `.hidden`, `.img-responsive`, `.lead`, `.list-inline`, `.list-unstyled`, `.margin-bottom`, `.no-padding`, `.pull-left`, `.pull-right`, `.small`, `.text-aqua`, `.text-bold`, `.text-center`, `.text-danger`, `.text-green`, `.text-info`, `.text-muted`, `.text-red`, `.text-right`, `.text-success`, `.text-teal`, `.text-warning`, `.text-yellow`, `.uppercase` |
| `components/_widgets.scss` | `.error-content`, `.error-page`, `.login-box`, `.login-box-body`, `.login-box-msg`, `.login-logo`, `.product-list-in-box`, `.products-list`, `.time-label`, `.timeline`, `.timeline-body`, `.timeline-header`, `.timeline-item`, `.user-block`, `.users-list`, `.users-list-date`, `.users-list-name` |
| `_third-party.scss` | `.glyphicon`, `.glyphicon-envelope`, `.glyphicon-lock` |

Not in the list: the app shell (`shell/`) and base styles (`base/`, `.sr-only`), which are rendered once or aren't
compatibility classes; the state classes `active`, `disabled`, `open` and `show`, which our own components toggle. Existing toggles stay until their component is rebuilt; new code uses the is-* state classes (scss-architecture §3);
generic words AdminLTE styles only inside its widgets (`description`, `headline`, `image`, `item`, `name`, `time`,
`username`), which module styles use too. Font Awesome (`fa`) and ionicons (`ion`) are gone: their classes are errors.
