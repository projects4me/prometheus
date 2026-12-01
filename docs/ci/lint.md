# Lint in CI/CD

CI runs two linters before the tests. A PR fails when either reports a violation that is not in the recorded baseline.

| CI step | Tool | Config | Baseline |
|---|---|---|---|
| `npm run lint:js` | ESLint 9 (flat config) | `eslint.config.mjs` | `eslint-suppressions.json` |
| `npm run lint:hbs` | ember-template-lint 7 | `.template-lintrc.js` | `.lint-todo/` |

Formatting is Prettier's (`npx prettier --write <files>`), not a lint gate.

## Run it locally

The checkouts have no `node_modules`. Lint runs in the `prometheus-dev` container (the same place the tests run), so
prefix every command with `docker exec prometheus-dev`. The container may hold a stale copy of the source: copy your
changed files in first, or check that it mounts your checkout (see the `p4m-stack` skill).

| What | PowerShell | bash |
|---|---|---|
| JS lint (what CI runs) | `docker exec prometheus-dev npm run lint:js` | `docker exec prometheus-dev npm run lint:js` |
| Template lint (what CI runs) | `docker exec prometheus-dev npm run lint:hbs` | `docker exec prometheus-dev npm run lint:hbs` |
| One template | `docker exec prometheus-dev npx ember-template-lint app/templates/x.hbs` | same |
| Prune fixed JS violations | `docker exec prometheus-dev npm run lint:js:prune` | same |
| Remove a fixed template todo | `docker exec prometheus-dev npx ember-template-lint app/templates/x.hbs --clean-todo` | same |

In Git Bash on Windows prefix `docker exec` calls with `MSYS_NO_PATHCONV=1` when an argument looks like a path
(`MSYS_NO_PATHCONV=1 docker exec prometheus-dev npx ember-template-lint app/templates/x.hbs`). PowerShell needs no prefix.

## The strict baseline

Existing violations are recorded so only new ones fail. The baseline only shrinks.

- **Remove what you fix.** A fixed JS violation fails `lint:js` until you run `npm run lint:js:prune`. A fixed template
  violation is dropped from `.lint-todo` by `npx ember-template-lint <file> --clean-todo`. Commit the shrunken file,
  otherwise CI fails.
- **Editing a line that has a recorded template violation makes it count as new** (the todo hashes the source), so
  fix the violation instead of working around it.
- **Never add entries to the baseline to get a PR through.** Do not run `--update-todo` or `--suppress-all`. Fix it.
- **Inline disables** only when the rule cannot apply, scoped to one line, with a reason:

  ```js
  // eslint-disable-next-line ember/no-jquery -- AdminLTE binds this handler with jQuery; only jQuery can unbind it
  ```

  Another valid case is Ember Data's `init()` on the issue model (#790). "It was quicker" is not a reason. Never
  disable a rule for a whole file.

## Windows line endings

Todos hash the template source, line endings included. `.gitattributes` forces LF for `*.hbs` and `.lint-todo`. A
checkout created before that rule has CRLF templates, so every todo mismatches. Check the templates out again:

PowerShell:

```powershell
git rm --cached -r -q . ; git reset --hard
```

bash:

```bash
git rm --cached -r -q . && git reset --hard
```

Commit or set aside your work first: `reset --hard` discards uncommitted changes.

## Our own rules

`lib/template-lint/` holds the repo's own template-lint rules: a local plugin (`plugin.mjs`), registered by path in
`.template-lintrc.js` under `plugins`, with no extra dependency. It is ESM because the linter loads plugins with
`import()` in its worker threads. Rule names start with `p4m/`.

| Rule | Severity | What it reports |
|---|---|---|
| `p4m/no-compat-classes` | warning | A deprecated compatibility-layer class (`docs/ui/design-system.md` section 17) in a `class` or `@class` attribute or a `class=` hash pair: as plain text, in `"a {{b}}"`, and in string literals passed to `concat`, `if`, `unless`, `or` and `and`. A class name glued to a dynamic part (`col-md-{{size}}`) and literals of other helpers (`{{t "..."}}`, `(eq x "...")`) aren't checked. |

**`p4m/no-compat-classes`**

- The class list is `lib/template-lint/compat-classes.mjs`, by foundation file. A class under `warn` is reported as a
  warning, one under `error` as an error (also while the rule itself is configured as `warn`).
- Warnings don't fail `npm run lint:hbs`, so existing uses need no todos. Don't add uses in new code where a component
  exists, and don't disable the rule.
- The rule is off for `app/components/app-ui/**` and `app/components/form-fields/**` (an override in
  `.template-lintrc.js`): those are the components that replace the classes, and they wrap them until Phase 4.
- Phase 4 turns a class into an error by moving it from `warn` to `error` once its replacement exists. Its remaining
  uses then fail the lint, so that issue replaces them (or records them as todos if it says so). Update the class
  table in `docs/ui/design-system.md` section 17 with any change to the list; a test checks that the two match.

The rule's tests are `lib/template-lint/*.test.mjs` on `node:test`; CI runs them after the template lint.

