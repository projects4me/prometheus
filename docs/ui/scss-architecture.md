# SCSS architecture (Phase 4)

> **In force (Phase 4).** Replaces §11 "Where styles go" of the earlier design system (aprom-5109).

Phase 3b (aprom-5078 and its children) already put every stylesheet into cascade layers. Phase 4 keeps that
structure, fills the `components/` layer with the new components, moves the theme into `settings/`, and deletes
`legacy/` once nothing uses it. This file is the rulebook for where a rule goes.

## 1. Layers

`app/styles/app.scss` declares the order and imports one `_index.scss` per layer; nothing else.

```scss
@layer settings, base, vendor, legacy, layout, components, modules, pages, utilities;
```

A later layer wins whatever the selector's specificity. Inside a layer, specificity and source order decide.

| Layer (folder) | Holds | Scoping rule | Phase 4 change |
|---|---|---|---|
| `settings/` | `tokens.scss` (light and dark values), `variables.scss` (breakpoints, shell widths), `mixins.scss` | No CSS output except the token blocks | Add the v2 semantic tokens, the `[data-theme="dark"]` block, breakpoint variables and the `respond-below` / `container` mixins |
| `base/` | Reset, typography, links, focus ring, animations | Element selectors only | Font family and sizes from the type tokens; `overflow-wrap: anywhere` for user content containers; `:focus-visible` ring |
| `vendor/` | Third-party CSS and our overrides (power-select, tippy, Toast UI editor, Messenger, pace, twemoji) | The library's own classes | Restyle the overrides with tokens; Messenger goes when `AppUi::Toast` lands |
| `legacy/` | The Bootstrap/AdminLTE compatibility classes and grid | As today | **Shrinks to nothing.** Every Phase 4 component issue removes the legacy classes it replaces; the last issue deletes the folder and its layer |
| `layout/` | The app shell: header, sidebar, content frame, footer, page container (`app-layouts-application-content__page` and its `--wide` / `--narrow` modifiers, `layout/page-container.scss`), page head | Shell classes only | Rebuilt to the v2 shell |
| `components/` | One file per component, mirroring `app/components/` | The component's root class only | One file per component in [`components/`](components/README.md) |
| `modules/` | Declarations shared by two or more pages of one module | Under the module class | Shrinks as pages move onto components |
| `pages/<module>/` | Styles one page needs | Under the page's root class | Shrinks the same way |
| `utilities/` | Single-purpose helpers (`.sr-only`, `.u-truncate`, `.u-num`) | One class, one job | Replaces the deprecated legacy utilities that are still needed |

`custom/styles` (deployment customisations) stays unlayered and last, so it still wins.

## 2. Where a new rule goes

1. Is it a value? → a token in `settings/tokens.scss` (both themes).
2. Is it part of a component's look? → `components/<group>/<name>.scss`, under the component's root class. This is
   almost always the answer in Phase 4.
3. Is it how the shell frames pages? → `layout/`.
4. Is it shared by two or more pages of one module and not a component? → `modules/<module>.scss`.
5. Only one page? → `pages/<module>/<page>.scss`, under that page's root class.
6. A one-job helper used across modules? → `utilities/`.

Never add a file outside the layers, never add to `legacy/`, never add `!important` outside `vendor/`.

`!important` reverses the layer order (an `!important` in an earlier layer beats one in a later layer), so never use it to fix
ordering: fix the layer, or raise the specificity inside the right layer. Third-party overrides are the one case,
and they live only in `vendor/`.

## 3. Naming

| Part | Form | Example |
|---|---|---|
| Root | The component's path in kebab case | `AppUi::SplitView` → `.app-ui-split-view` |
| Part | `root__part` | `.app-ui-split-view__pane` |
| Variant | `root--variant` on the root | `.app-ui-box--primary` |
| State | `is-*` from the shared list: `is-open`, `is-active`, `is-selected`, `is-disabled`, `is-loading`, `is-pinned` | `.app-ui-tabs__tab.is-active` |

Two bans: **bare generic classes** (`.active`, `.selected`, `.open`, `.side`, `.empty`, `.opt`, `.main`, `.search`,
`.header`) and **stacked variants** (`.box.box-primary`: a variant is `--name` on the root, never two classes that
must meet). **Convert when rebuilt, never in bulk:** an existing class is renamed only in an issue that rebuilds
the component or screen that uses it.

- **Component root class** = the component's path in kebab case: `AppUi::SplitView` → `.app-ui-split-view`,
  `Issue::QuickView` → `.issue-quick-view`. Inner elements use the root as prefix (`.app-ui-split-view__pane`)
  or are scoped under it. Short generic class names (`.side`, `.empty`, `.opt`, `.main`, `.search`, `.header`)
  are **not allowed** as bare selectors: in the canvas each of `.opt`, `.empty` and `.side` clashed with another
  component and broke a layout. A modifier is `--name` on the root (`.app-ui-box--primary`) or a state class from
  the shared list (`is-open`, `is-active`, `is-selected`, `is-disabled`, `is-loading`, `is-pinned`).
