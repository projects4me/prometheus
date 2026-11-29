---
paths:
  - "prometheus/app/styles/**"
---

# Prometheus styles (Phase 4 design system)

> Proposed. At the switch-over this file moves to the Pr4M workspace's `.claude/rules/`.

- Where a rule goes: `prometheus/docs/ui/scss-architecture.md` §2. A component's look goes in `components/<group>/<name>.scss` under its root class (the component path in kebab case); shell in `layout/`; module-shared in `modules/`; one page in `pages/<module>/`; tokens in `settings/tokens.scss` (light **and** dark).
- Tokens only: no hex, no Sass colour functions, no raw `z-index` (use `--p4m-z-*`), no raw `border-radius` (use `--p4m-radius-card|control|pill|round`), no raw shadows (use `--p4m-shadow-1|2|3`). Alpha via `color-mix`.
- No dark-mode rules in components: a colour that differs in dark mode is a semantic token.
- Never use or add to `legacy/`; when your component replaces legacy classes, delete them from `legacy/` and move their entry in `lib/template-lint/compat-classes.mjs` from `warn` to `error`.
- No `!important` outside `vendor/`. No bare generic class selectors (`.side`, `.empty`, `.opt`, `.main`, `.search`, `.header`, `.active` alone).
- Viewport breakpoints only in `layout/` and `pages/` via the `respond-below` mixin; components use container queries for their own narrow layouts.
- Respect `prefers-reduced-motion` (opacity only) and keep a visible `:focus-visible` ring.