| What | PowerShell | bash |
|---|---|---|
| Test our template-lint rules | `docker exec prometheus-dev npm run test:lint-rules` | same |

## Common rules

| Rule | Satisfy it by |
|---|---|
| `require-button-type` | Give every `<button>` a `type` (`type="button"`, or `type="submit"` in a form). |
| `no-invalid-interactive` | Put `{{on "click"}}` on a `<button>` (or `<a href>`), not on a `div`/`span`. |
| `no-builtin-form-components` | Use `FormFields::*` (see `docs/ui/design-system.md`), not `<Input>`/`<Textarea>`. |
| `require-input-label` | Every input has a label (`FormFields::*` does this) or an `aria-label`. |
| `no-mut-helper` | Use a tracked property and an `@action` instead of `{{mut}}`. |
| `ember/no-classic-classes` | Native classes (`class X extends Component`), not `.extend()`. |
| `ember/no-jquery` | Use DOM APIs (`querySelector`, `addEventListener`). |
| `ember/no-get` | Read properties directly (`this.foo`), not `this.get('foo')`; `set` becomes plain assignment on `@tracked`. |

## Stylesheet layers

`npm run lint:styles` (`scripts/check-styles.mjs`, no dependencies) checks the layer rules of `app/styles/` (aprom-4999, Phase 3b). CI runs it after the template lint. It fails on:

- a `.scss` or `.css` file outside the layer folders (only `app.scss` sits at the root);
- `!important` outside `vendor/` and `legacy/` (legacy is exempt because Phase 4 deletes it);
- a hex colour in a declaration outside `settings/` and `vendor/` (use a Sass variable or a `--p4m-` token);
- a file in `legacy/` that is not in `scripts/legacy-styles.json`, or one that grew past its recorded line count;
- an `app.scss` that holds more than the layer order, the layer index imports and the custom import.

Comments are ignored. Legacy files may shrink: the check then passes with a note ("can be lowered"), so parallel PRs that each remove uses do not fail each other; run `npm run lint:styles -- --update`, which lowers the record in `scripts/legacy-styles.json` (never raises it); commit that file with the change. The check itself never writes. A new file in `legacy/` is never allowed; put it in a layer.

The script's tests are `scripts/check-styles.test.mjs` on `node:test` (one fixture per rule); CI runs them as `npm run test:lint-styles`.

## Phase 4 guards

The same `npm run lint:styles` also runs the Phase 4 guards (`scripts/style-guards.mjs`, aprom-5112;
`docs/ui/scss-architecture.md` §3, §6 and §8). Each guard counts its hits per file. `scripts/style-guards.json` records
today's counts, one section per guard, and a file's count may only go down: a file that goes over its recorded count
(or has any hit and no entry) fails, with the lines of every hit in that file.

| Guard (record section) | Counts | Where |
|---|---|---|
| `!important` ratchet (`important`) | each `!important` | `legacy/` and `vendor/` (elsewhere the layer check above already fails every one). A new file in `vendor/` may have its own; `--update` records it. |
| Bare generic classes (`genericClasses`) | `.active`, `.selected`, `.open`, `.side`, `.empty`, `.opt`, `.main`, `.search`, `.header` used as a class in a selector, alone or compound (`li.active`, `&.open`) | every layer but `vendor/` (library class names) |
| Stacked variants (`stackedVariants`) | a compound selector where one class extends another with `-` (`.box.box-primary`, `.btn.btn-lg`); `.root.root--variant` and `.x.is-active` are fine | every layer but `vendor/` |
| Raw `z-index` (`zIndex`) | a `z-index` value that is not a `var(--p4m-…)` token or `auto`/`inherit`/`initial`/`unset`/`revert`: numbers, Sass variables, `calc()`, a token with a fallback | every layer but `settings/` and `vendor/` |
| Raw `border-radius` (`borderRadius`) | the same for `border-radius` and its longhands (`border-top-left-radius`, …); `0` and `50%` are also allowed | every layer but `settings/` and `vendor/` |

Comments, strings and `#{}` interpolation are ignored. A nested `&.box-primary` under `.box` isn't seen as stacked
(the check reads one selector at a time), and a raw value passed through a mixin (`@include radius(4px)`) isn't seen
either; the review catches those. The record is a count per file, so swapping one hit for another in the same file
passes; review catches that too.

**Shrinking.** When you remove hits (the Phase 4 issues do, file by file), the check passes with a note ("can be lowered")
and you run `npm run lint:styles -- --update`, which lowers `scripts/style-guards.json` (and
`scripts/legacy-styles.json`); commit them with the change. `--update` only writes when there is no other problem, and
never raises a count, with one exception: a new file in `vendor/` gets its `!important` count recorded (the check
fails until you do), so review any new `vendor/` file's `!important` in the PR.

Never edit the record by hand to let a new hit through: use a token, a `--variant` or an `is-*`
state class instead.

The tests are `scripts/style-guards.test.mjs` (fixtures per guard, plus a run over this checkout); CI runs them with
the layer check's tests in `npm run test:lint-styles`.