- **Page root class**: every route's top-level element carries its page class (`page-issue-detail`), set in one
  place from the route name, not by hand in each template. Today only some templates have a root class (earlier
  design system §11); the route-derived class comes with the Phase 4 shell issue. Page files scope under it.
- **Module class**: the module's root (`.module-issue`), as today.
- **State from data attributes** is fine for styling (`[data-issue="4752"]` is not; `[aria-selected="true"]`,
  `[data-state="open"]` are). Never style `data-test-*`.

## 4. Theming

- Light values in `:root`, dark values in `:root[data-theme="dark"]`, and the same dark values in
  `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { … } }`. `color-scheme` is set on both.
- The `corners` decision (D1) is three tokens. Never write a radius value in a component.
- Components never branch on the theme. If something needs a different colour in dark mode, it needs its own
  semantic token.

## 5. Responsive

- Viewport breakpoints only in `layout/` and page files, through `@include respond-below($p4m-bp-tablet)`.
- Components that sit in containers of varying width use container queries: the component's root sets
  `container-type: inline-size` and its rules use `@container (max-width: …)`. Examples: the data table hides `lo`
  columns, the card header wraps its tools, the quick view switches to its narrow layout.
- `--p4m-tap` changes at the tablet breakpoint in `base/`; components size controls with it.

## 6. Overlays and layering

- `z-index` only from the `--p4m-z-*` tokens.
- Popovers inside scroll containers use CSS anchor positioning (`anchor-name` / `position-anchor`, with a clamped
  fallback), so they are not clipped and don't force `overflow: visible` on the container (see
  [Anchored popovers](patterns/anchored-popovers.md)).
- Modals use the native `<dialog>` (as `AppUi::Modal` does today); the backdrop is the scroll container.

## 7. Sass

- `@import` is deprecated in Dart Sass; `dev` has Sass 1.105, which supports `@use`/`@forward`. New Phase 4 files
  are written to work under `@use` (no reliance on globals leaking between files); switching the imports is its own
  issue (Phase 3b item 11).
- No Sass colour functions; mixins may take tokens but don't compute colours.

## 8. Guards

The CI style check from Phase 3b (files outside layers, `!important` outside `vendor/`, hex colours, new
`legacy/` files) stays. Phase 4 adds to it:

- raw `z-index` numbers and raw `border-radius` values in our files;
- bare generic class selectors from the list in §3;
- the template-lint rule `p4m/no-compat-classes` moves each legacy class from `warn` to `error` once its
  replacement component has landed (`lib/template-lint/compat-classes.mjs`);
- the **`!important` ratchet**: the count in each file may only go down, and an issue removes the ones in the files
  it rebuilds. Today there are 87 occurrences of the string in `app/styles/`: 67 lines in `legacy/` and 6 in `vendor/`
  (63 and 5 declarations, the rest comments), and 14 comments elsewhere (the declarations outside those two layers
  were removed by aprom-5105 and the Phase 3b issues before it); the check allows declarations only in `legacy/` and
  `vendor/`.

