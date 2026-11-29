# Proposed replacement sections for `prometheus/CLAUDE.md`

> **Proposed (Phase 4), not yet in force.** Not loaded by Claude Code (only files named `CLAUDE.md` are). At the
> switch-over, the two sections below replace the sections of the same name in `prometheus/CLAUDE.md`; every other
> section of that file stays as it is. Paths are written as they will be after the switch-over
> (`docs/ui/design-system.md`, `docs/ui/components/`, …).

---

## UI and design system (read before any UI change)
- Read `docs/ui/design-system.md` first, then the spec of the screen you are changing in `docs/ui/screens/` and the components it names in `docs/ui/components/`. The screen spec's images are the target at 1440 / 820 / 390px, light and dark.
- **Build only from the documented components** (`docs/ui/components/README.md`) and patterns (`docs/ui/patterns/`). Never write your own markup, styling or component for something a component does. Forms use `FormFields::*` only: a select is `FormFields::FieldRelate`, never a bare `<PowerSelect>`, `<select>` or hand-written `<label>`.
- **If no component fits, or it's unclear which does, ask before building** (headless: finish with `needs_input` and propose the options). A new component or a new option on an existing one is a design decision, not an implementation detail.
- **The twelve principles in design-system.md §3 are rules:** the layout never jumps (anything that appears later floats), user text wraps anywhere, a modal scrolls with the whole page, one overlay at a time, every value from a token, one shell, content first, phones rearrange the same screens (44px taps), one scroll area per region, four list states, feedback close to the action, no features dropped.
- **Tokens only:** colours, spacing, type, radius, shadows, z-index and durations from `var(--p4m-…)` in `app/styles/settings/tokens.scss`. No hex values, Sass colour functions, raw `z-index` or raw `border-radius`; alpha via `color-mix`. Dark mode is token values only: no component has dark-specific styles.
- **Styles** go in the right layer of `app/styles/` (`docs/ui/scss-architecture.md`): a component's look in `components/<group>/<name>.scss` under its root class; shell in `layout/`; module-shared in `modules/`; one page in `pages/<module>/`. No `!important` outside `vendor/`; never add a file outside the layers; never use or add to `legacy/` (it is being deleted); no bare generic class names (`.side`, `.empty`, `.opt`, `.main`, `.search`, `.header`). `custom/styles` is unlayered and last.
- **Field help** is an info icon next to the label with a tooltip; never helper text under a field. Validation messages go in the field's reserved message line (validate on blur, then on change; on submit focus the first invalid field).
- **Icons** are `<AppUi::Icon @name="…" />` only. **Tooltips** are the `{{tooltip}}` modifier (rich ones `{{initialize-tooltip}}`). **Dropdowns** are `AppUi::Dropdown`; popovers inside scroll areas follow `docs/ui/patterns/anchored-popovers.md`. **Toasts** go through the notifications service (`AppUi::Toast`). No Bootstrap/AdminLTE JS, jQuery plugins or `data-toggle`.
- **Composing components:** rules R1–R7 in design-system.md §13 (rule of three, blocks before args, data in/events out, `data-test-*` selectors only, ship docs + manifest + library entry + tests, `app-ui/` vs domain folders).
- **No feature is dropped.** Every feature of today's screen stays; anything the spec marks **NEW** needs its own issue, and you build it only if your issue is that one.
- Before calling a UI change done, open it in the running app (`https://app.local-projects4.me`) at desktop and phone width, light and dark, next to its spec images, and attach before/after screenshots to the PR.

## Rules
- New code: native classes, `@tracked`, `@action`, Glimmer components co-located in `app/components/<group>/`. No new `.extend()`, mixins or jQuery.
- Use the store/adapter, not raw `fetch()` (raw fetch skips token refresh).
- Don't load a hasMany relation (comments, time logs, activities, messages, files…) through `rels` in the parent's request. Gaia applies `limit` to the joined rows, not to the parent records. Load the parent with its hasOne/belongsTo `rels` only, then query the children separately with their own query, sort and limit (e.g. `store.query('comment', { query: '(Comment.relatedId : <roomId>)', sort: 'Comment.dateCreated', order: 'DESC', limit: 10 })`), and page or "load more" from there. Existing screens that still pass hasMany `rels` aren't a pattern to copy.
- Every user-facing string goes in `translations/en-us.json`.
- YUIDoc on classes, properties and methods; keep the license header.
- Every new route or component gets a Mirage handler plus an integration or acceptance test; a changed shared component updates its Component Library entry and ui-docs page.
- UI state that should survive a reload (open quick view, active tab, filters) goes in the URL through `UrlState`; per-user layout preferences (split-view widths, pinned quick view, theme) go in the browser until a Gaia setting exists.
