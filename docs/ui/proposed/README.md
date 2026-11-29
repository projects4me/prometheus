# Proposed: the Phase 4 UI system

> **Status: proposed, not in force.** Nothing in this folder applies yet. The current rules are
> [`docs/ui/design-system.md`](../design-system.md) and the UI section of `prometheus/CLAUDE.md`, and they govern
> every change, including Phase 3b, until the pre-Phase 4 switch-over issue moves these files into place.
> Don't build from this folder before then.

Phase 4 of aprom-4999 changes how Prometheus looks, on the CSS foundation built in Phases 1–3b. This folder is the
complete spec Phase 4 follows, exported from the modern-UI concept canvas (version 13) as files that headless agents
in fresh checkouts can read. Written under aprom-5106.

## Contents

| File | What it is | Replaces at the switch-over |
|---|---|---|
| [`design-system.md`](design-system.md) | Decisions to confirm, rules, principles, tokens (light and dark), shell, page patterns, responsive, forms, robustness, accessibility, checklist | `docs/ui/design-system.md` |
| [`scss-architecture.md`](scss-architecture.md) | Where styles go: layers, naming, theming, responsive, guards | §11 of the current design system (folded into the new one or kept beside it) |
| [`components/`](components/README.md) | 41 component pages: Prometheus component, path checked on `dev`, options (**NEW** marked), states, edge cases, rules, picture | New folder `docs/ui/components/` |
| [`patterns/`](patterns/README.md) | 7 shared behaviours: issue quick view, split view, overlays and modals, floating feedback, forms and validation, tables at narrow widths, anchored popovers | New folder `docs/ui/patterns/` |
| [`screens/`](screens/README.md) | 33 screen specs with desktop and phone images (tablet for 6 key screens) | `docs/ui/screens/` gets these beside today's reference shots (or replaces them: decide at the switch-over) |
| [`migration.md`](migration.md) | Today → Phase 4 per component and screen, gaps, new items, build order | Input for planning Phase 4 in Nestor; not moved |
| [`claude.proposed.md`](claude.proposed.md) | Replacement "UI and design system" and "Rules" sections of `prometheus/CLAUDE.md` | Those two sections |
| [`rules/`](rules/) | Path-scoped rules for Claude Code (components, styles, UI docs) | New files in the Pr4M workspace's `.claude/rules/` |

## Before the switch-over

1. **Phase 3b merged.** Phase 4 builds on the layered styles.
2. **Decisions D1–D9 confirmed** ([design system §1](design-system.md#1-decisions-to-confirm-before-the-switch-over)):
   corners, font, icons, shadows, box accent, form fields, status colours, dark mode, theme storage. Record the
   answers in the design system before moving it.
3. **Refresh `migration.md`** against `dev` (Phase 3b may have renamed or moved files it names) and re-check the
   component paths (`✓` marks in `components/`).

## The switch-over (one pre-Phase 4 issue, created on request)

1. `git mv docs/ui/proposed/design-system.md docs/ui/design-system.md` (replacing the old one), and fold
   `scss-architecture.md` in as its styles section or keep it beside it, fixing the relative links.
2. `git mv` `components/` and `patterns/` to `docs/ui/`; move `screens/` into `docs/ui/screens/` (keep today's
   reference shots in a `current/` subfolder or drop them; the baseline in `docs/ui/baseline/` stays either way).
3. Replace the "UI and design system" and "Rules" sections of `prometheus/CLAUDE.md` with `claude.proposed.md`.
4. In the Pr4M workspace (its own PR): add `rules/*.md` to `.claude/rules/`, and update the UI line in the
   workspace `CLAUDE.md` ("UI work in Prometheus follows `prometheus/docs/ui/design-system.md` (AdminLTE boxes,
   square edges)") to the new summary.
5. Delete `docs/ui/proposed/` (`migration.md` goes to the Phase 4 idea in Nestor first).
6. Every later Phase 4 issue carries `Depends on: aprom-<switch-over issue>`.

## How this was made

The images and component pages are generated from the canvas source (the same code that renders the canvas
artboards), so the docs and the canvas don't disagree. Screen specs were written from the canvas source and checked
against `app/router.js`, the current templates and the baseline screenshots in `docs/ui/baseline/`. The canvas
itself (a private claude.ai design artifact) is the visual reference for reviewers; agents work from these files.
