---
paths:
  - "prometheus/docs/ui/**"
  - "prometheus/public/ui-docs/**"
  - "prometheus/app/utils/developer/**"
  - "prometheus/app/components/developer/**"
---

# Prometheus UI docs and the Component Library

> Proposed. At the switch-over this file moves to the Pr4M workspace's `.claude/rules/`.

- `docs/ui/design-system.md` holds the rules; `docs/ui/components/<slug>.md` the contract of each component; `docs/ui/patterns/` the shared behaviours; `docs/ui/screens/<area>/<slug>.md` each screen. When code and these docs disagree, the code wins: fix the doc in the same PR and say so.
- A component that lands or changes in Phase 4 updates, in the same PR: its `docs/ui/components/` page (mark what is no longer new), `public/ui-docs/<name>.md` and manifest, its Component Library registry entry and demo (`app/utils/developer/component-registry.js`, `app/components/developer/demos/`), and its tests.
- A screen that lands updates its spec's "Change from today" to what was built, and replaces the spec images only when the reviewer approved a deviation.
- Screenshots: PNG, desktop 1440px, tablet 820px, phone 390px wide, light theme unless the point is dark mode.