These guards are in force (aprom-5112): `npm run lint:styles` runs them in CI through `scripts/style-guards.mjs`.
Today's hits of each (bare generic classes, stacked variants, raw `z-index`, raw `border-radius`, `!important`) are
recorded per file in `scripts/style-guards.json`, which may only shrink; a new hit fails the build. `0`, `50%` and the
CSS-wide keywords are allowed for `border-radius`, `auto` and the keywords for `z-index`. How to lower the record and
what each guard sees: [docs/ci/lint.md, "Phase 4 guards"](../ci/lint.md#phase-4-guards).

## 9. Who owns which file (parallel Phase 4 component issues)

Component issues of migration step 5 and 6 run in parallel, so each edits only the files it owns here (aprom-5113).
The only shared files are `components/_index.scss`, `components/_phase4.scss` and `translations/en-us.json`; an issue
touches them only to fill its own placeholder or its own translation block, never another row's. If an issue needs a
file owned by another row, it asks that issue's owner.

### 9.1 Style files, translation block, owner file

Placeholders are in [`app/styles/components/_phase4.scss`](../../app/styles/components/_phase4.scss) (imported by the
components `_index.scss`). A file listed as existing is already imported by an older owner file; the component issue
edits it in place. The translation block is the namespace under `components` in `translations/en-us.json`.

| Component | SCSS file(s), under `app/styles/components/` | Translation block (`components.*`) |
|---|---|---|
| Icon | `app-ui/icon.scss` (new, aprom-5115) | none |
| Button, button group, segmented control | `app-ui/button.scss` (new) | `button` |
| Box | `app-ui/box.scss` (new) | `box` |
| Status label, tag, label, priority | `app-ui/status-label.scss`, `app-ui/tag.scss` (existing); `app-ui/priority-icon.scss` (new) | `statusLabel`, `tag`, `label`, `priorityIcon` |
| Avatar, user chip | `app-ui/avatar.scss` (existing); `app-ui/user-chip.scss` (new) | `avatar`, `userChip` |
| Tabs, breadcrumb | `app-ui/tabs.scss`, `app-ui/bread-crumb.scss` (new) | `tabs`, `breadCrumb` |
| Dropdown | `app-ui/dropdown.scss` (existing) | `dropdown` |
| Modal, confirm, sheet | `app-ui-modal.scss` (existing) | `modal` |
| Tooltip | `tooltip.scss`, `tooltip-themes.scss` (existing) | `tooltip` |
| Text, textarea, masked fields | `form-fields/field-text.scss` (existing); `form-fields/field-text-area.scss` (new) | `fieldText`, `fieldTextArea` |
| Select, relate fields | `form-fields/select-input.scss` (existing) | `select` |
| Date, checkbox, switch, upload, search | `form-fields/field-date.scss`, `field-day-month.scss`, `field-checkbox.scss`, `field-switch.scss`, `field-upload.scss`, `field-search.scss` (existing) | `fieldDate`, `fieldCheckbox`, `fieldSwitch`, `fieldUpload`, `fieldSearch` |
| Editor | `app-ui/editor.scss` (new) | `editor` |
| Inline editable | `app-ui/inline-editable.scss` (existing) | `inlineEditable` |
| EzSearch | `ez-search/`, `ez-search-compact/` (existing) | `ezSearch`, `ezSearchCompact` (existing) |
| Data table, list toolbar, pager | `app-ui/data-table.scss`, `app-ui/list-toolbar.scss`, `app-ui/pager.scss`, `app-ui-table.scss`, `app-ui-toolbar.scss`, `pagination.scss` (existing) | `dataTable`, `listToolbar`, `pager` (existing) |
| Quick list | `quick-list/` (existing) | `quickList` (existing) |
| Empty, error, loading | `app-ui/empty-state.scss` (new); `app-ui/loader.scss`, `app-ui-skeleton.scss` (existing) | `emptyState`, `errorState`, `loader`, `skeleton` |
| Stat tile, progress, chart | `app-ui/stat-tile.scss` (new) | `statTile` |
| Key-value list, timeline, accordion, milestone | `app-ui/key-value-list.scss`, `app-ui/timeline.scss` (new); `app-ui/accordion.scss`, `app-ui/milestone-overview.scss` (existing) | `keyValueList`, `timeline`, `accordion`, `milestoneOverview` |
| Comment | `conversation-ui/` (existing) | `comment` |
| Tags editor | `tags/edit-modal.scss`, `tags/rename-panel.scss` (new) | `tagsEditor` (next to the existing `tags`) |
| Callout, alert | `app-ui/callout.scss` (new) | `callout` |
| Split view | `app-ui/split-view.scss` (new) | `splitView` |
| Issue quick view | `issue/quick-view.scss` (new) | `quickView` |
| Toast | `app-ui/toast.scss` (new, aprom-5119; the toast and `AppUi::ToastHost`) | `toast` |
| Banner | `app-ui/banner.scss` (new) | `banner` |

### 9.2 `lib/template-lint/compat-classes.mjs` blocks

Every block has one owner, who is the only issue that edits it. Where a block mixes classes of several components, the
owner moves the entries when their component has landed, and the other component issue leaves the file alone.

| Block (legacy file) | Owner | Mixed classes |
|---|---|---|
| `components/_buttons.scss` | Button | `btn-group*` go with the same issue |
| `components/_box.scss` | Box | |
| `components/_labels.scss` | Status, tag, label, priority | `.label-*` and `.badge.<status>` are D7 tints (aprom-5131); `alert*`, `callout*`, `info-box*` and `progress*` stay until templates stop using them (they still do) |
| `components/_forms.scss` | Text, textarea, masked fields | `checkbox*`, `icheck` follow the Date, checkbox, switch issue |
| `components/_tables.scss` | Data table | |
| `components/_nav.scss` | Tabs, breadcrumb | `pagination` follows the Pager issue |
| `components/_dropdown.scss` | Dropdown | |
| `components/_modal.scss` | Modal | |
| `components/_widgets.scss` | Comment | `timeline*` follows the Key-value, timeline issue; `login-box*`, `error-*` follow the screens in step 7 |
| `components/_utilities.scss` | Retire `legacy/` (step 8) | Utilities are replaced screen by screen |
| `_grid.scss` | Retire `legacy/` (step 8) | |
| `_third-party.scss` | Retire `legacy/` (step 8) | |
