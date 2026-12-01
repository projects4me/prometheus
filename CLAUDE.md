# Prometheus — Projects4Me web UI (Ember 4.1 Octane, ember-data JSON:API)

## Branching
- Work off `dev`. Commit/PR title: `aprom-NNNN | type(scope): subject (#PR)`.

## Run
- Run, lint and test commands: workspace skills `p4m-stack` and `run-tests` (acceptance tests are Gherkin `.feature` files via ember-cli-yadda on Mirage).
- Lint: `npm run lint:js` (ESLint 9 flat config, `eslint.config.mjs`) and `npm run lint:hbs` (ember-template-lint, `.template-lintrc.js`); CI runs both. Existing violations are recorded in `eslint-suppressions.json` and `.lint-todo`, so only new ones fail. Never add to them to get a change through: fix the violation. When you fix a recorded one, `npm run lint:js` fails until you run `npm run lint:js:prune`, and `npm run lint:hbs` drops the fixed todo from `.lint-todo` itself: commit the shrunken file so the fix stays fixed. Formatting is Prettier's (`npx prettier --write <files>` on the files you touch), not a lint gate. Commands (PowerShell and bash), the baseline rules, line endings and the common rules: `docs/ci/lint.md`.

## Architecture
- API: `app/adapters/application.js` (host `ENV.api.host`, namespace `api/v1`, singular paths, Bearer token, refresh via `services/session.js`).
- Queries use Gaia's query string: `store.query('issue', { query: '((Issue.projectId : X))', rels, limit })`.
- Realtime: `services/hermes.js` (Socket.IO). Screens call `hermes.register(owner, projectId, handlers)` on route enter and dispose on exit. Contract: `docs/architecture/live-updates/`.
- Page state: `utils/state/` (`AsyncResource`, `ListLoader`, `UrlState`); URL vs controller state and page wiring: `docs/architecture/state/`.
- Relationships: every `belongsTo`/`hasMany` sets `async` and `inverse` explicitly; decisions in `docs/architecture/data-models/decisions.md`.
- Permissions: `services/acl.js` maps routes to `module.action`; add every new route to `routeMaps`.
- Base classes: `routes/app.js`, `controllers/prometheus.js`, `controllers/prometheus/list.js`, `components/app.js`.

## UI and design system (read before any UI change)
- Read `docs/ui/design-system.md` first, then the spec of the screen you are changing in `docs/ui/screens/` and the components it names in `docs/ui/components/`. The screen spec's images are the target at 1440 / 820 / 390px, light and dark.
- **Build only from the documented components** (`docs/ui/components/README.md`) and patterns (`docs/ui/patterns/`). Never write your own markup, styling or component for something a component does. Forms use `FormFields::*` only: a select is `FormFields::FieldRelate`, never a bare `<PowerSelect>`, `<select>` or hand-written `<label>`.
- **If no component fits, or it's unclear which does, ask before building** (headless: finish with `needs_input` and propose the options). A new component or a new option on an existing one is a design decision, not an implementation detail.
- **The twelve principles in design-system.md §3 are rules:** the layout never jumps (anything that appears later floats), user text wraps anywhere, a modal scrolls with the whole page, one overlay at a time, every value from a token, one shell, content first, phones rearrange the same screens (44px taps), one scroll area per region, four list states, feedback close to the action, no features dropped.
- **Tokens only:** colours, spacing, type, radius, shadows, z-index and durations from `var(--p4m-…)` in `app/styles/settings/tokens.scss`. No hex values, Sass colour functions, raw `z-index` or raw `border-radius`; alpha via `color-mix`. Dark mode is token values only: no component has dark-specific styles.
- **Styles** go in the right layer of `app/styles/` (`docs/ui/scss-architecture.md`): a component's look in `components/<group>/<name>.scss` under its root class; shell in `layout/`; module-shared in `modules/`; one page in `pages/<module>/`. No `!important` outside `vendor/`; never add a file outside the layers; never add to `legacy/` (it is being deleted) and don't add new uses of a legacy class where a component exists (`docs/ui/design-system.md` §17); no bare generic class names (`.active`, `.selected`, `.open`, `.side`, `.empty`, `.opt`, `.main`, `.search`, `.header`) and no stacked variants (`.box.box-primary`). `custom/styles` is unlayered and last.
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

## House rules

These house rules assume the repo is checked out inside the **Pr4M** workspace (https://github.com/projects4me/Pr4M), which provides `dev-tools/` (the `gaia` MCP server, the shared Agent Odysseus identity, the `ai` workflow CLI, Talos, the `installer`) and the workspace skills and agents in `.claude/`.

### Workflow
- **Issue first.** Before starting any work, find or create its issue in Projects4Me: search with `gaia_list_issues`, create with `gaia_create_issue` (the `gaia` MCP server in `dev-tools/gaia-mcp`), or use the Projects4Me UI. Prometheus work goes in project **"A Prometheus"** (short code `aprom`). Use its issue number in the commit title (`aprom-NNNN | ...`). Move the issue's status as work progresses (`in_progress` → `in_review` → `done`).
- **Milestone, time and notes.** Every issue goes in the project's **Claude-v1** milestone (the `gaia` MCP server does this by default). While working, log the time spent on the issue (`gaia_log_time`, with a short description of what it was spent on) and record the details in its thread (`gaia_add_comment`): what was done, findings, decisions, files changed and what's left. Do both before marking the issue `in_review`.
- **Branch, PR, merge.** Move the issue to `in_progress`, then branch `claude-issue-NNNN` off an up-to-date `dev`. Run the full test suite before opening the PR. Push the branch to the `odysseus` remote and open a PR to `dev` with `odysseus gh pr create`. **Never merge**: the user merges. After the user merges, rebase local `dev` onto `origin/dev` before starting the next issue. Leave uncommitted files you didn't create for this issue alone.
- **Identity: Agent Odysseus.** Commit, push and open PRs only as Agent Odysseus, through `dev-tools/odysseus/odysseus git …` / `odysseus gh …` (see `dev-tools/odysseus/README.md`). Push only to the `odysseus` remote, never to `origin`. Never change git or gh configuration (global or repo) and never use your personal git/GitHub credentials for agent work; if the agent identity isn't available, stop and ask.
- One issue per PR; log anything else you find in the Projects4Me tracker instead of fixing it in the same PR.
- MVP first: items in the Engineering Guide's pre-production table are out of scope unless the issue asks for them.
- Never commit, push, merge, force-push, tag or deploy without explicit approval. Never commit to `master` or `qa`.
- When docs and code disagree, the code wins; flag the doc in your summary.
- Acceptance criteria unclear? Ask instead of guessing, and write down assumptions in the PR.

### Boundaries
- Talk only to Gaia (through the store and adapter) and Hermes. Never call Ares or other services directly.
- New live events need matching changes in Gaia `EventNames.php` and Hermes `names.js`; ship them as linked PRs.

### Security
- Treat user content as untrusted: don't render it as raw HTML (`{{{ }}}`, `htmlSafe`) unless it has been sanitized.
- Never weaken token refresh, auth checks or route ACL (`services/acl.js`) to make something work.
- Never add secrets to `config/environment.js` or other committed files.

### Design (Fowler's layering + SOLID)
- Follow the layering and separation of concerns from Martin Fowler's *Patterns of Enterprise Application Architecture*: presentation (templates and components: display and user input only) → application logic (routes, controllers, services such as `acl`, `hermes`, `session`) → data source (Ember Data models, adapters, serializers). Dependencies point down only; components never call the API directly or hold business rules.
- Gaia owns data and authorization; the UI never re-implements a server rule beyond what's needed to hide or disable controls.
- SOLID, especially **Single Responsibility**: one reason to change per component, service or helper. Prefer composing small components and extending the base classes over growing one component; inject services rather than reaching into globals.
- Before adding a component, service or method, name its single responsibility; if it needs "and", split it.

### Quality
- "Done" means tests and lint were run and passed. Report failures as they are, and say what wasn't run.
- A bug fix starts with a test that fails.
- No new dependencies and no framework or runtime upgrades without approval.
- `package-lock.json` is committed and CI installs with `npm ci`: any change to `package.json` must commit the updated lockfile, generated inside the Linux test container (node:22-bookworm), never on the Windows host.

### PR description
What · Why (issue link) · How tested · Contract impact (events, envelope, Ares format) · Migration impact · Out of scope / follow-ups.
